import type { FocusSessionRecord, TimerMode, TimerSnapshot } from "../types";

export function createFocusSessionRecord(
  mode: TimerMode,
  completedTimer: TimerSnapshot,
  tag: string,
  completedAt: number = Date.now()
): FocusSessionRecord | null {
  if (mode !== "focus" || completedTimer.status !== "running") {
    return null;
  }

  return {
    id: `${completedAt}-${Math.random().toString(36).slice(2)}`,
    startedAt: completedTimer.startedAt ?? completedAt - completedTimer.durationMs,
    completedAt,
    durationMs: completedTimer.durationMs,
    tag
  };
}
