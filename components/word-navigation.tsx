"use client";

import { Button } from "@/components/ui/button";
import {
  IconBlur,
  IconBlurOff,
  IconListDetails,
  IconPlayerPause,
  IconPlayerPlay,
  IconTextSize,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import React from "react";

const INTERVAL_OPTIONS = [500, 1000, 1500, 2000, 3000, 5000];

type Props = {
  canGoPrev: boolean;
  canGoNext: boolean;
  isAutoPlayEnabled: boolean;
  isHeadwordOnly: boolean;
  isBlurEnabled: boolean;
  isPlaying: boolean;
  intervalMs: number;
  onClickPrev: () => void;
  onClickNext: () => void;
  onToggleAutoPlay: () => void;
  onToggleHeadwordOnly: () => void;
  onToggleBlur: () => void;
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
      className={`w-10 shrink-0 sm:w-10 ${
        isOn ? "border-gold-400/60 bg-gold-500/20 text-gold-200 hover:border-gold-300/70 hover:text-gold-100" : ""
      }`}
    >
      {children}
    </Button>
  );
}

export default function WordNavigation({
  canGoPrev,
  canGoNext,
  isAutoPlayEnabled,
  isHeadwordOnly,
  isBlurEnabled,
  isPlaying,
  intervalMs,
  onClickPrev,
  onClickNext,
  onToggleAutoPlay,
  onToggleHeadwordOnly,
  onToggleBlur,
  onTogglePlaying,
  onChangeInterval,
}: Props) {
  return (
    <div className="flex w-full flex-col gap-y-2 px-4 sm:px-2">
      <div className="flex w-full items-center gap-x-2">
        <ToggleButton label="Auto play" isOn={isAutoPlayEnabled} onToggle={onToggleAutoPlay}>
          {isAutoPlayEnabled ? <IconVolume size={18} stroke={1.6} /> : <IconVolumeOff size={18} stroke={1.6} />}
        </ToggleButton>
        <ToggleButton label="Headword only" isOn={isHeadwordOnly} onToggle={onToggleHeadwordOnly}>
          {isHeadwordOnly ? <IconTextSize size={18} stroke={1.6} /> : <IconListDetails size={18} stroke={1.6} />}
        </ToggleButton>
        <ToggleButton label="Blur meanings" isOn={isBlurEnabled} onToggle={onToggleBlur}>
          {isBlurEnabled ? <IconBlur size={18} stroke={1.6} /> : <IconBlurOff size={18} stroke={1.6} />}
        </ToggleButton>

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
