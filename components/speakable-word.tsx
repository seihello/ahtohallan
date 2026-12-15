"use client";

import { cancelSpeech, speak, speakWhenIdle } from "@/lib/speech/speak";
import { IconVolume } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

const DEFAULT_HEADING_CLASS_NAME = "pr-12 font-display text-2xl leading-tight font-bold sm:text-3xl";

function toSpeech(names: string) {
  return names
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join(", ");
}

type Props = {
  wordId: string;
  names: string;
  isAutoPlayEnabled: boolean;
  headingClassName?: string;
};

export default function SpeakableWord({ wordId, names, isAutoPlayEnabled, headingClassName }: Props) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const spokenIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => cancelSpeech();
  }, []);

  useEffect(() => {
    if (!isAutoPlayEnabled) {
      spokenIdRef.current = null;
      return;
    }

    if (spokenIdRef.current === wordId) return;

    const isFirstWordAfterEnabled = spokenIdRef.current === null;
    spokenIdRef.current = wordId;

    if (isFirstWordAfterEnabled) return;

    speakWhenIdle(toSpeech(names), {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }, [isAutoPlayEnabled, wordId, names]);

  const onClick = () => {
    speak(toSpeech(names), {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Speak word"
        onClick={onClick}
        className={`absolute top-0 right-0 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
          isSpeaking
            ? "border-gold-400/60 bg-gold-500/20 text-gold-200"
            : "border-frost-200/20 bg-frost-100/5 text-frost-300 hover:border-ice-200/50 hover:text-ice-100"
        }`}
      >
        <IconVolume size={18} stroke={1.6} className={isSpeaking ? "animate-pulse" : undefined} />
      </button>

      <h2
        className={`${headingClassName ?? DEFAULT_HEADING_CLASS_NAME} ${isSpeaking ? "text-hearth" : "text-frozen"}`}
      >
        {names}
      </h2>
    </div>
  );
}
