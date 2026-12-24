/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AnimationPresetId,
  AuraOrbConfig,
  ClockStyleId,
  MonitorInfo,
  OrbAnimationId,
  ScreenForgeTheme,
} from '../types/screenforge';

const VALID_ORB_ANIMATIONS = new Set<OrbAnimationId>([
  'aurora-wave', 'neon-pulse', 'liquid-morph', 'plasma-flow', 'galaxy-orbit',
  'rainbow-spectrum', 'breathing-glow', 'electric-ring', 'holographic-loop',
  'energy-field', 'particle-orbit', 'smooth-gradient-flow', 'firefly',
  'ripple', 'reactive-spectrum',
]);

const VALID_CLOCK_STYLES = new Set<ClockStyleId>([
  'digital', 'analog', 'flip', 'minimal', 'neon', 'glass', 'holographic',
  'cyberpunk', 'futuristic-circular', 'large-typography', 'floating-oval',
]);

const VALID_ANIM_PRESETS = new Set<AnimationPresetId>([
  'calm', 'smooth', 'dynamic', 'energetic', 'futuristic', 'minimal',
]);

const VALID_FONTS = new Set(['Outfit', 'DM Sans', 'JetBrains Mono']);

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'script', 'code', 'eval', 'js', 'html']);

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeString(value: unknown, fallback: string, maxLen = 120): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function isValidColor(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ||
    /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(trimmed)
  );
}

export function sanitizeColor(value: unknown, fallback: string): string {
  return isValidColor(value) ? value.trim() : fallback;
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('./src/assets/')) return true;
  if (trimmed.startsWith('live://')) return true;
  if (trimmed.startsWith('blob:')) return true;
  if (trimmed.startsWith('data:image/') && !trimmed.toLowerCase().startsWith('data:image/svg+xml')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeThemePayload(raw: unknown): {
  ok: true;
  theme: ScreenForgeTheme;
  warnings: string[];
} | {
  ok: false;
  error: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Theme JSON must be an object.' };
  }

  const obj = raw as Record<string, unknown>;
  const warnings: string[] = [];

  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key.toLowerCase())) {
      warnings.push(`Ignored disallowed property "${key}" for safety.`);
    }
  }

  if (obj.format !== undefined && obj.format !== 'screenforge-theme') {
    return { ok: false, error: 'Unsupported format. Expected "screenforge-theme".' };
  }

  if (obj.schemaVersion !== undefined && obj.schemaVersion !== 1) {
    return { ok: false, error: `Unsupported schemaVersion "${String(obj.schemaVersion)}". Expected 1.` };
  }

  const rawColors = (obj.colors && typeof obj.colors === 'object' ? obj.colors : {}) as Record<string, unknown>;
  const rawOrb = (obj.orb && typeof obj.orb === 'object' ? obj.orb : {}) as Record<string, unknown>;
  const rawClock = (obj.clock && typeof obj.clock === 'object' ? obj.clock : {}) as Record<string, unknown>;

  const orbColorsRaw = Array.isArray(rawOrb.colors) ? rawOrb.colors : [];
  const orbColors = orbColorsRaw.filter(isValidColor).slice(0, 5);

  const orbAnimation = VALID_ORB_ANIMATIONS.has(rawOrb.animation as OrbAnimationId)
    ? (rawOrb.animation as OrbAnimationId)
    : 'aurora-wave';

  const clockStyle = VALID_CLOCK_STYLES.has(rawClock.style as ClockStyleId)
    ? (rawClock.style as ClockStyleId)
    : 'minimal';

  const animPreset = VALID_ANIM_PRESETS.has(obj.animationPreset as AnimationPresetId)
    ? (obj.animationPreset as AnimationPresetId)
    : 'smooth';

  const fontDisplay = VALID_FONTS.has(obj.fontDisplay as string)
    ? (obj.fontDisplay as ScreenForgeTheme['fontDisplay'])
    : 'Outfit';

  const idBase = sanitizeString(obj.id, `theme-custom-${Date.now()}`, 64)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-');

  const theme: ScreenForgeTheme = {
    format: 'screenforge-theme',
    schemaVersion: 1,
    id: idBase,
    name: sanitizeString(obj.name, 'Imported Theme', 60),
    author: sanitizeString(obj.author, 'Local User', 60),
    category: sanitizeString(obj.category, 'Custom', 32),
    description: sanitizeString(obj.description, 'Custom JSON theme imported into ScreenForge.', 200),
    builtIn: false,
    mode: obj.mode === 'light' ? 'light' : 'dark',
    colors: {
      canvas: sanitizeColor(rawColors.canvas, obj.mode === 'light' ? '#F8FAFC' : '#0B0E14'),
      surface: sanitizeColor(rawColors.surface, obj.mode === 'light' ? '#FFFFFF' : '#121620'),
      elevated: sanitizeColor(rawColors.elevated, obj.mode === 'light' ? '#F1F5F9' : '#181E2B'),
      border: sanitizeColor(rawColors.border, obj.mode === 'light' ? 'rgba(15,23,42,0.09)' : 'rgba(241,245,249,0.08)'),
      text: sanitizeColor(rawColors.text, obj.mode === 'light' ? '#0F172A' : '#F1F5F9'),
      muted: sanitizeColor(rawColors.muted, obj.mode === 'light' ? '#475569' : '#94A3B8'),
      accent: sanitizeColor(rawColors.accent, '#38BDF8'),
    },
    fontDisplay,
    borderRadius: Math.round(clampNumber(obj.borderRadius, 0, 28, 12)),
    wallpaperId: sanitizeString(obj.wallpaperId, 'wp-ocean', 64),
    orb: {
      animation: orbAnimation,
      colors: orbColors.length >= 2 ? orbColors : ['#38BDF8', '#2DD4BF', '#818CF8'],
      glowIntensity: clampNumber(rawOrb.glowIntensity, 0, 1, 0.7),
      borderThickness: Math.round(clampNumber(rawOrb.borderThickness, 0, 8, 2)),
    },
    clock: {
      style: clockStyle,
      color: sanitizeColor(rawClock.color, obj.mode === 'light' ? '#0F172A' : '#F1F5F9'),
      gradientEnd: sanitizeColor(rawClock.gradientEnd, '#7DD3FC'),
      glowIntensity: clampNumber(rawClock.glowIntensity, 0, 1, 0.35),
    },
    animationPreset: animPreset,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
  };

  return { ok: true, theme, warnings };
}

