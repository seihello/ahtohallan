import { WordDisplayMode } from "@/lib/types";
import { isWordDisplayMode } from "@/lib/word-display-mode";

export type DisplaySettings = {
  displayMode: WordDisplayMode;
};

const DEFAULT_SETTINGS: DisplaySettings = {
  displayMode: "blurred",
};

export function getDisplaySettings(): DisplaySettings {
  const displayMode = localStorage.getItem("displayMode");

  return {
    displayMode: isWordDisplayMode(displayMode) ? displayMode : DEFAULT_SETTINGS.displayMode,
  };
}
