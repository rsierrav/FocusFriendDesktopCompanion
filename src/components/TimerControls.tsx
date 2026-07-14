import { Pause, Play, RotateCcw, Square } from "lucide-react";
import type { TimerStatus } from "../types";

interface TimerControlsProps {
  status: TimerStatus;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

export function TimerControls({
  status,
  onStart,
  onPause,
  onResume,
  onReset
}: TimerControlsProps) {
  return (
    <div className="control-row">
      {status === "running" ? (
        <button className="primary-button" onClick={onPause} type="button">
          <Pause size={20} />
          Pause
        </button>
      ) : status === "paused" ? (
        <button className="primary-button" onClick={onResume} type="button">
          <Play size={20} />
          Resume
        </button>
      ) : (
        <button className="primary-button" onClick={onStart} type="button">
          <Play size={20} />
          Start
        </button>
      )}

      <button className="secondary-button" onClick={onReset} type="button">
        {status === "running" || status === "paused" ? <Square size={18} /> : <RotateCcw size={18} />}
        Reset
      </button>
    </div>
  );
}
