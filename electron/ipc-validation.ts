/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function clamp(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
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
  return {
    enabled: Boolean(payload.enabled),
    visible: Boolean(payload.visible),
    width: Math.round(clamp(payload.width, 80, 640, 220)),
    height: Math.round(clamp(payload.height, 60, 480, 112)),
    x: clamp(payload.x, 0, 96, 72),
    y: clamp(payload.y, 0, 92, 22),
    opacity: clamp(payload.opacity, 0.1, 1, 0.92),
    alwaysOnTop: Boolean(payload.alwaysOnTop),
    clickThrough: Boolean(payload.clickThrough),
    avoidFullscreen: Boolean(payload.avoidFullscreen),
    lowPerformanceMode: Boolean(payload.lowPerformanceMode),
    monitorId: typeof payload.monitorId === 'string' ? payload.monitorId.slice(0, 64) : 'monitor-primary',
  };
}
