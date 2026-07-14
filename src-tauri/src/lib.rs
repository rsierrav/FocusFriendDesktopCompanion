use std::sync::Mutex;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Listener, Manager, PhysicalPosition, WebviewUrl, WebviewWindowBuilder,
    WindowEvent, Wry,
};

const OVERLAY_LABEL: &str = "overlay";

#[derive(Default)]
struct OverlayState {
    click_through: Mutex<bool>,
    click_through_item: Mutex<Option<MenuItem<Wry>>>,
}

fn set_overlay_click_through_state(app: &AppHandle, enabled: bool) {
    let state = app.state::<OverlayState>();

    if let Ok(mut click_through) = state.click_through.lock() {
        *click_through = enabled;
    }

    if let Ok(item_guard) = state.click_through_item.lock() {
        if let Some(item) = item_guard.as_ref() {
            let label = if enabled {
                "Disable overlay click-through"
            } else {
                "Enable overlay click-through"
            };
            let _ = item.set_text(label);
        }
    }

    if let Some(window) = app.get_webview_window(OVERLAY_LABEL) {
        let _ = window.set_ignore_cursor_events(enabled);
    }

    println!(
        "[tauri] overlay click-through {}",
        if enabled { "enabled" } else { "disabled" }
    );
}

fn overlay_click_through_enabled(app: &AppHandle) -> bool {
    app.state::<OverlayState>()
        .click_through
        .lock()
        .map(|value| *value)
        .unwrap_or(false)
}

#[tauri::command]
fn bring_window_to_front(app: AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "main window was not found".to_string())?;

    window.unminimize().map_err(|error| error.to_string())?;
    window.show().map_err(|error| error.to_string())?;
    window.set_focus().map_err(|error| error.to_string())?;
    Ok(())
}

#[tauri::command]
fn set_always_on_top(app: AppHandle, enabled: bool) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "main window was not found".to_string())?;

    window
        .set_always_on_top(enabled)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn open_overlay(app: AppHandle) -> Result<(), String> {
    open_overlay_window(&app)
}

#[tauri::command]
fn toggle_overlay(app: AppHandle) -> Result<bool, String> {
    if let Some(window) = app.get_webview_window(OVERLAY_LABEL) {
        let visible = window.is_visible().map_err(|error| error.to_string())?;
        if visible {
            window.hide().map_err(|error| error.to_string())?;
            println!("[tauri] overlay toggled hidden");
            return Ok(false);
        }
    }

    open_overlay_window(&app)?;
    println!("[tauri] overlay toggled shown");
    Ok(true)
}

#[tauri::command]
fn hide_overlay(app: AppHandle) -> Result<(), String> {
    println!("[tauri] hide-overlay command invoked");
    if let Some(window) = app.get_webview_window(OVERLAY_LABEL) {
        println!("[tauri] overlay window found");
        window.hide().map_err(|error| {
            println!("[tauri] overlay hide failed: {error}");
            error.to_string()
        })?;
        println!("[tauri] overlay hide succeeded");
    } else {
        println!("[tauri] overlay hide failed: window not found");
    }

    Ok(())
}

#[tauri::command]
fn set_overlay_click_through(app: AppHandle, enabled: bool) -> Result<(), String> {
    set_overlay_click_through_state(&app, enabled);
    Ok(())
}

#[tauri::command]
fn move_overlay_by(app: AppHandle, delta_x: i32, delta_y: i32) -> Result<(), String> {
    let window = app
        .get_webview_window(OVERLAY_LABEL)
        .ok_or_else(|| "overlay window was not found".to_string())?;
    let position = window.outer_position().map_err(|error| error.to_string())?;
    window
        .set_position(PhysicalPosition::new(position.x + delta_x, position.y + delta_y))
        .map_err(|error| error.to_string())
}

fn overlay_initialization_script() -> &'static str {
    r#"
