import type { TimerSnapshot } from "../types";
import { formatRemaining } from "../utils/time";

interface TimerDisplayProps {
  timer: TimerSnapshot;
}

export function TimerDisplay({ timer }: TimerDisplayProps) {
  const modeLabel = timer.mode === "focus" ? "Focus mode" : "Break mode";
  const statusLabel =
    timer.status === "running"
      ? modeLabel
      : timer.status === "paused"
        ? "Paused mode"
        : timer.status === "complete"
          ? "Complete"
          : modeLabel;

  return (
    <section className={`timer-card ${timer.mode}`}>
      <div className="timer-status">{statusLabel}</div>
      <div className="timer-time" aria-live="polite">
        {formatRemaining(timer.remainingMs)}
      </div>
      <div className="timer-subtitle">
        {timer.mode === "focus"
          ? "Stay with one task until the bell."
          : "Step away and let your eyes reset."}
      </div>
    </section>
  );
}
