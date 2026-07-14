import { Store } from "@tauri-apps/plugin-store";
import type { AppSettings } from "../types";

const SETTINGS_KEY = "settings";
const STORE_FILE = "focus-friend-companion-settings.json";

export const defaultSettings: AppSettings = {
  defaultFocusMinutes: 25,
  defaultBreakMinutes: 5,
  alarmVolume: 0.8,
  repeatAlarmUntilDismissed: true,
  enableNotifications: true,
  enableMiniAlwaysOnTop: false,
  enableOverlayClickThrough: false,
  focusReminderText: "Focus session complete. Stop working and take a movement break."
};

function normalizeSettings(value: unknown): AppSettings {
  if (!value || typeof value !== "object") {
    return defaultSettings;
  }

  return {
    ...defaultSettings,
    ...(value as Partial<AppSettings>)
  };
}

async function loadStore(): Promise<Store> {
  return Store.load(STORE_FILE);
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const store = await loadStore();
    return normalizeSettings(await store.get(SETTINGS_KEY));
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    const store = await loadStore();
    await store.set(SETTINGS_KEY, settings);
    await store.save();
  } catch {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
}

export function loadBrowserSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return normalizeSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return defaultSettings;
  }
}
