import {
  isPermissionGranted,
  requestPermission,
  sendNotification
} from "@tauri-apps/plugin-notification";

export async function notifyTimerComplete(title: string, body: string): Promise<void> {
  try {
    let granted = await isPermissionGranted();
    if (!granted) {
      granted = (await requestPermission()) === "granted";
    }

    if (granted) {
      sendNotification({ title, body });
    }
  } catch {
    if ("Notification" in window) {
      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();

      if (permission === "granted") {
        new Notification(title, { body });
      }
    }
  }
}
