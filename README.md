# ScreenForge

Windows desktop customization, floating Aura Orb overlay, clock studio, widget ecosystem, live wallpaper engine, theme editor, and display enhancement suite built with React, TypeScript, Vite, Tailwind CSS, and Electron.

> **Honesty & Architecture Note**: Desktop overlays in the Electron build use standard transparent, frameless, always-on-top `BrowserWindow` instances. They do **not** hijack or claim to be the native Windows `WorkerW` desktop wallpaper surface. Features that require OS-level permissions (CPU/GPU/disk usage, global hotkeys outside the window, startup registration, true desktop click-through overlays) are available in the Windows Electron build and clearly labeled in the browser preview.

## Key Features
- **Aura Orb Studio** — Floating animated oval with 15 effects (Aurora Wave, Neon Pulse, Liquid Morph, Plasma Flow, Galaxy Orbit, Rainbow Spectrum, Breathing Glow, Electric Ring, Holographic Loop, Energy Field, Particle Orbit, Smooth Gradient Flow, Firefly, Ripple, Reactive Spectrum), combinable secondary layers, custom multi-gradient colors, Web Audio FFT reactivity, low-performance mode, click-through mode, keyboard nudging, and presets.
- **Desktop Clock Studio** — 11 styles (Digital, Analog, Flip, Minimal, Neon, Glass, Holographic, Cyberpunk, Futuristic Circular, Large Typography, Floating Oval) with multiple simultaneous world clocks and a skin editor.
- **Widget Center** — 10 interactive widgets (Weather via Open-Meteo, System Monitor, Calendar, Notes, Productivity, Timer, Music, Network, Battery, World Clock) with drag/resize, styling, and saved layouts.
- **Wallpaper Studio & Live Wallpapers** — Static images (JPG, JPEG, PNG, WEBP, BMP), GIF, MP4/WebM local video imports, 6 procedural live wallpapers, playlists, slideshow, crop/zoom, and grading.
- **Skin Gallery & Theme Editor** — 15 built-in themes + documented JSON theme format (`schemaVersion: 1`) with strict script-free validation, import/export, and customization.
- **Animation Studio, Desktop Dock, Quick Panel, Multi-Monitor, Display Enhancer, Color Studio, Focus Mode, Screen Tools, Profiles, Opt-in Automation, Safe Mode, and Emergency Hide (`Ctrl+Shift+H`)**.

## Project Structure
- `src/types/screenforge.ts` — Complete domain models
- `src/data/presets.ts` — 15 themes, 15 orb animations, 11 clock styles, 6 live wallpapers, defaults
- `src/services/` — Persistence, schema validation, desktop IPC bridge, audio FFT, Open-Meteo weather, theme engine, opt-in scheduler, store
- `src/components/` — `AuraOrbCanvas`, `ClockRenderer`, `WidgetRenderer`, `LiveWallpaperCanvas`, `DesktopStageOverlay`, `ui`
- `src/views/` — All 20 navigation sections
- `electron/` — Hardened Electron main process, `contextBridge` preload, IPC validation, overlay manager, Windows integration, atomic JSON persistence
- `tests/screenforge.test.ts` — Automated core unit tests
- `.github/workflows/windows-build.yml` — Windows x64 CI/CD & release workflow
- `electron-builder.yml` — NSIS + Portable Windows x64 installer configuration

## Development & Testing
```bash
npm install
npm run dev
npm run lint
npx tsx --test tests/screenforge.test.ts
npm run build
```

## Windows Packaging
Install Electron desktop packaging dependencies in a local Windows/CI environment:
```bash
npm install -D electron electron-builder
npx electron-builder --win --x64
```
Output installers are generated inside `release/`.

## Screenshots
- Dashboard & Live Desktop Stage (preview inside running app on port 3000)
- Aura Orb Studio (15 animations & layered controls)
- Clock Studio (11 styles & world clocks)
- Widget Center (10 draggable/resizable modules)
- Skin Gallery & Theme Editor (15 themes + JSON schema)

## Known Limitations
- Web preview cannot render transparent windows outside the browser viewport, register OS-global shortcuts, or read raw CPU/GPU/disk usage.
- Global Windows GSMTC media session control and DDC/CI monitor hardware brightness require optional native Windows helper bindings beyond baseline Electron APIs.
- An online community theme marketplace requires a hosted backend and is intentionally not simulated.
