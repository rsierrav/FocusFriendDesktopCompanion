import { Volume2, VolumeX } from "lucide-react";
import type { AppSettings } from "../types";

interface SettingsPanelProps {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
}

export function SettingsPanel({ settings, onChange }: SettingsPanelProps) {
  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const toggleMute = () => {
    update("muteNotificationSounds", !settings.muteNotificationSounds);
  };

  return (
    <section className="settings panel">
      <div className="section-heading">Settings</div>
      <div className="settings-grid">
        <label>
          Default focus
          <input
            min={1}
            type="number"
            value={settings.defaultFocusMinutes}
            onChange={(event) => update("defaultFocusMinutes", Number(event.target.value))}
          />
        </label>
        <label>
          Default break
          <input
            min={1}
            type="number"
            value={settings.defaultBreakMinutes}
            onChange={(event) => update("defaultBreakMinutes", Number(event.target.value))}
          />
        </label>
        <label>
          Alarm volume
          <div className="volume-control-row">
            <button
              aria-label={settings.muteNotificationSounds ? "Unmute notification sounds" : "Mute notification sounds"}
              className={settings.muteNotificationSounds ? "icon-button muted" : "icon-button"}
              onClick={toggleMute}
              title={settings.muteNotificationSounds ? "Unmute notification sounds" : "Mute notification sounds"}
              type="button"
            >
              {settings.muteNotificationSounds ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>
            <input
              aria-label="Alarm volume"
              max={1}
              min={0}
              step={0.05}
              type="range"
              value={settings.alarmVolume}
              onChange={(event) => update("alarmVolume", Number(event.target.value))}
            />
          </div>
        </label>
      </div>
      <div className="toggle-list">
        <label>
          <input
            checked={settings.repeatAlarmUntilDismissed}
            type="checkbox"
            onChange={(event) => update("repeatAlarmUntilDismissed", event.target.checked)}
          />
          Repeat alarm until dismissed
        </label>
        <label>
          <input
            checked={settings.enableNotifications}
            type="checkbox"
            onChange={(event) => update("enableNotifications", event.target.checked)}
          />
          Native Windows notifications
        </label>
        <label>
          <input
            checked={settings.muteNotificationSounds}
            type="checkbox"
            onChange={(event) => update("muteNotificationSounds", event.target.checked)}
          />
          Mute notification sounds
        </label>
        <label>
          <input
            checked={settings.enableMiniAlwaysOnTop}
            type="checkbox"
            onChange={(event) => update("enableMiniAlwaysOnTop", event.target.checked)}
          />
          Mini mode always on top
        </label>
        <label>
          <input
            checked={settings.enableOverlayClickThrough}
            type="checkbox"
            onChange={(event) => update("enableOverlayClickThrough", event.target.checked)}
          />
          Overlay click-through
        </label>
      </div>
      <label className="wide-label">
        End-of-focus reminder
        <textarea
          rows={3}
          value={settings.focusReminderText}
          onChange={(event) => update("focusReminderText", event.target.value)}
        />
      </label>
    </section>
  );
}