window.addEventListener('DOMContentLoaded', function () {
  window.setTimeout(function () {
    var root = document.getElementById('root');
    if (!root || root.childElementCount > 0) {
      return;
    }
    root.innerHTML = '<main class="overlay-shell"><section class="overlay-card"><div class="overlay-label">Overlay failed to render</div><div class="overlay-time">--:--</div><div class="overlay-message">The overlay page loaded, but the app script did not mount.</div></section></main>';
  }, 800);
});
"#
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn open_overlay_window(app: &AppHandle) -> Result<(), String> {
    let click_through = overlay_click_through_enabled(app);

    if let Some(window) = app.get_webview_window(OVERLAY_LABEL) {
        window.show().map_err(|error| error.to_string())?;
        window.unminimize().map_err(|error| error.to_string())?;
        window
            .set_always_on_top(true)
            .map_err(|error| error.to_string())?;
        window.set_focus().map_err(|error| error.to_string())?;
        window
            .set_ignore_cursor_events(click_through)
            .map_err(|error| error.to_string())?;
        println!("[tauri] overlay shown");
        return Ok(());
    }

    println!("[tauri] creating overlay window");
    let overlay = WebviewWindowBuilder::new(
        app,
        OVERLAY_LABEL,
        WebviewUrl::App("index.html".into()),
    )
    .title("Focus Friend Overlay")
    .inner_size(340.0, 190.0)
    .min_inner_size(340.0, 190.0)
    .max_inner_size(340.0, 190.0)
    .decorations(false)
    .resizable(false)
    .skip_taskbar(true)
    .always_on_top(true)
    .transparent(false)
    .shadow(true)
    .initialization_script(overlay_initialization_script())
    .build()
    .map_err(|error| error.to_string())?;

    overlay
        .set_always_on_top(true)
        .map_err(|error| error.to_string())?;
    overlay
        .set_ignore_cursor_events(click_through)
        .map_err(|error| error.to_string())?;
    overlay.show().map_err(|error| error.to_string())?;
    overlay.set_focus().map_err(|error| error.to_string())?;

    let overlay_window = overlay.clone();
    overlay.on_window_event(move |event| {
        if let WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            let _ = overlay_window.hide();
            println!("[tauri] overlay hidden");
        }
    });

    println!("[tauri] overlay shown");
    Ok(())
}

fn create_tray(app: &AppHandle) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(app, "show", "Show app", true, None::<&str>)?;
    let overlay_item = MenuItem::with_id(app, "show-overlay", "Show overlay", true, None::<&str>)?;
    let pause_resume_item =
        MenuItem::with_id(app, "pause-resume", "Pause or resume timer", true, None::<&str>)?;
    let stop_item = MenuItem::with_id(app, "stop", "Stop timer", true, None::<&str>)?;
    let click_through_item = MenuItem::with_id(
        app,
        "toggle-overlay-click-through",
        "Enable overlay click-through",
        true,
        None::<&str>,
    )?;
    if let Ok(mut item_guard) = app
        .state::<OverlayState>()
        .click_through_item
        .lock()
    {
        *item_guard = Some(click_through_item.clone());
    }
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(
        app,
        &[
            &show_item,
            &overlay_item,
            &pause_resume_item,
            &stop_item,
            &click_through_item,
            &quit_item,
        ],
    )?;

    let mut tray_builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Focus Friend Companion")
        .on_menu_event(|app, event| match event.id().as_ref() {
            "show" => show_main_window(app),
            "show-overlay" => {
                let _ = open_overlay_window(app);
                let _ = app.emit("tray-action", "show-overlay");
            }
            "pause-resume" => {
                let _ = app.emit("tray-action", "pause-resume");
            }
            "stop" => {
                let _ = app.emit("tray-action", "stop");
            }
            "toggle-overlay-click-through" => {
                let enabled = !overlay_click_through_enabled(app);
                set_overlay_click_through_state(app, enabled);
                let action = if enabled {
                    "enable-overlay-click-through"
                } else {
                    "disable-overlay-click-through"
                };
                if !enabled {
                    if let Some(window) = app.get_webview_window(OVERLAY_LABEL) {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
                let _ = app.emit("tray-action", action);
            }
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        tray_builder = tray_builder.icon(icon.clone());
    }

    tray_builder.build(app)?;
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .manage(OverlayState::default())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .setup(|app| {
            create_tray(app.handle())?;
            let overlay_handle = app.handle().clone();
            app.listen("main-open-overlay-requested", move |_| {
                println!("[tauri] overlay requested from main app event");
                if let Err(error) = open_overlay_window(&overlay_handle) {
                    println!("[tauri] overlay event open failed: {error}");
                }
            });

            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();

                let close_window = window.clone();
                window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = close_window.hide();
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            bring_window_to_front,
            set_always_on_top,
            open_overlay,
            toggle_overlay,
            hide_overlay,
            set_overlay_click_through,
            move_overlay_by
        ])
        .run(tauri::generate_context!())
        .expect("error while running Focus Friend Companion");
}
