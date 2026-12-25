# ScreenForge v1.0.0 — Initial Windows Desktop Release

First packaged release of **ScreenForge** — a desktop customization suite featuring the floating **Aura Orb**, **Clock Studio**, **10 Interactive Widgets**, **Live Wallpapers**, and **15 Built-in Themes**.

**No Node.js or npm required** — simply download the `.exe` below and run it on Windows 10 or Windows 11 (x64).

## Direct Downloads (Windows 10 / 11 x64)
| File | Type | Best For |
| :--- | :--- | :--- |
| **`ScreenForge-Setup-1.0.0-win-x64.exe`** | Windows Installer (NSIS) | Full install with Start Menu & Desktop shortcuts |
| **`ScreenForge-Portable-1.0.0-win-x64.exe`** | Portable Executable | Instant launch with zero installation |
| **`SHA256SUMS.txt`** | Checksums | Verify download integrity |

> **First Launch Note:** Unsigned community builds may display a Windows SmartScreen prompt. Click **More info → Run anyway** to proceed.

## What's Inside
- **Aura Orb Studio**: Floating animated oval overlay with 15 GPU-accelerated animations, combinable secondary layers, multi-gradient palettes, optional Web Audio reactivity, click-through mode, low-performance mode, keyboard nudging, and saved presets.
- **Desktop Clock Studio**: 11 styles with multiple simultaneous world clocks, time-zone support, gradient text, glow, opacity, and a dedicated skin editor.
- **Widget Center**: 10 interactive widgets (Weather via Open-Meteo, System Monitor, Calendar, Notes, Productivity, Timer, Music, Network, Battery, and World Clock) with drag/resize placement and saved layouts.
- **Wallpaper Studio & Live Wallpapers**: Support for JPG, JPEG, PNG, WEBP, BMP, GIF, MP4, and WebM imports, 6 built-in studio backdrops, 6 procedural live wallpapers, playlists, slideshows, crop/zoom, and battery/fullscreen pause controls.
- **Skin Gallery & Theme Editor**: 15 built-in themes plus a documented, script-free JSON theme format (`schemaVersion: 1`) with strict import/export validation.
- **Workspace & Safety**: Animation Studio, Desktop Dock & Quick Panel, Multi-Monitor management, Display Enhancer, Color Studio, Focus Mode, Screen Tools, Profiles, opt-in Automation, Safe Mode, and global emergency hide (`Ctrl+Shift+H`).

## Security & Architecture
- Hardened Electron window setup (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`) with validated IPC messages.
- Overlays render as standard transparent, frameless Electron windows rather than modifying the native Windows `WorkerW` desktop wallpaper surface.
- Zero hidden telemetry. Weather requests occur only when you enter a city (powered by Open-Meteo).
