import { emit, emitTo, listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { BarChart3, Clock, MonitorUp, Settings, Shrink } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnalyticsPanel } from "./components/AnalyticsPanel";
import { BreakReminder } from "./components/BreakReminder";
import { DurationPresets } from "./components/DurationPresets";
import { MiniTimer } from "./components/MiniTimer";
import { OverlayWindow } from "./components/OverlayWindow";
import { SessionCompleteDialog } from "./components/SessionCompleteDialog";
import { SettingsPanel } from "./components/SettingsPanel";
import { TimerControls } from "./components/TimerControls";
import { TagSelector } from "./components/TagSelector";
import { TimerDisplay } from "./components/TimerDisplay";
import { prepareAudio, startAlarm, stopAlarm } from "./services/alarm";
import { loadFocusHistory, saveFocusHistory } from "./services/focusHistory";
import { notifyTimerComplete } from "./services/notifications";
import { defaultSettings, loadBrowserSettings, loadSettings, saveSettings } from "./services/settings";
import {
  bringWindowToFront,
  closeOverlay,
  openOverlay,
  setAlwaysOnTop,
  setOverlayClickThrough
} from "./services/tauri";
import type { AppSettings, FocusSessionRecord, OverlayAction, OverlaySnapshot, TimerMode, TimerSnapshot } from "./types";
import { writeOverlaySnapshot } from "./utils/overlayStateBridge";
import { createFocusSessionRecord } from "./utils/focusSessionRecord";
import { minutesToMs, msToMinutes } from "./utils/time";
import { buildOverlaySnapshot } from "./utils/timerState";
import { useTimer } from "./hooks/useTimer";

const focusPresets = [25, 30, 45, 60];
const breakPresets = [5, 10, 15];

function getWindowLabel(): string {
  try {
    if ("__TAURI_INTERNALS__" in window) {
      return getCurrentWindow().label;
    }
  } catch {
    // Browser preview has no Tauri window metadata.
  }
  return "main";
}

