"use server";

import { claude } from "@/lib/ai/claude";
import { QuizChoice } from "@/lib/types";
import { generateText } from "ai";

const MARKER = "___";
const MAX_ATTEMPTS = 2;
const DISTRACTOR_COUNT = 3;
const WORD_FORM = /^[A-Za-z'-]+$/;
const UNFILLED_BLANK = /_{2,}|＿|（\s*）|\(\s*\)/;
const FORM_ARROW = /\s*(?:->|=>|→|=)\s*/;

type QuizSentence = {
  sentence: string;
  translation: string;
  answer: string;
  distractors: QuizChoice[];
};

function toHeadline(meanings: string) {
  return meanings.split("\n").filter(Boolean).join(" / ");
}

function toPrompt(word: string, meanings: string, candidates: QuizChoice[]) {
  return `英検1級の語彙問題を1問作ってください。

正解の単語: "${word}"
正解の単語の意味: ${toHeadline(meanings)}

誤答の候補:
${candidates.map((candidate) => `- "${candidate.word}" … ${toHeadline(candidate.meanings)}`).join("\n")}

ルール:
- まず、誤答の候補の中から、正解の単語と品詞が同じものを${DISTRACTOR_COUNT}つ選んでください。候補にない語を使ってはいけません。
- 品詞は見出し語そのものの品詞で判断してください。日本語の訳語の語尾に引きずられないでください。たとえば "resurgent" の訳が「再起する」でも、品詞は形容詞です。
- 同じ品詞の候補が${DISTRACTOR_COUNT}つに満たない場合だけ、最も品詞が近いものを選んで${DISTRACTOR_COUNT}つにしてください。
- 次に、空所を1箇所だけ持つ英文を1文作ってください。空所は ${MARKER} で表してください。
- 空所に入る語は "${word}" です。文脈に合わせて活用形・変化形にして構いません。
- 選んだ${DISTRACTOR_COUNT}つの誤答も、正解とまったく同じ語形に揃えてください。語形の違いで正解が分かってしまってはいけません。正解を動名詞にするなら誤答も動名詞に、正解を過去形にするなら誤答も過去形にしてください。
- 変形せずに成立する文なら、正解も誤答も見出し語のままにしてください。
- ${DISTRACTOR_COUNT}つの誤答を空所に入れた場合は、意味が成立しないようにしてください。
- "${word}" およびその派生形・活用形を、空所以外の場所に出してはいけません。
- 英検1級の水準で、新聞記事や評論に出るような硬めの文体にしてください。長さは15〜30語程度。
- 和訳では空所に入る語も日本語に訳し込んでください。${MARKER} や空欄、伏せ字、かっこ書きの注釈を和訳に残してはいけません。

出力形式:
ANSWER: 空所に入れる "${word}" の語形
DISTRACTORS: 選んだ${DISTRACTOR_COUNT}語を「見出し語 -> 空所に入れる語形」の形でカンマ区切り
SENTENCE: 英文
TRANSLATION: 和訳（空所の部分も訳し込む）

この4行だけを出力し、見出し、番号、記号、解説など他のテキストは一切出力してはいけません。`;
}

function unquote(value: string) {
  return value.trim().replace(/^["']|["']$/g, "");
}

function toAnswerForm(line: string | undefined, word: string) {
  if (!line) return word;

  const form = unquote(line.replace(/^ANSWER:\s*/i, ""));

  return WORD_FORM.test(form) ? form : word;
}

function toDistractors(line: string | undefined, word: string, candidates: QuizChoice[]) {
  if (!line) return [];

  const entries = line
    .replace(/^DISTRACTORS:\s*/i, "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const picked: QuizChoice[] = [];
  const pickedWords = new Set<string>();

  for (const entry of entries) {
    const [name, form] = entry.split(FORM_ARROW).map(unquote);

    if (!name) continue;
    if (name.toLowerCase() === word.toLowerCase()) continue;

    const candidate = candidates.find((item) => item.word.toLowerCase() === name.toLowerCase());
    if (!candidate) continue;
    if (pickedWords.has(candidate.word)) continue;

    pickedWords.add(candidate.word);
    picked.push({
      word: form && WORD_FORM.test(form) ? form : candidate.word,
      meanings: candidate.meanings,
    });
  }

  return picked;
}

function parse(text: string, word: string, candidates: QuizChoice[]): QuizSentence | null {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const sentenceIndex = lines.findIndex((line) => line.includes(MARKER));
  if (sentenceIndex === -1) return null;

  const sentence = lines[sentenceIndex].replace(/^SENTENCE:\s*/i, "").trim();
  if (sentence.split(MARKER).length !== 2) return null;
  if (new RegExp(`\\b${word}`, "i").test(sentence)) return null;

  const translationLine = lines.find((line) => /^TRANSLATION:/i.test(line)) ?? lines[sentenceIndex + 1] ?? "";

  return {
    sentence,
    translation: translationLine.replace(/^TRANSLATION:\s*/i, "").trim(),
    answer: toAnswerForm(
      lines.find((line) => /^ANSWER:/i.test(line)),
      word
    ),
    distractors: toDistractors(
      lines.find((line) => /^DISTRACTORS:/i.test(line)),
      word,
      candidates
    ),
  };
}

function isTranslationFilled(translation: string) {
  return translation !== "" && !UNFILLED_BLANK.test(translation);
}

function toQuizSentence(
  parsed: QuizSentence,
  word: string,
  candidates: QuizChoice[],
  blank: string
): QuizSentence {
  const hasDistractors = parsed.distractors.length === DISTRACTOR_COUNT;

  return {
    sentence: parsed.sentence.replace(MARKER, blank),
    translation: isTranslationFilled(parsed.translation) ? parsed.translation : "",
    answer: hasDistractors ? parsed.answer : word,
    distractors: hasDistractors ? parsed.distractors : candidates.slice(0, DISTRACTOR_COUNT),
  };
}

export async function generateQuizSentence(
  word: string,
  meanings: string,
  candidates: QuizChoice[],
  blank: string
): Promise<QuizSentence | null> {
  let imperfect: QuizSentence | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const { text } = await generateText({
      model: claude,
      maxTokens: 8192,
      prompt: toPrompt(word, meanings, candidates),
    });

    const parsed = parse(text, word, candidates);
    if (!parsed) continue;

    if (parsed.distractors.length === DISTRACTOR_COUNT && isTranslationFilled(parsed.translation)) {
      return toQuizSentence(parsed, word, candidates, blank);
    }

    imperfect ??= parsed;
  }

  if (!imperfect) return null;

  return toQuizSentence(imperfect, word, candidates, blank);
}
