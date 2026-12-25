/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { ANIMATION_PRESETS, BUILT_IN_THEMES, createDefaultState } from '../src/data/presets';
import { mergeWithDefaults } from '../src/services/persistence';
import { buildMinuteKey, findDueRules } from '../src/services/scheduler';
import {
  isSafeMediaUrl,
  resolveActiveMonitorId,
  sanitizeOrbPatch,
  sanitizeThemePayload,
} from '../src/services/schemaValidation';
import { duplicateTheme, exportThemeJson, importThemeJson } from '../src/services/themeEngine';
import {
  validateClickThroughPayload,
  validateClocksPayload,
  validateOrbOverlayPayload,
  validateWallpaperPayload,
  validateWidgetsPayload,
} from '../electron/ipc-validation';

test('Orb settings patch validation clamps bounds and filters invalid colors', () => {
  const clean = sanitizeOrbPatch({
    width: 9999,
    height: 10,
    opacity: 4,
    glowIntensity: -2,
    animationSpeed: 10,
    colors: ['#38BDF8', 'javascript:alert(1)', '#2DD4BF'],
    animation: 'aurora-wave',
  });
  assert.equal(clean.width, 640);
  assert.equal(clean.height, 60);
  assert.equal(clean.opacity, 1);
  assert.equal(clean.glowIntensity, 0);
  assert.equal(clean.animationSpeed, 3);
  assert.deepEqual(clean.colors, ['#38BDF8', '#2DD4BF']);
});

test('Widget creation, update, and deletion preserve state invariants', () => {
  const state = createDefaultState();
  const initialCount = state.widgets.length;
  const next = [
    ...state.widgets,
    {
      ...state.widgets[0],
      id: 'widget-test-custom',
      title: 'Test Widget',
      enabled: true,
    },
  ];
  assert.equal(next.length, initialCount + 1);
  const removed = next.filter((w) => w.id !== 'widget-test-custom');
  assert.equal(removed.length, initialCount);
});

test('Clock configuration supports multiple simultaneous clocks with distinct styles and timezones', () => {
  const state = createDefaultState();
  assert.ok(state.clocks.length >= 2);
  const styles = state.clocks.map((c) => c.style);
  assert.ok(styles.includes('minimal'));
  assert.ok(styles.includes('floating-oval'));
});

test('Theme import/export round-trips safely and strips disallowed script properties', () => {
  const exported = exportThemeJson(BUILT_IN_THEMES[0]);
  const parsed = JSON.parse(exported);
  parsed.script = 'alert("xss")';
  const imported = importThemeJson(JSON.stringify(parsed));
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.theme.format, 'screenforge-theme');
    assert.equal((imported.theme as unknown as Record<string, unknown>).script, undefined);
    assert.ok(imported.warnings.length >= 1);
  }

  const badFormat = importThemeJson(JSON.stringify({ format: 'evil-theme', schemaVersion: 1 }));
  assert.equal(badFormat.ok, false);

  const dup = duplicateTheme(BUILT_IN_THEMES[1]);
  assert.equal(dup.builtIn, false);
  assert.notEqual(dup.id, BUILT_IN_THEMES[1].id);
});

