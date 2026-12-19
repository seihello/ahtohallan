"use client";

import { Button } from "@/components/ui/button";
import { WordDisplayMode } from "@/lib/types";
import {
  IconBlur,
  IconListDetails,
  IconPlayerPause,
  IconPlayerPlay,
  IconTextSize,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import React from "react";

const INTERVAL_OPTIONS = [500, 1000, 1500, 2000, 3000, 5000];

const TOGGLE_HIGHLIGHT_CLASS_NAME =
  "border-gold-400/60 bg-gold-500/20 text-gold-200 hover:border-gold-300/70 hover:bg-gold-500/30 hover:text-gold-100";

const DISPLAY_MODE_CLASS_NAMES: Record<WordDisplayMode, string> = {
  headword:
    "border-aurora-300/55 bg-aurora-500/30 text-aurora-200 hover:border-aurora-200/70 hover:bg-aurora-500/40 hover:text-aurora-100",
  blurred:
    "border-ice-300/55 bg-ice-500/22 text-ice-200 hover:border-ice-200/70 hover:bg-ice-500/32 hover:text-ice-100",
  plain:
    "border-glacier-300/55 bg-glacier-500/30 text-glacier-100 hover:border-glacier-200/70 hover:bg-glacier-500/40 hover:text-glacier-50",
};

const DISPLAY_MODE_LABELS: Record<WordDisplayMode, string> = {
  headword: "Headword only",
  blurred: "Details blurred",
  plain: "Details shown",
};

const DISPLAY_MODE_ICONS: Record<WordDisplayMode, React.ReactNode> = {
  headword: <IconTextSize size={18} stroke={1.6} />,
  blurred: <IconBlur size={18} stroke={1.6} />,
  plain: <IconListDetails size={18} stroke={1.6} />,
};

type Props = {
  canGoPrev: boolean;
  canGoNext: boolean;
  isAutoPlayEnabled: boolean;
  displayMode: WordDisplayMode;
  isPlaying: boolean;
  intervalMs: number;
  onClickPrev: () => void;
  onClickNext: () => void;
  onToggleAutoPlay: () => void;
  onCycleDisplayMode: () => void;
  onTogglePlaying: () => void;
  onChangeInterval: (next: number) => void;
};

function ToggleButton({
  label,
  isOn,
  onToggle,
  children,
}: {
  label: string;
  isOn: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={label}
      aria-pressed={isOn}
      onClick={onToggle}
      className={`w-10 shrink-0 sm:w-10 ${isOn ? TOGGLE_HIGHLIGHT_CLASS_NAME : ""}`}
    >
      {children}
    </Button>
  );
}

function DisplayModeButton({ displayMode, onCycle }: { displayMode: WordDisplayMode; onCycle: () => void }) {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={DISPLAY_MODE_LABELS[displayMode]}
      onClick={onCycle}
      className={`w-10 shrink-0 sm:w-10 ${DISPLAY_MODE_CLASS_NAMES[displayMode]}`}
    >
      {DISPLAY_MODE_ICONS[displayMode]}
    </Button>
  );
}

export default function WordNavigation({
  canGoPrev,
  canGoNext,
  isAutoPlayEnabled,
  displayMode,
  isPlaying,
  intervalMs,
  onClickPrev,
  onClickNext,
  onToggleAutoPlay,
  onCycleDisplayMode,
  onTogglePlaying,
  onChangeInterval,
}: Props) {
  return (
    <div className="flex w-full flex-col gap-y-2 px-4 sm:px-2">
      <div className="flex w-full items-center gap-x-2">
        <ToggleButton label="Auto play" isOn={isAutoPlayEnabled} onToggle={onToggleAutoPlay}>
          {isAutoPlayEnabled ? <IconVolume size={18} stroke={1.6} /> : <IconVolumeOff size={18} stroke={1.6} />}
        </ToggleButton>
        <DisplayModeButton displayMode={displayMode} onCycle={onCycleDisplayMode} />

        <div className="flex grow justify-end gap-x-2">
          <Button
            variant="outline"
            onClick={onClickPrev}
            disabled={!canGoPrev}
            className="flex-1 sm:w-24 sm:flex-none"
          >
            Prev
          </Button>
          <Button onClick={onClickNext} disabled={!canGoNext} className="flex-1 sm:w-24 sm:flex-none">
            Next
          </Button>
        </div>
      </div>

      <div className="flex w-full items-center gap-x-2">
        <div
          role="radiogroup"
          aria-label="Interval"
          className="flex grow flex-wrap items-center gap-1 rounded-full border border-frost-200/15 bg-frost-100/5 p-1 sm:max-w-md"
        >
          {INTERVAL_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={intervalMs === option}
              onClick={() => onChangeInterval(option)}
              className={`grow cursor-pointer rounded-full px-1.5 py-1.5 font-mono text-[11px] transition-colors sm:px-3 sm:text-xs ${
                intervalMs === option
                  ? "bg-gold-500/20 text-gold-200 shadow-[inset_0_0_0_1px_rgba(247,194,44,0.45)]"
                  : "text-frost-400 hover:text-frost-100"
              }`}
            >
              {option / 1000}s
            </button>
          ))}
        </div>

        <Button onClick={onTogglePlaying} className="w-24 shrink-0 gap-x-2 sm:w-32">
          {isPlaying ? <IconPlayerPause size={16} stroke={1.8} /> : <IconPlayerPlay size={16} stroke={1.8} />}
          {isPlaying ? "Pause" : "Start"}
        </Button>
      </div>
    </div>
  );
}