export function sanitizeOrbPatch(raw: unknown): Partial<AuraOrbConfig> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const patch: Partial<AuraOrbConfig> = {};

  if (typeof obj.enabled === 'boolean') patch.enabled = obj.enabled;
  if (typeof obj.visible === 'boolean') patch.visible = obj.visible;
  if (typeof obj.width === 'number') patch.width = Math.round(clampNumber(obj.width, 80, 640, 220));
  if (typeof obj.height === 'number') patch.height = Math.round(clampNumber(obj.height, 60, 480, 112));
  if (typeof obj.x === 'number') patch.x = clampNumber(obj.x, 0, 96, 72);
  if (typeof obj.y === 'number') patch.y = clampNumber(obj.y, 0, 92, 22);
  if (typeof obj.opacity === 'number') patch.opacity = clampNumber(obj.opacity, 0.1, 1, 0.92);
  if (typeof obj.glowIntensity === 'number') patch.glowIntensity = clampNumber(obj.glowIntensity, 0, 1, 0.72);
  if (typeof obj.animationSpeed === 'number') patch.animationSpeed = clampNumber(obj.animationSpeed, 0.1, 3, 1);
  if (typeof obj.borderThickness === 'number') patch.borderThickness = Math.round(clampNumber(obj.borderThickness, 0, 10, 2));
  if (Array.isArray(obj.colors)) {
    const clean = obj.colors.filter(isValidColor).slice(0, 5);
    if (clean.length >= 2) patch.colors = clean;
  }
  if (VALID_ORB_ANIMATIONS.has(obj.animation as OrbAnimationId)) {
    patch.animation = obj.animation as OrbAnimationId;
  }
  if (obj.secondaryAnimation === 'none' || VALID_ORB_ANIMATIONS.has(obj.secondaryAnimation as OrbAnimationId)) {
    patch.secondaryAnimation = obj.secondaryAnimation as AuraOrbConfig['secondaryAnimation'];
  }
  if (typeof obj.gradientTransition === 'boolean') patch.gradientTransition = obj.gradientTransition;
  if (typeof obj.morphing === 'boolean') patch.morphing = obj.morphing;
  if (typeof obj.particles === 'boolean') patch.particles = obj.particles;
  if (typeof obj.rotatingRings === 'boolean') patch.rotatingRings = obj.rotatingRings;
  if (typeof obj.glowTrails === 'boolean') patch.glowTrails = obj.glowTrails;
  if (typeof obj.audioReactive === 'boolean') patch.audioReactive = obj.audioReactive;
  if (obj.audioSource === 'none' || obj.audioSource === 'pulse-synth' || obj.audioSource === 'microphone') {
    patch.audioSource = obj.audioSource;
  }
  if (typeof obj.alwaysOnTop === 'boolean') patch.alwaysOnTop = obj.alwaysOnTop;
  if (typeof obj.clickThrough === 'boolean') patch.clickThrough = obj.clickThrough;
  if (typeof obj.startWithWindows === 'boolean') patch.startWithWindows = obj.startWithWindows;
  if (typeof obj.avoidFullscreen === 'boolean') patch.avoidFullscreen = obj.avoidFullscreen;
  if (typeof obj.lowPerformanceMode === 'boolean') patch.lowPerformanceMode = obj.lowPerformanceMode;
  if (typeof obj.monitorId === 'string') patch.monitorId = sanitizeString(obj.monitorId, 'monitor-primary', 64);
  if (typeof obj.shortcut === 'string') patch.shortcut = sanitizeString(obj.shortcut, 'Ctrl+Shift+O', 40);
  if (typeof obj.showCenterLabel === 'boolean') patch.showCenterLabel = obj.showCenterLabel;
  if (typeof obj.centerLabel === 'string') patch.centerLabel = obj.centerLabel.slice(0, 24);

  return patch;
}

export function resolveActiveMonitorId(requestedId: string, monitors: MonitorInfo[]): string {
  const connected = monitors.filter((m) => m.connected);
  if (connected.length === 0) return 'monitor-primary';
  const match = connected.find((m) => m.id === requestedId);
  if (match) return match.id;
  const primary = connected.find((m) => m.primary);
  return primary ? primary.id : connected[0].id;
}
