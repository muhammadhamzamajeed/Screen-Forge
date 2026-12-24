/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createDefaultState } from '../data/presets';
import type { ScreenForgeState } from '../types/screenforge';

const STORAGE_KEY = 'screenforge.state.v1';
const BACKUP_KEY = 'screenforge.state.v1.backup';

export function mergeWithDefaults(partial: unknown): ScreenForgeState {
  const defaults = createDefaultState();
  if (!partial || typeof partial !== 'object' || Array.isArray(partial)) {
    return defaults;
  }

  const saved = partial as Partial<ScreenForgeState>;
  return {
    ...defaults,
    ...saved,
    version: 1,
    orb: { ...defaults.orb, ...(saved.orb ?? {}) },
    wallpaperSettings: { ...defaults.wallpaperSettings, ...(saved.wallpaperSettings ?? {}) },
    animation: { ...defaults.animation, ...(saved.animation ?? {}) },
    dock: {
      ...defaults.dock,
      ...(saved.dock ?? {}),
      items: Array.isArray(saved.dock?.items) ? saved.dock.items : defaults.dock.items,
    },
    quickPanel: { ...defaults.quickPanel, ...(saved.quickPanel ?? {}) },
    displayEnhancer: { ...defaults.displayEnhancer, ...(saved.displayEnhancer ?? {}) },
    colorStudio: { ...defaults.colorStudio, ...(saved.colorStudio ?? {}) },
    focusMode: { ...defaults.focusMode, ...(saved.focusMode ?? {}) },
    settings: { ...defaults.settings, ...(saved.settings ?? {}) },
    clocks: Array.isArray(saved.clocks) && saved.clocks.length > 0 ? saved.clocks : defaults.clocks,
    widgets: Array.isArray(saved.widgets) && saved.widgets.length > 0 ? saved.widgets : defaults.widgets,
    widgetLayouts: Array.isArray(saved.widgetLayouts) && saved.widgetLayouts.length > 0 ? saved.widgetLayouts : defaults.widgetLayouts,
    orbPresets: Array.isArray(saved.orbPresets) && saved.orbPresets.length > 0 ? saved.orbPresets : defaults.orbPresets,
    customThemes: Array.isArray(saved.customThemes) ? saved.customThemes : defaults.customThemes,
    wallpapers: Array.isArray(saved.wallpapers) && saved.wallpapers.length > 0 ? saved.wallpapers : defaults.wallpapers,
    notes: Array.isArray(saved.notes) ? saved.notes : defaults.notes,
    todos: Array.isArray(saved.todos) ? saved.todos : defaults.todos,
    calendarEvents: Array.isArray(saved.calendarEvents) ? saved.calendarEvents : defaults.calendarEvents,
    profiles: Array.isArray(saved.profiles) && saved.profiles.length > 0 ? saved.profiles : defaults.profiles,
    automationRules: Array.isArray(saved.automationRules) ? saved.automationRules : defaults.automationRules,
    activityLog: Array.isArray(saved.activityLog) ? saved.activityLog.slice(0, 60) : defaults.activityLog,
    monitors: defaults.monitors,
  };
}

export function loadPersistedState(): { state: ScreenForgeState; recovered: boolean } {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { state: createDefaultState(), recovered: false };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: createDefaultState(), recovered: false };
    const parsed = JSON.parse(raw);
    return { state: mergeWithDefaults(parsed), recovered: false };
  } catch {
    try {
      const backupRaw = window.localStorage.getItem(BACKUP_KEY);
      if (backupRaw) {
        return { state: mergeWithDefaults(JSON.parse(backupRaw)), recovered: true };
      }
    } catch {
      // fall through to clean defaults
    }
    return { state: createDefaultState(), recovered: true };
  }
}

export function savePersistedState(state: ScreenForgeState): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    // Strip transient blob object URLs so reload doesn't keep dead media references
    const serializable: ScreenForgeState = {
      ...state,
      wallpapers: state.wallpapers.filter((w) => !w.src.startsWith('blob:')),
    };
    const encoded = JSON.stringify(serializable);
    const prev = window.localStorage.getItem(STORAGE_KEY);
    if (prev) window.localStorage.setItem(BACKUP_KEY, prev);
    window.localStorage.setItem(STORAGE_KEY, encoded);
    return true;
  } catch {
    return false;
  }
}

export function clearPersistedState(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(BACKUP_KEY);
  } catch {
    // ignore storage errors
  }
}