export default function App() {
  const [windowLabel] = useState(getWindowLabel);
  const [settings, setSettings] = useState<AppSettings>(() => loadBrowserSettings());
  const [focusMinutes, setFocusMinutes] = useState(defaultSettings.defaultFocusMinutes);
  const [breakMinutes, setBreakMinutes] = useState(defaultSettings.defaultBreakMinutes);
  const [showSettings, setShowSettings] = useState(false);
  const [miniMode, setMiniMode] = useState(false);
  const [completionDialog, setCompletionDialog] = useState<TimerMode | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [overlayClickThrough, setOverlayClickThroughState] = useState(false);
  const [activeTab, setActiveTab] = useState<"timer" | "analytics">("timer");
  const [selectedTag, setSelectedTag] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [focusHistory, setFocusHistory] = useState<FocusSessionRecord[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const handleComplete = useCallback(
    async (mode: TimerMode, completedTimer: TimerSnapshot) => {
      setCompletionDialog(mode);
      await bringWindowToFront();
      if (!settings.muteNotificationSounds) {
        await startAlarm(mode, settings.alarmVolume, settings.repeatAlarmUntilDismissed);
      }

      const completedFocusRecord = createFocusSessionRecord(mode, completedTimer, selectedTag);
      if (completedFocusRecord) {
        setFocusHistory((current) => [completedFocusRecord, ...current]);
      }

      if (settings.enableNotifications) {
        await notifyTimerComplete(
          mode === "focus" ? "Focus session complete" : "Break complete",
          mode === "focus"
            ? "Time to stop working. Stand up, move around, and refill your water."
            : "Break complete. You may begin another focus session."
        );
      }
    },
    [
      selectedTag,
      settings.alarmVolume,
      settings.enableNotifications,
      settings.muteNotificationSounds,
      settings.repeatAlarmUntilDismissed
    ]
  );

  const { timer, start, pause, resume, reset, stop, switchMode } = useTimer(handleComplete);

  const overlaySnapshot: OverlaySnapshot = useMemo(
    () => buildOverlaySnapshot(timer, settings.focusReminderText, completionDialog !== null, overlayClickThrough),
    [completionDialog, overlayClickThrough, settings.focusReminderText, timer]
  );

  const publishOverlayState = useCallback((snapshot: OverlaySnapshot) => {
    writeOverlaySnapshot(snapshot);
    emit("overlay-state", snapshot).catch(() => undefined);
    emitTo("overlay", "overlay-state", snapshot).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (windowLabel === "overlay") {
      return;
    }

    publishOverlayState(overlaySnapshot);
  }, [overlaySnapshot, publishOverlayState, windowLabel]);

  useEffect(() => {
    loadFocusHistory().then((storedHistory) => {
      setFocusHistory(storedHistory);
      setHistoryLoaded(true);
    });
    loadSettings().then((stored) => {
      setSettings(stored);
      setFocusMinutes(stored.defaultFocusMinutes);
      setBreakMinutes(stored.defaultBreakMinutes);
      setOverlayClickThroughState(stored.enableOverlayClickThrough);
      setOverlayClickThrough(stored.enableOverlayClickThrough);
      setSettingsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (settingsLoaded) {
      saveSettings(settings);
    }
  }, [settings, settingsLoaded]);

  useEffect(() => {
    if (historyLoaded) {
      saveFocusHistory(focusHistory);
    }
  }, [focusHistory, historyLoaded]);

  useEffect(() => {
    setAlwaysOnTop(miniMode && settings.enableMiniAlwaysOnTop);
  }, [miniMode, settings.enableMiniAlwaysOnTop]);

  useEffect(() => {
    if (windowLabel === "overlay") {
      return undefined;
    }

    const unlistenPromise = listen<string>("tray-action", (event) => {
      if (event.payload === "pause-resume") {
        if (timer.status === "running") {
          pause();
        } else if (timer.status === "paused") {
          resume();
        }
      }

      if (event.payload === "stop") {
        stopAlarm();
        setCompletionDialog(null);
        stop();
      }

      if (event.payload === "show-overlay") {
        openOverlay().then(() => {
          console.info("[main] overlay shown from tray");
          publishOverlayState(overlaySnapshot);
        });
      }

      if (event.payload === "disable-overlay-click-through") {
        console.info("[main] click-through disabled from tray");
        setOverlayClickThroughState(false);
        setSettings((current) => ({ ...current, enableOverlayClickThrough: false }));
        setOverlayClickThrough(false);
      }

      if (event.payload === "enable-overlay-click-through") {
        console.info("[main] click-through enabled from tray");
        setOverlayClickThroughState(true);
        setSettings((current) => ({ ...current, enableOverlayClickThrough: true }));
        setOverlayClickThrough(true);
      }
    });

    return () => {
      unlistenPromise.then((unlisten) => unlisten()).catch(() => undefined);
    };
  }, [overlaySnapshot, pause, publishOverlayState, resume, stop, timer.status, windowLabel]);

  useEffect(() => {
    if (windowLabel === "overlay") {
      return undefined;
    }

    const overlayReadyPromise = listen("timer-state-requested", () => {
      console.info("[main] timer state requested");
      publishOverlayState(overlaySnapshot);
    });
    const overlayActionPromise = listen<OverlayAction>("overlay-action", (event) => {
      if (event.payload === "pause-resume") {
        if (timer.status === "running") {
          pause();
        } else if (timer.status === "paused") {
          resume();
        }
      }

      if (event.payload === "stop") {
        handleStop();
      }

      if (event.payload === "show-main") {
        bringWindowToFront();
      }

      if (event.payload === "close-overlay") {
        console.info("[main] overlay hidden");
        closeOverlay();
      }
    });
    const clickThroughPromise = listen<boolean>("overlay-click-through", (event) => {
      console.info(`[main] click-through ${event.payload ? "enabled" : "disabled"}`);
      setOverlayClickThroughState(event.payload);
      setSettings((current) => ({ ...current, enableOverlayClickThrough: event.payload }));
      setOverlayClickThrough(event.payload);
    });

    return () => {
      overlayReadyPromise.then((unlisten) => unlisten()).catch(() => undefined);
      overlayActionPromise.then((unlisten) => unlisten()).catch(() => undefined);
      clickThroughPromise.then((unlisten) => unlisten()).catch(() => undefined);
    };
  }, [overlaySnapshot, pause, publishOverlayState, resume, timer.status, windowLabel]);

  const selectedMinutes = timer.mode === "focus" ? focusMinutes : breakMinutes;
  const customDurationLabel = timer.mode === "focus" ? "Custom focus duration" : "Custom break duration";
  const timerIsActive = timer.status === "running" || timer.status === "paused";

  const appClassName = useMemo(() => {
    const classes = ["app-shell", timer.mode];
    if (miniMode) {
      classes.push("mini");
    }
    return classes.join(" ");
  }, [miniMode, timer.mode]);

  const updateSettings = (nextSettings: AppSettings) => {
    setSettings(nextSettings);
    setFocusMinutes(nextSettings.defaultFocusMinutes);
    setBreakMinutes(nextSettings.defaultBreakMinutes);
    setOverlayClickThroughState(nextSettings.enableOverlayClickThrough);
    setOverlayClickThrough(nextSettings.enableOverlayClickThrough);
  };

  const addTag = (tag: string) => {
    const nextTag = tag.trim();
    if (!nextTag) {
      return;
    }
    setSettings((current) => ({
      ...current,
      tags: current.tags.includes(nextTag) ? current.tags : [...current.tags, nextTag]
    }));
    setSelectedTag(nextTag);
  };

  const deleteTag = (tag: string) => {
    setSettings((current) => ({
      ...current,
      tags: current.tags.filter((existingTag) => existingTag !== tag)
    }));
    setSelectedTag((current) => (current === tag ? "" : current));
    setTagFilter((current) => (current === tag ? "" : current));
  };

  const updateHistorySessionTag = (sessionId: string, tag: string) => {
    setFocusHistory((current) =>
      current.map((session) => (session.id === sessionId ? { ...session, tag } : session))
    );
  };

  const startCurrentMode = async () => {
    await prepareAudio();
    setCompletionDialog(null);
    start(timer.mode, timer.durationMs);
  };

  const startFocus = async () => {
    await prepareAudio();
    stopAlarm();
    setCompletionDialog(null);
    start("focus", minutesToMs(focusMinutes));
  };

  const startBreak = async () => {
    await prepareAudio();
    stopAlarm();
    setCompletionDialog(null);
    start("break", minutesToMs(breakMinutes));
  };

  const dismissAlarm = () => {
    stopAlarm();
    setCompletionDialog(null);
  };

  const handleReset = () => {
    stopAlarm();
    setCompletionDialog(null);
    reset(minutesToMs(selectedMinutes));
  };

  const handleStop = () => {
    stopAlarm();
    setCompletionDialog(null);
    stop();
  };

  const handleOpenOverlay = async () => {
    publishOverlayState(overlaySnapshot);
    emit("main-open-overlay-requested", null).catch((error) => {
      console.error("[main] failed to emit native overlay request", error);
    });
    try {
      await openOverlay();
      console.info("[main] overlay shown from main button");
      publishOverlayState(overlaySnapshot);
    } catch (error) {
      console.error("[main] failed to open overlay from main button", error);
    }
    window.setTimeout(() => publishOverlayState(overlaySnapshot), 200);
  };

  const handleCustomDuration = (minutes: number) => {
    const nextMinutes = Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 1;
    if (timer.mode === "focus") {
      setFocusMinutes(nextMinutes);
    } else {
      setBreakMinutes(nextMinutes);
    }
    reset(minutesToMs(nextMinutes));
  };

  if (windowLabel === "overlay") {
    return <OverlayWindow initialSnapshot={overlaySnapshot} />;
  }

  if (miniMode) {
    return (
      <div className={appClassName}>
        <MiniTimer
          timer={timer}
          onPause={pause}
          onResume={resume}
          onStop={handleStop}
          onExitMini={() => setMiniMode(false)}
        />
        <SessionCompleteDialog
          kind={completionDialog}
          reminderText={settings.focusReminderText}
          onDismiss={dismissAlarm}
          onStartBreak={startBreak}
          onStartFocus={startFocus}
        />
      </div>
    );
  }

  return (
    <div className={appClassName}>
      <header className="app-header">
        <div className="header-empty" aria-hidden="true" />
        <div className="header-actions">
          <button
            aria-label="Mini timer"
            className="icon-button"
            disabled={timer.status === "idle"}
            onClick={() => setMiniMode(true)}
            title="Mini timer"
            type="button"
          >
            <Shrink size={19} />
          </button>
          <button
            aria-label="Open overlay"
            className="icon-button"
            onClick={handleOpenOverlay}
            title="Open overlay"
            type="button"
          >
            <MonitorUp size={19} />
          </button>
          <button
            aria-label="Settings"
            className="icon-button"
            onClick={() => setShowSettings((visible) => !visible)}
            title="Settings"
            type="button"
          >
            <Settings size={19} />
          </button>
        </div>
      </header>

      <nav className="tab-row" aria-label="Main sections">
        <button
          className={activeTab === "timer" ? "segment active" : "segment"}
          onClick={() => setActiveTab("timer")}
          type="button"
        >
          <Clock size={16} /> Timer
        </button>
        <button
          className={activeTab === "analytics" ? "segment active" : "segment"}
          onClick={() => setActiveTab("analytics")}
          type="button"
        >
          <BarChart3 size={16} /> Analytics
        </button>
      </nav>

      {activeTab === "timer" ? (
        <main className="main-layout">
        <section className="primary-column">
          <TimerDisplay timer={timer} />
          <TimerControls
            status={timer.status}
            onStart={startCurrentMode}
            onPause={pause}
            onResume={resume}
            onReset={handleReset}
          />
          <div className="mode-switch">
            <button
              className={timer.mode === "focus" ? "segment active" : "segment"}
              disabled={timerIsActive}
              onClick={() => switchMode("focus", minutesToMs(focusMinutes))}
              type="button"
            >
              Focus
            </button>
            <button
              className={timer.mode === "break" ? "segment active" : "segment"}
              disabled={timerIsActive}
              onClick={() => switchMode("break", minutesToMs(breakMinutes))}
              type="button"
            >
              Break
            </button>
          </div>
        </section>

        <aside className="side-column">
          <DurationPresets
            disabled={timerIsActive}
            label={timer.mode === "focus" ? "Focus presets" : "Break presets"}
            onSelect={handleCustomDuration}
            presets={timer.mode === "focus" ? focusPresets : breakPresets}
            selectedMinutes={selectedMinutes}
          />
          <section className="panel">
            <label className="duration-input">
              {customDurationLabel}
              <input
                disabled={timerIsActive}
                min={1}
                type="number"
                value={msToMinutes(minutesToMs(selectedMinutes))}
                onChange={(event) => handleCustomDuration(Number(event.target.value))}
              />
            </label>
          </section>
          <TagSelector
            disabled={timerIsActive}
            selectedTag={selectedTag}
            tags={settings.tags}
            onAddTag={addTag}
            onChange={setSelectedTag}
            onDeleteTag={deleteTag}
          />
          <BreakReminder visible={timer.mode === "break"} />
        </aside>
        </main>
      ) : (
        <AnalyticsPanel
          history={focusHistory}
          selectedFilter={tagFilter}
          tags={settings.tags}
          onFilterChange={setTagFilter}
          onUpdateSessionTag={updateHistorySessionTag}
        />
      )}

      {showSettings ? <SettingsPanel settings={settings} onChange={updateSettings} /> : null}

      <SessionCompleteDialog
        kind={completionDialog}
        reminderText={settings.focusReminderText}
        onDismiss={dismissAlarm}
        onStartBreak={startBreak}
        onStartFocus={startFocus}
      />
    </div>
  );
}
