import { Maximize2, Pause, Play, Square } from "lucide-react";
import type { TimerSnapshot } from "../types";
import { formatRemaining } from "../utils/time";

interface MiniTimerProps {
  timer: TimerSnapshot;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onExitMini: () => void;
}

export function MiniTimer({ timer, onPause, onResume, onStop, onExitMini }: MiniTimerProps) {
  return (
    <main className="mini-shell">
      <div>
        <div className="mini-label">{timer.mode === "focus" ? "Focus" : "Break"}</div>
        <div className="mini-time">{formatRemaining(timer.remainingMs)}</div>
      </div>
      <div className="mini-actions">
        {timer.status === "running" ? (
          <button aria-label="Pause timer" className="icon-button" onClick={onPause} title="Pause timer" type="button">
            <Pause size={18} />
          </button>
        ) : (
          <button aria-label="Resume timer" className="icon-button" onClick={onResume} title="Resume timer" type="button">
            <Play size={18} />
          </button>
        )}
        <button aria-label="Stop timer" className="icon-button" onClick={onStop} title="Stop timer" type="button">
          <Square size={18} />
        </button>
        <button aria-label="Full window" className="icon-button" onClick={onExitMini} title="Full window" type="button">
          <Maximize2 size={18} />
        </button>
      </div>
    </main>
  );
}
