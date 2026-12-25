/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const VALID_ORB_ANIMATIONS = new Set([
  'aurora-wave', 'neon-pulse', 'liquid-morph', 'plasma-flow', 'galaxy-orbit',
  'rainbow-spectrum', 'breathing-glow', 'electric-ring', 'holographic-loop',
  'energy-field', 'particle-orbit', 'smooth-gradient-flow', 'firefly',
  'ripple', 'reactive-spectrum',
]);

const VALID_CLOCK_STYLES = new Set([
  'digital', 'analog', 'flip', 'minimal', 'neon', 'glass', 'holographic',
  'cyberpunk', 'futuristic-circular', 'large-typography', 'floating-oval',
]);

const VALID_WIDGET_TYPES = new Set([
  'weather', 'system-monitor', 'calendar', 'notes', 'productivity',
  'timer', 'music', 'network', 'battery', 'world-clock',
]);

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function clamp(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function isValidColor(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ||
    /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(trimmed)
  );
}

export function validateClickThroughPayload(payload: unknown): {
  target: 'orb' | 'clocks' | 'widgets';
  enabled: boolean;
} | null {
  if (!isPlainObject(payload)) return null;
  const { target, enabled } = payload;
  if (target !== 'orb' && target !== 'clocks' && target !== 'widgets') return null;
  if (typeof enabled !== 'boolean') return null;
  return { target, enabled };
}

export function validateOrbOverlayPayload(payload: unknown): Record<string, unknown> | null {
  if (!isPlainObject(payload)) return null;
  const colors = Array.isArray(payload.colors)
    ? payload.colors.filter(isValidColor).slice(0, 5)
    : [];
  const animation =
    typeof payload.animation === 'string' && VALID_ORB_ANIMATIONS.has(payload.animation)
      ? payload.animation
      : 'aurora-wave';
  const secondaryAnimation =
    payload.secondaryAnimation === 'none' ||
    (typeof payload.secondaryAnimation === 'string' && VALID_ORB_ANIMATIONS.has(payload.secondaryAnimation))
      ? payload.secondaryAnimation
      : 'none';
  const audioSource =
    payload.audioSource === 'pulse-synth' || payload.audioSource === 'microphone'
      ? payload.audioSource
      : 'none';

  return {
    enabled: Boolean(payload.enabled),
    visible: Boolean(payload.visible),
    width: Math.round(clamp(payload.width, 80, 640, 220)),
    height: Math.round(clamp(payload.height, 60, 480, 112)),
    x: clamp(payload.x, 0, 96, 72),
    y: clamp(payload.y, 0, 92, 22),
    opacity: clamp(payload.opacity, 0.1, 1, 0.92),
    glowIntensity: clamp(payload.glowIntensity, 0, 1, 0.72),
    animationSpeed: clamp(payload.animationSpeed, 0.1, 3, 1),
    borderThickness: Math.round(clamp(payload.borderThickness, 0, 10, 2)),
    colors: colors.length >= 2 ? colors : ['#38BDF8', '#2DD4BF', '#818CF8'],
    animation,
    secondaryAnimation,
    gradientTransition: Boolean(payload.gradientTransition),
    morphing: Boolean(payload.morphing),
    particles: Boolean(payload.particles),
    rotatingRings: Boolean(payload.rotatingRings),
    glowTrails: Boolean(payload.glowTrails),
    audioReactive: Boolean(payload.audioReactive),
    audioSource,
    alwaysOnTop: Boolean(payload.alwaysOnTop),
    clickThrough: Boolean(payload.clickThrough),
    startWithWindows: Boolean(payload.startWithWindows),
    avoidFullscreen: Boolean(payload.avoidFullscreen),
    lowPerformanceMode: Boolean(payload.lowPerformanceMode),
    shortcut: typeof payload.shortcut === 'string' ? payload.shortcut.slice(0, 40) : 'Ctrl+Shift+O',
    showCenterLabel: Boolean(payload.showCenterLabel),
    centerLabel: typeof payload.centerLabel === 'string' ? payload.centerLabel.slice(0, 24) : 'Aura',
    monitorId: typeof payload.monitorId === 'string' ? payload.monitorId.slice(0, 64) : 'monitor-primary',
  };
}

