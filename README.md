# Focus Friend Companion

A lightweight Windows desktop companion timer for people who already use the Focus Friend mobile app but need a louder, harder-to-miss desktop alert when a focus session ends.

The app does not connect to Focus Friend. Start this timer manually alongside the mobile timer.

## Features

- Focus timer presets for 25, 30, 45, and 60 minutes.
- Custom focus and break durations.
- Start, pause, resume, and reset controls.
- Timestamp-based countdowns that stay accurate when the window is minimized, hidden, or delayed by sleep.
- Repeating audible focus alarm until acknowledged.
- Native Windows notification when focus ends.
- Break timer presets for 5, 10, and 15 minutes.
- Movement break checklist.
- Different break-complete alert.
- Compact mini timer mode with optional always-on-top behavior.
- Separate native always-on-top overlay window that stays synchronized with the main timer.
- Overlay click-through can be disabled from the tray menu.
- System tray menu with Show app, Pause or resume timer, Stop timer, and Quit.
- Settings persisted locally with the Tauri Store plugin.

## Requirements

- Node.js and npm.
- Rust toolchain for Tauri desktop builds: install from [rustup.rs](https://rustup.rs/).
- Microsoft Visual Studio Build Tools with the Desktop development with C++ workload for Windows Tauri builds.

PowerShell on this machine blocks `npm.ps1`, so the commands below use `npm.cmd`.

## Install

```powershell
npm.cmd install
```

## Run In Development

Frontend-only browser preview:

```powershell
npm.cmd run dev
```

Tauri desktop app:

```powershell
npm.cmd run tauri dev
```

## Build

Frontend build:

```powershell
npm.cmd run build
```

Windows desktop build:

```powershell
npm.cmd run tauri build
```

The Tauri bundle output is created under `src-tauri/target/release/bundle`.

## Tauri Plugins And Permissions

This app uses Tauri v2 with:

- `tauri-plugin-notification` for native Windows notifications.
- `tauri-plugin-store` for local settings persistence.
- Tauri tray APIs for the system tray menu.
- Small Rust commands for bringing the window to the foreground and toggling always-on-top.

Permissions are declared in `src-tauri/capabilities/default.json`.

## Notes

Closing the main window hides it to the tray instead of quitting, so an active timer is not accidentally destroyed. Use the tray menu's Quit command to exit the app.
