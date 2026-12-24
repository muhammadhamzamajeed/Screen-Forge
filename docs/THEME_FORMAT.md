# ScreenForge Theme JSON Format (`schemaVersion: 1`)

ScreenForge themes are pure declarative JSON documents. Imported files are strictly sanitized by `src/services/schemaValidation.ts`; executable properties (`script`, `code`, `eval`, `js`, `html`) are always stripped and ignored.

```json
{
  "format": "screenforge-theme",
  "schemaVersion": 1,
  "id": "theme-aurora",
  "name": "Aurora",
  "author": "ScreenForge Studio",
  "category": "Signature",
  "description": "Obsidian slate paired with luminous teal, sky, and indigo northern lights.",
  "builtIn": false,
  "mode": "dark",
  "colors": {
    "canvas": "#0B0E14",
    "surface": "#121620",
    "elevated": "#181E2B",
    "border": "rgba(241,245,249,0.08)",
    "text": "#F1F5F9",
    "muted": "#94A3B8",
    "accent": "#38BDF8"
  },
  "fontDisplay": "Outfit",
  "borderRadius": 12,
  "wallpaperId": "wp-ocean",
  "orb": {
    "animation": "aurora-wave",
    "colors": ["#38BDF8", "#2DD4BF", "#818CF8"],
    "glowIntensity": 0.72,
    "borderThickness": 2
  },
  "clock": {
    "style": "minimal",
    "color": "#F1F5F9",
    "gradientEnd": "#7DD3FC",
    "glowIntensity": 0.35
  },
  "animationPreset": "smooth",
  "createdAt": "2026-01-01T00:00:00Z"
}
```
