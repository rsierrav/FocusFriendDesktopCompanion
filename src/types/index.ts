export type TimerMode = "focus" | "break";
export type TimerStatus = "idle" | "running" | "paused" | "complete";

export interface TimerSnapshot {
  mode: TimerMode;
  status: TimerStatus;
  durationMs: number;
  remainingMs: number;
  startedAt: number | null;
  endAt: number | null;
  pausedRemainingMs: number | null;
}

export interface AppSettings {
  defaultFocusMinutes: number;
  defaultBreakMinutes: number;
  alarmVolume: number;
  repeatAlarmUntilDismissed: boolean;
  enableNotifications: boolean;
  muteNotificationSounds: boolean;
  enableMiniAlwaysOnTop: boolean;
  enableOverlayClickThrough: boolean;
  focusReminderText: string;
  tags: string[];
}

export interface FocusSessionRecord {
  id: string;
  startedAt: number;
  completedAt: number;
  durationMs: number;
  tag: string;
}

export interface OverlaySnapshot {
  timer: TimerSnapshot;
  focusReminderText: string;
  alarmActive: boolean;
  clickThrough: boolean;
}

export type OverlayAction = "pause-resume" | "stop" | "show-main" | "close-overlay";
