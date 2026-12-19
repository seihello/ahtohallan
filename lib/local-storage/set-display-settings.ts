import { DisplaySettings } from "@/lib/local-storage/get-display-settings";

export function setDisplaySettings({ displayMode }: DisplaySettings) {
  localStorage.setItem("displayMode", displayMode);
}
