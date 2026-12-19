import { WordDisplayMode } from "@/lib/types";

const WORD_DISPLAY_MODE_ORDER: WordDisplayMode[] = ["headword", "blurred", "plain"];

export function isWordDisplayMode(value: unknown): value is WordDisplayMode {
  return WORD_DISPLAY_MODE_ORDER.some((mode) => mode === value);
}

export function nextWordDisplayMode(current: WordDisplayMode): WordDisplayMode {
  const index = WORD_DISPLAY_MODE_ORDER.indexOf(current);

  return WORD_DISPLAY_MODE_ORDER[(index + 1) % WORD_DISPLAY_MODE_ORDER.length];
}
