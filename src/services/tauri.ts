import { invoke } from "@tauri-apps/api/core";

export async function bringWindowToFront(): Promise<void> {
  try {
    await invoke("bring_window_to_front");
  } catch {
    window.focus();
  }
}

export async function setAlwaysOnTop(enabled: boolean): Promise<void> {
  try {
    await invoke("set_always_on_top", { enabled });
  } catch {
    // Browser preview cannot change native window state.
  }
}

export async function openOverlay(): Promise<void> {
  await invoke("open_overlay");
}

export async function toggleOverlay(): Promise<boolean> {
  try {
    return await invoke<boolean>("toggle_overlay");
  } catch {
    // Browser preview cannot create native overlay windows.
    return false;
  }
}

export async function closeOverlay(): Promise<void> {
  try {
    await invoke("hide_overlay");
  } catch {
    // Browser preview cannot hide native overlay windows.
  }
}

export async function setOverlayClickThrough(enabled: boolean): Promise<void> {
  try {
    await invoke("set_overlay_click_through", { enabled });
  } catch {
    // Browser preview cannot change native overlay cursor behavior.
  }
}

export async function moveOverlayBy(deltaX: number, deltaY: number): Promise<void> {
  try {
    await invoke("move_overlay_by", {
      deltaX: Math.round(deltaX),
      deltaY: Math.round(deltaY)
    });
  } catch (error) {
    console.error("[overlay] native move failed", error);
  }
}