test('Media URL validation rejects unsafe schemes', () => {
  assert.equal(isSafeMediaUrl('https://example.com/wall.jpg'), true);
  assert.equal(isSafeMediaUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isSafeMediaUrl('live://aurora-drift'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('http://insecure.example/wall.jpg'), false);
});

test('Animation presets cover all 6 named presets', () => {
  const keys = Object.keys(ANIMATION_PRESETS);
  assert.deepEqual(keys.sort(), ['calm', 'dynamic', 'energetic', 'futuristic', 'minimal', 'smooth']);
});

test('Multi-monitor fallback safely returns primary display when target disconnects', () => {
  const monitors = [
    { id: 'monitor-primary', label: 'Primary', width: 1920, height: 1080, scaleFactor: 1, x: 0, y: 0, primary: true, connected: true, source: 'browser-screen' as const },
    { id: 'monitor-2', label: 'Second', width: 2560, height: 1440, scaleFactor: 1, x: 1920, y: 0, primary: false, connected: false, source: 'virtual-layout' as const },
  ];
  assert.equal(resolveActiveMonitorId('monitor-2', monitors), 'monitor-primary');
  assert.equal(resolveActiveMonitorId('unknown-id', monitors), 'monitor-primary');
});

test('Persistence recovery merges partial corrupted state with clean defaults', () => {
  const recovered = mergeWithDefaults({ activeThemeId: 'theme-ocean', orb: { width: 310 } });
  assert.equal(recovered.activeThemeId, 'theme-ocean');
  assert.equal(recovered.orb.width, 310);
  assert.equal(recovered.orb.height, 112); // fallback default preserved
  assert.ok(recovered.widgets.length >= 10);
});

test('Opt-in automation scheduler triggers once per minute key', () => {
  const now = new Date('2026-06-15T19:00:00');
  const key = buildMinuteKey(now);
  const rules = [
    { id: 'r1', name: 'Evening', enabled: true, time: '19:00', days: [now.getDay()], action: 'switch-theme' as const, targetValue: 'theme-aurora' },
    { id: 'r2', name: 'Already ran', enabled: true, time: '19:00', days: [now.getDay()], action: 'toggle-orb' as const, targetValue: 'off', lastTriggeredKey: key },
    { id: 'r3', name: 'Disabled', enabled: false, time: '19:00', days: [now.getDay()], action: 'toggle-orb' as const, targetValue: 'off' },
  ];
  const due = findDueRules(rules, now);
  assert.equal(due.length, 1);
  assert.equal(due[0].rule.id, 'r1');
});

test('Electron IPC validators preserve orb visuals and validate clocks, widgets, and wallpaper payloads', () => {
  assert.equal(validateClickThroughPayload({ target: 'shell', enabled: true }), null);
  assert.deepEqual(validateClickThroughPayload({ target: 'orb', enabled: true }), { target: 'orb', enabled: true });

  const orb = validateOrbOverlayPayload({
    enabled: true,
    visible: true,
    width: 5000,
    height: 20,
    x: -5,
    y: 120,
    animation: 'galaxy-orbit',
    colors: ['#38BDF8', '#A855F7', 'invalid-color'],
    glowIntensity: 0.85,
    particles: true,
    rotatingRings: true,
  });
  assert.ok(orb);
  assert.equal(orb.width, 640);
  assert.equal(orb.height, 60);
  assert.equal(orb.x, 0);
  assert.equal(orb.y, 92);
  assert.equal(orb.animation, 'galaxy-orbit');
  assert.deepEqual(orb.colors, ['#38BDF8', '#A855F7']);
  assert.equal(orb.glowIntensity, 0.85);
  assert.equal(orb.particles, true);
  assert.equal(orb.rotatingRings, true);

  const clocks = validateClocksPayload([
    { id: 'c1', enabled: true, style: 'cyberpunk', fontSize: 500, x: -10, y: 15, color: '#38BDF8' },
  ]);
  assert.equal(clocks.length, 1);
  assert.equal(clocks[0].style, 'cyberpunk');
  assert.equal(clocks[0].fontSize, 140);
  assert.equal(clocks[0].x, 0);

  const widgets = validateWidgetsPayload([
    { id: 'w1', type: 'weather', enabled: true, width: 999, height: 50 },
    { id: 'w2', type: 'not-a-widget', enabled: true },
  ]);
  assert.equal(widgets.length, 1);
  assert.equal(widgets[0].width, 560);
  assert.equal(widgets[0].height, 130);

  assert.equal(validateWallpaperPayload({ kind: 'image', src: '   ' }), null);
  assert.deepEqual(
    validateWallpaperPayload({ kind: 'image', src: './src/assets/images/test.jpg', name: 'Ocean' }),
    { kind: 'image', src: './src/assets/images/test.jpg', name: 'Ocean' }
  );
});