export function validateClocksPayload(payload: unknown): Record<string, unknown>[] {
  if (!Array.isArray(payload)) return [];
  return payload
    .filter(isPlainObject)
    .slice(0, 12)
    .map((c, idx) => ({
      id: typeof c.id === 'string' ? c.id.slice(0, 64) : `clock-${idx}`,
      name: typeof c.name === 'string' ? c.name.slice(0, 60) : 'Clock',
      enabled: Boolean(c.enabled),
      style: typeof c.style === 'string' && VALID_CLOCK_STYLES.has(c.style) ? c.style : 'minimal',
      format24h: Boolean(c.format24h),
      showSeconds: Boolean(c.showSeconds),
      showDate: Boolean(c.showDate),
      showDayOfWeek: Boolean(c.showDayOfWeek),
      showMonthYear: Boolean(c.showMonthYear),
      fontFamily: typeof c.fontFamily === 'string' ? c.fontFamily.slice(0, 32) : 'Outfit',
      fontSize: Math.round(clamp(c.fontSize, 14, 140, 56)),
      fontWeight: [400, 500, 600, 700].includes(Number(c.fontWeight)) ? Number(c.fontWeight) : 500,
      color: isValidColor(c.color) ? c.color : '#F1F5F9',
      gradientEnabled: Boolean(c.gradientEnabled),
      gradientEnd: isValidColor(c.gradientEnd) ? c.gradientEnd : '#7DD3FC',
      glowIntensity: clamp(c.glowIntensity, 0, 1, 0.3),
      opacity: clamp(c.opacity, 0.1, 1, 0.96),
      x: clamp(c.x, 0, 92, 6),
      y: clamp(c.y, 0, 90, 10),
      scale: clamp(c.scale, 0.4, 2, 1),
      timezone: typeof c.timezone === 'string' ? c.timezone.slice(0, 64) : 'UTC',
      monitorId: typeof c.monitorId === 'string' ? c.monitorId.slice(0, 64) : 'monitor-primary',
    }));
}

export function validateWidgetsPayload(payload: unknown): Record<string, unknown>[] {
  if (!Array.isArray(payload)) return [];
  return payload
    .filter(isPlainObject)
    .filter((w) => typeof w.type === 'string' && VALID_WIDGET_TYPES.has(w.type))
    .slice(0, 16)
    .map((w, idx) => ({
      id: typeof w.id === 'string' ? w.id.slice(0, 64) : `widget-${idx}`,
      type: w.type,
      title: typeof w.title === 'string' ? w.title.slice(0, 60) : 'Widget',
      enabled: Boolean(w.enabled),
      pinned: Boolean(w.pinned),
      x: clamp(w.x, 0, 90, 6),
      y: clamp(w.y, 0, 86, 44),
      width: Math.round(clamp(w.width, 180, 560, 270)),
      height: Math.round(clamp(w.height, 130, 520, 210)),
      opacity: clamp(w.opacity, 0.2, 1, 0.9),
      backgroundColor: isValidColor(w.backgroundColor) ? w.backgroundColor : '#121620',
      borderColor: isValidColor(w.borderColor) ? w.borderColor : 'rgba(241,245,249,0.12)',
      textColor: isValidColor(w.textColor) ? w.textColor : '#F1F5F9',
      fontFamily: typeof w.fontFamily === 'string' ? w.fontFamily.slice(0, 32) : 'DM Sans',
      borderRadius: Math.round(clamp(w.borderRadius, 0, 32, 14)),
      blur: Math.round(clamp(w.blur, 0, 36, 16)),
      monitorId: typeof w.monitorId === 'string' ? w.monitorId.slice(0, 64) : 'monitor-primary',
      settings: isPlainObject(w.settings) ? w.settings : {},
    }));
}

export function validateWallpaperPayload(payload: unknown): {
  kind: string;
  src: string;
  name: string;
} | null {
  if (!isPlainObject(payload)) return null;
  if (typeof payload.src !== 'string' || !payload.src.trim()) return null;
  if (typeof payload.kind !== 'string') return null;
  return {
    kind: payload.kind.slice(0, 16),
    src: payload.src.trim().slice(0, 4096),
    name: typeof payload.name === 'string' ? payload.name.slice(0, 80) : 'wallpaper',
  };
}
