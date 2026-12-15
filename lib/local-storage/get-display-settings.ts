export type DisplaySettings = {
  isHeadwordOnly: boolean;
  isBlurEnabled: boolean;
};

const DEFAULT_SETTINGS: DisplaySettings = {
  isHeadwordOnly: false,
  isBlurEnabled: true,
};

export function getDisplaySettings(): DisplaySettings {
  const headwordOnly = localStorage.getItem("isHeadwordOnly");
  const blurEnabled = localStorage.getItem("isBlurEnabled");

  return {
    isHeadwordOnly: headwordOnly === null ? DEFAULT_SETTINGS.isHeadwordOnly : headwordOnly === "true",
    isBlurEnabled: blurEnabled === null ? DEFAULT_SETTINGS.isBlurEnabled : blurEnabled === "true",
  };
}
