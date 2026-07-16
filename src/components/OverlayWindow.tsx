import { emit, emitTo, listen } from "@tauri-apps/api/event";
import { Eye, MousePointer2, Pause, Play, Square, X } from "lucide-react";
import type { MouseEvent, PointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { closeOverlay, moveOverlayBy } from "../services/tauri";
import type { OverlayAction, OverlaySnapshot, TimerSnapshot } from "../types";
import { readOverlaySnapshot } from "../utils/overlayStateBridge";
import { formatRemaining } from "../utils/time";
import { deriveLiveTimerSnapshot } from "../utils/timerState";

interface OverlayWindowProps {
  initialSnapshot: OverlaySnapshot;
}

const idleTimer: TimerSnapshot = {
  mode: "focus",
  status: "idle",
  durationMs: 25 * 60_000,
  remainingMs: 25 * 60_000,
  startedAt: null,
  endAt: null,
  pausedRemainingMs: null
};

const fallbackSnapshot: OverlaySnapshot = {
  timer: idleTimer,
  focusReminderText: "No active timer",
  alarmActive: false,
  clickThrough: false
};

export function OverlayWindow({ initialSnapshot }: OverlayWindowProps) {
  const dragRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const [snapshot, setSnapshot] = useState<OverlaySnapshot>(() => {
    return readOverlaySnapshot() ?? initialSnapshot ?? fallbackSnapshot;
  });
  const [hasReceivedState, setHasReceivedState] = useState(() => readOverlaySnapshot() !== null);

  useEffect(() => {
    const unlistenPromise = listen<OverlaySnapshot>("overlay-state", (event) => {
      console.info("[overlay] timer state received", {
        status: event.payload.timer.status,
        mode: event.payload.timer.mode,
        endAt: event.payload.timer.endAt,
        clickThrough: event.payload.clickThrough
      });
      setSnapshot(event.payload);
      setHasReceivedState(true);
    });

    console.info("[overlay] frontend mounted");
    console.info("[overlay] listeners registered");
    unlistenPromise
      .then(() => {
        console.info("[overlay] timer state requested");
        emit("timer-state-requested", null).catch((error) => {
          console.error("[overlay] failed to request timer state", error);
        });
        emitTo("main", "timer-state-requested", null).catch(() => undefined);
      })
      .catch((error) => console.error("[overlay] listener registration failed", error));

    return () => {
      unlistenPromise.then((unlisten) => unlisten()).catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const syncStoredSnapshot = () => {
      const stored = readOverlaySnapshot();
      if (stored) {
        setSnapshot(stored);
        setHasReceivedState(true);
      }
    };

    syncStoredSnapshot();
    const syncId = window.setInterval(syncStoredSnapshot, 500);
    return () => window.clearInterval(syncId);
  }, []);

  useEffect(() => {
    const tickId = window.setInterval(() => {
      setSnapshot((current) => ({
        ...current,
        timer: deriveLiveTimerSnapshot(current.timer)
      }));
    }, 250);

    return () => window.clearInterval(tickId);
  }, []);

  const sendAction = (action: OverlayAction) => {
    emit("overlay-action", action).catch(() => undefined);
  };

  const hideOverlay = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    console.info("[overlay] close button clicked");
    console.info("[overlay] hide-overlay command invoked");
    try {
      await closeOverlay();
    } catch (error) {
      console.error("[overlay] hide-overlay command failed", error);
    }
  };

  const toggleClickThrough = () => {
    emit("overlay-click-through", !snapshot.clickThrough).catch(() => undefined);
    emitTo("main", "overlay-click-through", !snapshot.clickThrough).catch(() => undefined);
  };

  const startDragging = (event: PointerEvent<HTMLElement>) => {
    const target = event.target;
    if (target instanceof Element && target.closest("button, input, select, textarea, a")) {
      return;
    }

    if (snapshot.clickThrough || event.button !== 0) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      x: event.screenX,
      y: event.screenY
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDragging = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.screenX - drag.x;
    const deltaY = event.screenY - drag.y;
    if (deltaX === 0 && deltaY === 0) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      x: event.screenX,
      y: event.screenY
    };
    moveOverlayBy(deltaX, deltaY);
  };

  const stopDragging = (event: PointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  };

  const { timer } = snapshot;
  const timerIsActive = timer.status === "running" || timer.status === "paused" || timer.status === "complete";
  const modeLabel = timer.mode === "focus" ? "Focus" : "Break";
  const statusLabel = timerIsActive
    ? timer.status === "running"
      ? modeLabel
      : timer.status
    : "No active timer";
  const overlayMessage = !hasReceivedState
    ? "Loading timer state..."
    : !timerIsActive
      ? "No active timer"
      : timer.status === "complete"
        ? timer.mode === "focus"
          ? snapshot.focusReminderText
          : "Break complete."
        : timer.status === "paused"
          ? `${modeLabel} paused.`
          : timer.mode === "focus"
            ? "Focus in progress."
            : "Take your movement break.";

  return (
    <main className="overlay-shell">
      <section
        className="overlay-card"
        onPointerCancel={stopDragging}
        onPointerDown={startDragging}
        onPointerMove={moveDragging}
        onPointerUp={stopDragging}
      >
        <div className="overlay-header">
          <div className="overlay-title-area" data-tauri-drag-region>
            <div className="overlay-label" data-tauri-drag-region>{statusLabel}</div>
            <div className="overlay-time" data-tauri-drag-region>{formatRemaining(timer.remainingMs)}</div>
          </div>
          <div
            className="overlay-drag-handle"
            data-tauri-drag-region
            title="Drag overlay"
          />
          <button
            aria-label="Hide timer overlay"
            className="overlay-icon"
            onClick={hideOverlay}
            title="Hide timer overlay"
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        <div className="overlay-message" data-tauri-drag-region>
          {overlayMessage}
        </div>

        <div className="overlay-actions">
          {timerIsActive ? (
            <>
              <button
                aria-label={timer.status === "running" ? "Pause timer" : "Resume timer"}
                className="overlay-icon"
                onClick={() => sendAction("pause-resume")}
                title={timer.status === "running" ? "Pause timer" : "Resume timer"}
                type="button"
              >
                {timer.status === "running" ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button
                aria-label="Stop timer"
                className="overlay-icon"
                onClick={() => sendAction("stop")}
                title="Stop timer"
                type="button"
              >
                <Square size={17} />
              </button>
            </>
          ) : null}
          <button
            aria-label="Show main app"
            className="overlay-icon"
            onClick={() => sendAction("show-main")}
            title="Show main app"
            type="button"
          >
            <Eye size={17} />
          </button>
          <button
            aria-label={snapshot.clickThrough ? "Disable click-through" : "Enable click-through"}
            className={snapshot.clickThrough ? "overlay-icon active" : "overlay-icon"}
            onClick={toggleClickThrough}
            title={snapshot.clickThrough ? "Disable click-through" : "Enable click-through"}
            type="button"
          >
            <MousePointer2 size={17} />
          </button>
        </div>
      </section>
    </main>
  );
}
