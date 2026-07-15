import { useCallback, useEffect, useRef, useState } from "react";
import type { TimerMode, TimerSnapshot } from "../types";
import {
  createIdleTimer,
  pauseTimerSession,
  resumeTimerSession,
  startTimerSession
} from "../utils/timerState";

const initialTimer: TimerSnapshot = createIdleTimer("focus", 25 * 60_000);

export function useTimer(onComplete: (mode: TimerMode, timer: TimerSnapshot) => void) {
  const [timer, setTimer] = useState<TimerSnapshot>(initialTimer);
  const completedRef = useRef(false);

  const syncRemaining = useCallback(() => {
    setTimer((current) => {
      if (current.status !== "running" || current.endAt === null) {
        return current;
      }

      const remainingMs = Math.max(0, current.endAt - Date.now());
      if (remainingMs === 0 && !completedRef.current) {
        completedRef.current = true;
        window.setTimeout(() => onComplete(current.mode, current), 0);
        return {
          ...current,
          status: "complete",
          remainingMs: 0,
          endAt: null,
          pausedRemainingMs: null
        };
      }

      return { ...current, remainingMs };
    });
  }, [onComplete]);

  useEffect(() => {
    const tickId = window.setInterval(syncRemaining, 500);
    const handleVisibility = () => syncRemaining();
    const handleFocus = () => syncRemaining();

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearInterval(tickId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
    };
  }, [syncRemaining]);

  const start = useCallback((mode: TimerMode, durationMs: number) => {
    completedRef.current = false;
    setTimer(startTimerSession(mode, durationMs));
  }, []);

  const pause = useCallback(() => {
    setTimer((current) => {
      if (current.status !== "running") {
        return current;
      }
      return pauseTimerSession(current);
    });
  }, []);

  const resume = useCallback(() => {
    setTimer((current) => {
      if (current.status !== "paused") {
        return current;
      }
      completedRef.current = false;
      return resumeTimerSession(current);
    });
  }, []);

  const reset = useCallback((durationMs?: number) => {
    completedRef.current = false;
    setTimer((current) => {
      const nextDuration = durationMs ?? current.durationMs;
      return {
        ...current,
        status: "idle",
        durationMs: nextDuration,
        remainingMs: nextDuration,
        startedAt: null,
        endAt: null,
        pausedRemainingMs: null
      };
    });
  }, []);

  const stop = useCallback(() => {
    completedRef.current = false;
    setTimer((current) => ({
      ...current,
      status: "idle",
      remainingMs: current.durationMs,
      startedAt: null,
      endAt: null,
      pausedRemainingMs: null
    }));
  }, []);

  const switchMode = useCallback((mode: TimerMode, durationMs: number) => {
    completedRef.current = false;
    setTimer(createIdleTimer(mode, durationMs));
  }, []);

  return { timer, start, pause, resume, reset, stop, switchMode };
}
