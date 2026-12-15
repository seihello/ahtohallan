import { DisplaySettings } from "@/lib/local-storage/get-display-settings";

export function setDisplaySettings({ isHeadwordOnly, isBlurEnabled }: DisplaySettings) {
  localStorage.setItem("isHeadwordOnly", String(isHeadwordOnly));
  localStorage.setItem("isBlurEnabled", String(isBlurEnabled));
}
