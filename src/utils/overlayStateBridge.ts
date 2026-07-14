import type { OverlaySnapshot } from "../types";

const overlaySnapshotKey = "focus-friend-companion.overlaySnapshot";

function isSnapshot(value: unknown): value is OverlaySnapshot {
  if (!value || typeof value !== "object") {
    return false;
  }

  const snapshot = value as OverlaySnapshot;
  return (
    !!snapshot.timer &&
    typeof snapshot.timer.durationMs === "number" &&
    typeof snapshot.timer.remainingMs === "number" &&
    typeof snapshot.focusReminderText === "string" &&
    typeof snapshot.alarmActive === "boolean" &&
    typeof snapshot.clickThrough === "boolean"
  );
}

export function writeOverlaySnapshot(snapshot: OverlaySnapshot): void {
  try {
    window.localStorage.setItem(overlaySnapshotKey, JSON.stringify(snapshot));
  } catch {
    // Tauri events still carry state if storage is unavailable.
  }
}

export function readOverlaySnapshot(): OverlaySnapshot | null {
  try {
    const stored = window.localStorage.getItem(overlaySnapshotKey);
    if (!stored) {
      return null;
    }

    const parsed = JSON.parse(stored);
    return isSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
