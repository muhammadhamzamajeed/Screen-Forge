<div align="center">

# ScreenForge

**A modern Windows desktop customization suite featuring the floating Aura Orb, customizable clocks, interactive widgets, live wallpapers, and 15 curated themes.**

![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011%20(x64)-0284C7?style=flat-square&logo=windows&logoColor=white)
![Release](https://img.shields.io/badge/Release-v1.0.0-10B981?style=flat-square)
![Built With](https://img.shields.io/badge/Built%20with-Electron%20%7C%20React%20%7C%20TypeScript-334155?style=flat-square)
![Telemetry](https://img.shields.io/badge/Telemetry-None%20(Local%20Only)-0F172A?style=flat-square)

[Download for Windows](#-download-for-windows) · [Features](#-features) · [Shortcuts](#%EF%B8%8F-keyboard-shortcuts) · [System Requirements](#-system-requirements) · [Security](#-privacy--security) · [For Developers](#-for-developers)

</div>

---

## Download for Windows

**No coding, no Node.js, and no `npm` required.** Download the latest packaged build from the **Releases** tab on the right side of this repository, double-click, and start customizing your desktop.

| Download | Description | Recommended For |
| :--- | :--- | :--- |
| **`ScreenForge-Setup-1.0.0-win-x64.exe`** | Standard Windows installer (Start Menu & Desktop shortcuts, clean uninstall) | Most users |
| **`ScreenForge-Portable-1.0.0-win-x64.exe`** | Single standalone executable — runs immediately with zero installation | Trying it out or USB use |
| **`SHA256SUMS.txt`** | SHA-256 verification hashes for downloaded binaries | Integrity verification |

### Quick Install (3 Steps)
1. Open this repository's **Releases** page and select **`ScreenForge v1.0.0`**.
2. Download **`ScreenForge-Setup-1.0.0-win-x64.exe`** (or the Portable version).
3. Double-click the file to launch. *(If Windows SmartScreen appears on an unsigned community build, click **More info → Run anyway**.)*

> **Note for Repository Owner:** GitHub Actions automatically builds both `.exe` installers and attaches them to Releases whenever you push a version tag (like `v1.0.0`) or click **Actions → ScreenForge Windows x64 Build & Release → Run workflow**.

---

## Features

### Signature Overlay & Ambience
| Feature | What You Can Do |
| :--- | :--- |
| **Aura Orb Studio** | Floating animated oval overlay with **15 GPU-accelerated animations** (Aurora Wave, Neon Pulse, Liquid Morph, Plasma Flow, Galaxy Orbit, Rainbow Spectrum, Breathing Glow, Electric Ring, Holographic Loop, Energy Field, Particle Orbit, Smooth Gradient Flow, Firefly, Ripple, Reactive Spectrum). Combine effects, customize gradients, enable particles/rings/trails, use optional Web Audio reactivity, drag anywhere, toggle click-through mode, or save presets. |
| **Clock Studio** | **11 clock styles** (Digital, Analog, Flip, Minimal, Neon, Glass, Holographic, Cyberpunk, Futuristic Circular, Large Typography, Floating Oval) with multiple simultaneous world clocks, 12/24h formats, fonts, gradient text, and glow controls. |
| **Widget Center** | **10 interactive widgets** — Weather (Open-Meteo), System Monitor, Calendar, Notes, Productivity To-Do, Timer (Countdown/Stopwatch/Pomodoro), Music Player, Network, Battery, and World Clock. Drag, resize, restyle, and save custom widget layouts. |

### Visuals, Themes & Workspace
| Feature | What You Can Do |
| :--- | :--- |
| **Wallpaper Studio & Live Wallpapers** | Supports **JPG, JPEG, PNG, WEBP, BMP, GIF, MP4, and WebM**. Includes 6 built-in studio backdrops, 6 lightweight procedural live wallpapers, playlists, slideshows, crop/zoom, color grading, and automatic battery/full-screen pause options. |
| **Skin Gallery & Theme Editor** | **15 built-in themes** (Aurora, Cyberpunk, Neon Purple, Neon Blue, AMOLED Black, Glassmorphism, Holographic, Minimal White, Minimal Dark, Nature, Ocean, Sunset, Retro, Gaming, Space) plus a safe JSON theme editor with import, export, duplicate, rename, and delete. |
| **Animation Studio** | Global speed, transition duration, easing curves, glow/particle density, 6 motion presets, reduced-motion support, and a global disable switch. |
| **Desktop Dock & Quick Panel** | Optional floating dock and compact quick panel for fast access to Night Mode, Focus Mode, brightness, wallpaper switching, Orb controls, and Profiles—without replacing the Windows taskbar. |
| **Display & Utility Tools** | Multi-Monitor layout management with disconnect fallback, Display Enhancer, Color Studio, Focus Mode timer, Screen Tools (pixel color sampler & uniformity test), Profiles, and opt-in local Automation schedules. |

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| **`Ctrl + Shift + H`** | Emergency Hide / Restore all overlays immediately |
| **`Ctrl + Shift + O`** | Show / Hide the floating Aura Orb |
| **`Ctrl + Shift + Space`** | Toggle the floating Quick Panel |
| **`Arrow Keys`** *(with Orb focused)* | Nudge Aura Orb position precisely (`Shift + Arrow` for larger steps) |

---

## System Requirements

- **Operating System:** Windows 10 (64-bit) or Windows 11 (64-bit)
- **Memory:** 4 GB RAM minimum (8 GB recommended with live video wallpapers)
- **Storage:** ~250 MB free disk space
- **Display:** Any resolution; supports high-DPI scaling and multi-monitor setups

---

## Privacy & Security

- **Local First & Zero Telemetry:** ScreenForge runs locally with no tracking, no analytics, and no account required. Weather lookups are performed via **Open-Meteo** only when you explicitly enter a city.
- **Hardened Desktop Architecture:** The Electron app runs with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and strict IPC payload validation.
- **Safe JSON Themes:** Imported theme files are validated against `schemaVersion: 1` (`docs/THEME_FORMAT.md`) and stripped of disallowed properties—arbitrary scripts are never executed.
- **Safe Mode & Recovery:** Settings persist atomically with automatic backup recovery. Turn on **Safe Mode** in Settings anytime to disable all overlays without losing your setup.

### Honest Technical Limitations
- Desktop overlays use standard **transparent, frameless Electron windows**—ScreenForge does not modify or pretend to be the native Windows `WorkerW` desktop wallpaper surface.
- Global Windows GSMTC media session metadata and hardware DDC/CI monitor backlight control require optional native Windows bindings beyond baseline Electron APIs.
- No fake online community theme marketplace is simulated; themes are shared locally as clean JSON files.

---

## Documentation

- [`RELEASE_NOTES_v1.0.0.md`](RELEASE_NOTES_v1.0.0.md) — Release highlights and downloads
- [`docs/THEME_FORMAT.md`](docs/THEME_FORMAT.md) — Declarative JSON theme schema specification
- [`docs/TESTING_CHECKLIST.md`](docs/TESTING_CHECKLIST.md) — Windows 10/11 manual verification checklist
- [`CHANGELOG.md`](CHANGELOG.md) — Version history
- [`ROADMAP.md`](ROADMAP.md) — Planned enhancements

---

<details>
<summary><strong>For Developers (Build from Source)</strong></summary>

End users do **not** need these commands—use the pre-built `.exe` files from **Releases**. If you want to contribute or build locally:

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start web development preview (port 3000)
npm run dev

# Run type-check, tests, and production web build
npm run lint
npm test
npm run build

# Package Windows x64 NSIS & Portable installers locally
npm install --no-save --legacy-peer-deps electron electron-builder
npm run dist:win
```

Packaged installers are emitted inside `release/`:
- `release/ScreenForge-Setup-1.0.0-win-x64.exe`
- `release/ScreenForge-Portable-1.0.0-win-x64.exe`

### Project Structure
```text
electron/             Hardened Electron main process, preload bridge, overlay manager & IPC guards
src/components/       AuraOrbCanvas, ClockRenderer, WidgetRenderer, LiveWallpaperCanvas, DesktopStage
src/data/             15 themes, 15 orb animations, 11 clock styles, 6 live wallpapers & defaults
src/services/         Store, persistence, schema validation, desktop bridge, audio FFT, weather, scheduler
src/views/            All 20 modular ScreenForge studios and utility views
tests/                Automated unit tests (node:test via tsx)
.github/workflows/    Automated Windows x64 CI, installer packaging & GitHub Releases publishing
```

</details>

---

<div align="center">

Made for clean, expressive, reliable Windows desktops.

</div>
