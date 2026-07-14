import type { OverlaySnapshot, TimerMode, TimerSnapshot } from "../types";

export function createIdleTimer(mode: TimerMode, durationMs: number): TimerSnapshot {
  return {
    mode,
    status: "idle",
    durationMs,
    remainingMs: durationMs,
    startedAt: null,
    endAt: null,
    pausedRemainingMs: null
  };
}

export function startTimerSession(mode: TimerMode, durationMs: number, now = Date.now()): TimerSnapshot {
  const safeDurationMs = Math.max(1, Math.round(durationMs));

  return {
    mode,
    status: "running",
    durationMs: safeDurationMs,
    remainingMs: safeDurationMs,
    startedAt: now,
    endAt: now + safeDurationMs,
    pausedRemainingMs: null
  };
}

export function pauseTimerSession(timer: TimerSnapshot, now = Date.now()): TimerSnapshot {
  if (timer.status !== "running") {
    return timer;
  }

  const remainingMs = timer.endAt ? Math.max(0, timer.endAt - now) : timer.remainingMs;

  return {
    ...timer,
    status: "paused",
    remainingMs,
    endAt: null,
    pausedRemainingMs: remainingMs
  };
}

export function resumeTimerSession(timer: TimerSnapshot, now = Date.now()): TimerSnapshot {
  if (timer.status !== "paused") {
    return timer;
  }

  const remainingMs = timer.pausedRemainingMs ?? timer.remainingMs;

  return {
    ...timer,
    status: "running",
    remainingMs,
    endAt: now + remainingMs,
    pausedRemainingMs: null
  };
}

export function buildOverlaySnapshot(
  timer: TimerSnapshot,
  focusReminderText: string,
  alarmActive: boolean,
  clickThrough: boolean
): OverlaySnapshot {
  return {
    timer,
    focusReminderText,
    alarmActive,
    clickThrough
  };
}

export function deriveLiveTimerSnapshot(timer: TimerSnapshot, now = Date.now()): TimerSnapshot {
  if (timer.status === "running" && timer.endAt !== null) {
    return {
      ...timer,
      remainingMs: Math.max(0, timer.endAt - now)
    };
  }

  if (timer.status === "paused" && timer.pausedRemainingMs !== null) {
    return {
      ...timer,
      remainingMs: timer.pausedRemainingMs
    };
  }

  return timer;
}
