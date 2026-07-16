import { Store } from "@tauri-apps/plugin-store";
import type { FocusSessionRecord } from "../types";

const HISTORY_KEY = "focusSessionHistory";
const STORE_FILE = "focus-friend-companion-settings.json";

function normalizeHistory(value: unknown): FocusSessionRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is FocusSessionRecord => {
    return Boolean(
      item &&
        typeof item === "object" &&
        typeof (item as FocusSessionRecord).id === "string" &&
        typeof (item as FocusSessionRecord).startedAt === "number" &&
        typeof (item as FocusSessionRecord).completedAt === "number" &&
        typeof (item as FocusSessionRecord).durationMs === "number"
    );
  });
}

async function loadStore(): Promise<Store> {
  return Store.load(STORE_FILE);
}

export async function loadFocusHistory(): Promise<FocusSessionRecord[]> {
  try {
    const store = await loadStore();
    return normalizeHistory(await store.get(HISTORY_KEY));
  } catch {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return normalizeHistory(raw ? JSON.parse(raw) : null);
    } catch {
      return [];
    }
  }
}

export async function saveFocusHistory(history: FocusSessionRecord[]): Promise<void> {
  try {
    const store = await loadStore();
    await store.set(HISTORY_KEY, history);
    await store.save();
  } catch {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }
}
