# Windows Manual Testing Checklist — ScreenForge

- [ ] Launch ScreenForge on Windows 10 and Windows 11 with single monitor and verify Dashboard reflects actual resolution and DPI scaling.
- [ ] Enable Aura Orb overlay and confirm it floats as a transparent, frameless oval window outside the main ScreenForge window.
- [ ] Toggle Click-Through mode ON and confirm mouse clicks reach desktop icons/apps underneath the orb.
- [ ] Toggle Click-Through mode OFF, drag the orb to a new monitor/position, restart ScreenForge, and verify saved position restores.
- [ ] Test all 15 Aura Orb animations and Low-Performance Mode; monitor Task Manager GPU/CPU usage.
- [ ] Press global emergency hide (`Ctrl+Shift+H`) from a full-screen game or browser window and confirm overlays hide immediately.
- [ ] Press `Ctrl+Shift+O` to toggle Aura Orb visibility globally.
- [ ] Enable Safe Mode in Settings and verify all overlays close immediately without losing saved settings.
- [ ] Connect and disconnect a secondary monitor; confirm ScreenForge reassigns lost overlays back to the primary display.
- [ ] Test Weather widget with a valid city (Open-Meteo) and offline error state.
- [ ] Export a custom JSON theme, tamper with it by adding `"script": "alert(1)"`, re-import, and confirm the property is ignored with a safety warning.
- [ ] Verify Windows startup toggle updates Task Manager → Startup entry only when explicitly enabled.
- [ ] Verify NSIS installer install, upgrade, and clean uninstall leave zero stray shortcuts or background processes.
