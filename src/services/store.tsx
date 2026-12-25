/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ANIMATION_PRESETS,
  BUILT_IN_THEMES,
  createDefaultState,
  WIDGET_CATALOG,
} from '../data/presets';
import {
  applyDesktopWallpaperNative,
  getElectronAPI,
  type NativeWallpaperResult,
  readMonitors,
  readSystemMetrics,
  syncAnimationToDesktop,
  syncClocksToDesktop,
  syncEmergencyHide,
  syncOrbToDesktop,
  syncSafeMode,
  syncStartWithWindows,
  syncWidgetsToDesktop,
} from './desktopBridge';
import { clearPersistedState, loadPersistedState, savePersistedState } from './persistence';
import { findDueRules } from './scheduler';
import { sanitizeOrbPatch } from './schemaValidation';
import type {
  ActivityEntry,
  AnimationConfig,
  AnimationPresetId,
  AppSettings,
  AuraOrbConfig,
  AutomationRule,
  CalendarEvent,
  ClockConfig,
  ColorStudioConfig,
  DisplayEnhancerConfig,
  DockConfig,
  FocusModeConfig,
  MonitorInfo,
  NavSectionId,
  NoteItem,
  OrbPreset,
  Profile,
  QuickPanelConfig,
  ScreenForgeState,
  ScreenForgeTheme,
  SystemMetricsSnapshot,
  TodoItem,
  WallpaperItem,
  WallpaperSettings,
  WidgetConfig,
  WidgetType,
} from '../types/screenforge';

function logItem(area: string, message: string): ActivityEntry {
  return {
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    area,
    message,
  };
}

function appendLog(list: ActivityEntry[], area: string, message: string): ActivityEntry[] {
  return [logItem(area, message), ...list].slice(0, 50);
}

interface ScreenForgeContextValue {
  state: ScreenForgeState;
  allThemes: ScreenForgeTheme[];
  activeTheme: ScreenForgeTheme;
  activeWallpaper: WallpaperItem;
  systemMetrics: SystemMetricsSnapshot | null;
  recoveredNotice: boolean;
  dismissRecoveredNotice: () => void;
  setSection: (section: NavSectionId) => void;
  updateOrb: (patch: Partial<AuraOrbConfig>, logMsg?: string) => void;
  saveOrbPreset: (name: string, description: string) => void;
  applyOrbPreset: (preset: OrbPreset) => void;
  deleteOrbPreset: (id: string) => void;
  addClock: (style?: ClockConfig['style'], timezone?: string) => void;
  updateClock: (id: string, patch: Partial<ClockConfig>) => void;
  deleteClock: (id: string) => void;
  addWidget: (type: WidgetType) => void;
  updateWidget: (id: string, patch: Partial<WidgetConfig>) => void;
  deleteWidget: (id: string) => void;
  saveWidgetLayout: (name: string) => void;
  applyWidgetLayout: (layoutId: string) => void;
  deleteWidgetLayout: (layoutId: string) => void;
  restoreDefaultWidgets: () => void;
  addNote: (title: string, content: string) => void;
  updateNote: (id: string, patch: Partial<NoteItem>) => void;
  deleteNote: (id: string) => void;
  addTodo: (text: string) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  addCalendarEvent: (date: string, title: string, time: string) => void;
  deleteCalendarEvent: (id: string) => void;
  addWallpaper: (item: WallpaperItem) => void;
  updateWallpaper: (id: string, patch: Partial<WallpaperItem>) => void;
  deleteWallpaper: (id: string) => void;
  setActiveWallpaper: (id: string, monitorId?: string) => void;
  applyWallpaperToWindowsDesktop: (wallpaper?: WallpaperItem) => Promise<NativeWallpaperResult>;
  updateWallpaperSettings: (patch: Partial<WallpaperSettings>) => void;
  applyTheme: (themeId: string) => void;
  saveCustomTheme: (theme: ScreenForgeTheme) => void;
  deleteCustomTheme: (themeId: string) => void;
  updateAnimation: (patch: Partial<AnimationConfig>) => void;
  applyAnimationPreset: (presetId: AnimationPresetId) => void;
  updateDock: (patch: Partial<DockConfig>) => void;
  updateQuickPanel: (patch: Partial<QuickPanelConfig>) => void;
  updateDisplayEnhancer: (patch: Partial<DisplayEnhancerConfig>) => void;
  updateColorStudio: (patch: Partial<ColorStudioConfig>) => void;
  updateFocusMode: (patch: Partial<FocusModeConfig>) => void;
  refreshMonitors: () => Promise<void>;
  addVirtualMonitor: () => void;
  toggleMonitorConnected: (id: string) => void;
  removeVirtualMonitor: (id: string) => void;
  refreshMetrics: () => Promise<void>;
  saveProfile: (name: string, description: string) => void;
  applyProfile: (id: string) => void;
  deleteProfile: (id: string) => void;
  addAutomationRule: (rule: Omit<AutomationRule, 'id'>) => void;
  updateAutomationRule: (id: string, patch: Partial<AutomationRule>) => void;
  deleteAutomationRule: (id: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleEmergencyHide: (force?: boolean) => void;
  resetAllData: () => void;
  logActivity: (area: string, message: string) => void;
}

const ScreenForgeContext = createContext<ScreenForgeContextValue | null>(null);

export function ScreenForgeProvider({
  children,
  disableDesktopSync = false,
}: {
  children: React.ReactNode;
  disableDesktopSync?: boolean;
}) {
  const isOverlayWindow =
    disableDesktopSync ||
    (typeof window !== 'undefined' && window.location.hash.startsWith('#overlay-'));
  const initial = useMemo(() => loadPersistedState(), []);
  const [state, setState] = useState<ScreenForgeState>(initial.state);
  const [recoveredNotice, setRecoveredNotice] = useState(initial.recovered);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetricsSnapshot | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const allThemes = useMemo(
    () => [...BUILT_IN_THEMES, ...state.customThemes],
    [state.customThemes]
  );

  const activeTheme = useMemo(
    () => allThemes.find((t) => t.id === state.activeThemeId) ?? BUILT_IN_THEMES[0],
    [allThemes, state.activeThemeId]
  );

  const activeWallpaper = useMemo(
    () =>
      state.wallpapers.find((w) => w.id === state.wallpaperSettings.activeWallpaperId) ??
      state.wallpapers[0],
    [state.wallpapers, state.wallpaperSettings.activeWallpaperId]
  );

  // Sync theme variables & Tailwind v4 .dark class
  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--sf-canvas', activeTheme.colors.canvas);
    root.style.setProperty('--sf-surface', activeTheme.colors.surface);
    root.style.setProperty('--sf-surface-elevated', activeTheme.colors.elevated);
    root.style.setProperty('--sf-border', activeTheme.colors.border);
    root.style.setProperty('--sf-text', activeTheme.colors.text);
    root.style.setProperty('--sf-text-muted', activeTheme.colors.muted);
    root.style.setProperty('--sf-accent', activeTheme.colors.accent);
    root.style.setProperty('--sf-radius', `${activeTheme.borderRadius}px`);
    root.style.setProperty('--sf-anim-duration', `${state.animation.transitionDurationMs}ms`);
    root.style.setProperty('--sf-anim-easing', state.animation.easing);

    if (state.animation.reducedMotion || !state.animation.enabled) {
      root.classList.add('sf-reduced-motion');
    } else {
      root.classList.remove('sf-reduced-motion');
    }
  }, [activeTheme, state.animation.enabled, state.animation.easing, state.animation.reducedMotion, state.animation.transitionDurationMs]);

  // Debounced persistence (skipped in transparent overlay windows to avoid clobbering main state)
  useEffect(() => {
    if (isOverlayWindow) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      savePersistedState(state);
    }, 220);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [isOverlayWindow, state]);

  // Sync Electron desktop overlays when running in the main dashboard window
  useEffect(() => {
    if (isOverlayWindow) return;
    syncAnimationToDesktop(state.animation);
  }, [isOverlayWindow, state.animation]);

  useEffect(() => {
    if (isOverlayWindow) return;
    syncOrbToDesktop(state.orb);
  }, [isOverlayWindow, state.orb]);

  useEffect(() => {
    if (isOverlayWindow) return;
    syncClocksToDesktop(state.clocks);
  }, [isOverlayWindow, state.clocks]);

  useEffect(() => {
    if (isOverlayWindow) return;
    syncWidgetsToDesktop(state.widgets);
  }, [isOverlayWindow, state.widgets]);

  useEffect(() => {
    if (isOverlayWindow) return;
    syncEmergencyHide(state.emergencyHidden);
  }, [isOverlayWindow, state.emergencyHidden]);

  useEffect(() => {
    if (isOverlayWindow) return;
    syncSafeMode(state.settings.safeMode);
  }, [isOverlayWindow, state.settings.safeMode]);

  useEffect(() => {
    if (isOverlayWindow) return;
    syncStartWithWindows(state.settings.startWithWindows);
  }, [isOverlayWindow, state.settings.startWithWindows]);

  const refreshMetrics = useCallback(async () => {
    const snap = await readSystemMetrics();
    setSystemMetrics(snap);
  }, []);

  const refreshMonitors = useCallback(async () => {
    const detected = await readMonitors();
    setState((prev) => {
      const virtuals = prev.monitors.filter((m) => m.source === 'virtual-layout');
      const next = [...detected, ...virtuals];
      return {
        ...prev,
        monitors: next,
        activityLog: appendLog(prev.activityLog, 'Multi-Monitor', `Detected ${detected.length} connected display${detected.length === 1 ? '' : 's'}.`),
      };
    });
  }, []);

  // Initial monitor + metrics read
  useEffect(() => {
    refreshMonitors();
    refreshMetrics();
    const onResize = () => {
      readMonitors().then((detected) => {
        setState((prev) => ({
          ...prev,
          monitors: [...detected, ...prev.monitors.filter((m) => m.source === 'virtual-layout')],
        }));
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [refreshMetrics, refreshMonitors]);

  const applyAutomationAction = useCallback((prev: ScreenForgeState, rule: AutomationRule, triggerKey: string): ScreenForgeState => {
    let next: ScreenForgeState = {
      ...prev,
      automationRules: prev.automationRules.map((r) =>
        r.id === rule.id ? { ...r, lastTriggeredKey: triggerKey } : r
      ),
      activityLog: appendLog(prev.activityLog, 'Automation', `Triggered rule "${rule.name}".`),
    };
    switch (rule.action) {
      case 'switch-theme': {
        const theme = [...BUILT_IN_THEMES, ...prev.customThemes].find((t) => t.id === rule.targetValue);
        if (theme) next = { ...next, activeThemeId: theme.id };
        break;
      }
      case 'switch-wallpaper': {
        if (prev.wallpapers.some((w) => w.id === rule.targetValue)) {
          next = {
            ...next,
            wallpaperSettings: { ...next.wallpaperSettings, activeWallpaperId: rule.targetValue },
          };
        }
        break;
      }
      case 'toggle-orb':
        next = { ...next, orb: { ...next.orb, enabled: rule.targetValue === 'on', visible: rule.targetValue === 'on' } };
        break;
      case 'switch-clock-style':
        next = {
          ...next,
          clocks: next.clocks.map((c, idx) =>
            idx === 0 ? { ...c, style: rule.targetValue as ClockConfig['style'] } : c
          ),
        };
        break;
      case 'activate-layout': {
        const layout = prev.widgetLayouts.find((l) => l.id === rule.targetValue);
        if (layout) next = { ...next, widgets: layout.widgets.map((w) => ({ ...w })), activeWidgetLayoutId: layout.id };
        break;
      }
      case 'toggle-focus-mode':
        next = { ...next, focusMode: { ...next.focusMode, active: rule.targetValue === 'on' } };
        break;
      case 'switch-profile': {
        const prof = prev.profiles.find((p) => p.id === rule.targetValue);
        if (prof) {
          next = {
            ...next,
            activeProfileId: prof.id,
            activeThemeId: prof.themeId,
            wallpaperSettings: { ...next.wallpaperSettings, activeWallpaperId: prof.wallpaperId },
            orb: { ...next.orb, enabled: prof.orbEnabled, animation: prof.orbAnimation },
            focusMode: { ...next.focusMode, active: prof.focusMode },
          };
        }
        break;
      }
    }
    return next;
  }, []);

  // Opt-in Automation ticker (every 15 seconds, only runs when any rule is enabled)
  useEffect(() => {
    const hasEnabled = state.automationRules.some((r) => r.enabled);
    if (!hasEnabled) return;
    const id = window.setInterval(() => {
      setState((prev) => {
        const due = findDueRules(prev.automationRules, new Date());
        if (due.length === 0) return prev;
        let next = prev;
        for (const item of due) {
          next = applyAutomationAction(next, item.rule, item.triggerKey);
        }
        return next;
      });
    }, 15_000);
    return () => window.clearInterval(id);
  }, [applyAutomationAction, state.automationRules]);

  // Wallpaper slideshow timer
  useEffect(() => {
    if (!state.wallpaperSettings.slideshowEnabled) return;
    const pool = state.wallpaperSettings.playlistIds.filter((id) =>
      state.wallpapers.some((w) => w.id === id)
    );
    if (pool.length < 2) return;
    const ms = Math.max(5, state.wallpaperSettings.slideshowIntervalSec) * 1000;
    const id = window.setInterval(() => {
      setState((prev) => {
        const list = prev.wallpaperSettings.playlistIds.filter((wid) =>
          prev.wallpapers.some((w) => w.id === wid)
        );
        if (list.length < 2) return prev;
        let nextId = list[0];
        if (prev.wallpaperSettings.slideshowOrder === 'random') {
          const others = list.filter((wid) => wid !== prev.wallpaperSettings.activeWallpaperId);
          nextId = others[Math.floor(Math.random() * others.length)] ?? list[0];
        } else {
          const idx = list.indexOf(prev.wallpaperSettings.activeWallpaperId);
          nextId = list[(idx + 1) % list.length];
        }
        return {
          ...prev,
          wallpaperSettings: {
            ...prev.wallpaperSettings,
            activeWallpaperId: nextId,
            historyIds: [nextId, ...prev.wallpaperSettings.historyIds.filter((h) => h !== nextId)].slice(0, 20),
          },
        };
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [
    state.wallpaperSettings.slideshowEnabled,
    state.wallpaperSettings.slideshowIntervalSec,
    state.wallpaperSettings.playlistIds,
    state.wallpapers,
  ]);

  // Keyboard shortcuts (browser preview + Electron IPC listener)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          emergencyHidden: !prev.emergencyHidden,
          activityLog: appendLog(
            prev.activityLog,
            'Safety',
            !prev.emergencyHidden ? 'Emergency hide activated.' : 'Overlays restored from emergency hide.'
          ),
        }));
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          orb: { ...prev.orb, visible: !prev.orb.visible },
          activityLog: appendLog(
            prev.activityLog,
            'Aura Orb',
            !prev.orb.visible ? 'Aura Orb shown via shortcut.' : 'Aura Orb hidden via shortcut.'
          ),
        }));
      } else if (e.ctrlKey && e.shiftKey && e.code === 'Space') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          quickPanel: { ...prev.quickPanel, open: !prev.quickPanel.open },
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const api = getElectronAPI();
    const unsub = api?.onShortcut((action) => {
      if (action === 'emergency-hide') {
        setState((prev) => ({ ...prev, emergencyHidden: !prev.emergencyHidden }));
      } else if (action === 'toggle-orb') {
        setState((prev) => ({ ...prev, orb: { ...prev.orb, visible: !prev.orb.visible } }));
      } else if (action === 'toggle-quick-panel') {
        setState((prev) => ({ ...prev, quickPanel: { ...prev.quickPanel, open: !prev.quickPanel.open } }));
      }
    });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsub?.();
    };
  }, []);

  const setSection = useCallback((section: NavSectionId) => {
    setState((prev) => ({ ...prev, activeSection: section }));
  }, []);

  const logActivity = useCallback((area: string, message: string) => {
    setState((prev) => ({ ...prev, activityLog: appendLog(prev.activityLog, area, message) }));
  }, []);

  const updateOrb = useCallback((patch: Partial<AuraOrbConfig>, logMsg?: string) => {
    const clean = sanitizeOrbPatch(patch);
    setState((prev) => ({
      ...prev,
      orb: { ...prev.orb, ...clean },
      activityLog: logMsg ? appendLog(prev.activityLog, 'Aura Orb', logMsg) : prev.activityLog,
    }));
  }, []);

  const saveOrbPreset = useCallback((name: string, description: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => {
      const preset: OrbPreset = {
        id: `orb-preset-${Date.now().toString(36)}`,
        name: trimmed,
        description: description.trim() || 'Saved custom Aura Orb configuration.',
        config: {
          width: prev.orb.width,
          height: prev.orb.height,
          animation: prev.orb.animation,
          secondaryAnimation: prev.orb.secondaryAnimation,
          colors: [...prev.orb.colors],
          glowIntensity: prev.orb.glowIntensity,
          animationSpeed: prev.orb.animationSpeed,
          borderThickness: prev.orb.borderThickness,
          opacity: prev.orb.opacity,
          particles: prev.orb.particles,
          rotatingRings: prev.orb.rotatingRings,
          glowTrails: prev.orb.glowTrails,
          morphing: prev.orb.morphing,
          audioReactive: prev.orb.audioReactive,
          audioSource: prev.orb.audioSource,
        },
      };
      return {
        ...prev,
        orbPresets: [preset, ...prev.orbPresets],
        activityLog: appendLog(prev.activityLog, 'Aura Orb', `Saved preset "${trimmed}".`),
      };
    });
  }, []);

  const applyOrbPreset = useCallback((preset: OrbPreset) => {
    setState((prev) => ({
      ...prev,
      orb: { ...prev.orb, ...sanitizeOrbPatch(preset.config), enabled: true, visible: true },
      activityLog: appendLog(prev.activityLog, 'Aura Orb', `Applied preset "${preset.name}".`),
    }));
  }, []);

  const deleteOrbPreset = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      orbPresets: prev.orbPresets.filter((p) => p.id !== id),
    }));
  }, []);

  const addClock = useCallback((style: ClockConfig['style'] = 'digital', timezone?: string) => {
    setState((prev) => {
      const idx = prev.clocks.length + 1;
      const clock: ClockConfig = {
        id: `clock-${Date.now().toString(36)}`,
        name: timezone ? `${timezone.split('/').pop()?.replace('_', ' ')} Clock` : `Desktop Clock ${idx}`,
        enabled: true,
        style,
        format24h: false,
        showSeconds: true,
        showDate: true,
        showDayOfWeek: true,
        showMonthYear: true,
        fontFamily: 'Outfit',
        fontSize: style === 'large-typography' ? 76 : 44,
        fontWeight: 500,
        color: activeTheme.colors.text,
        gradientEnabled: true,
        gradientEnd: activeTheme.colors.accent,
        glowIntensity: 0.3,
        opacity: 0.94,
        x: Math.min(72, 6 + (prev.clocks.length * 8) % 52),
        y: Math.min(68, 10 + (prev.clocks.length * 10) % 48),
        scale: 1,
        timezone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        monitorId: prev.settings.activeMonitorId,
      };
      return {
        ...prev,
        clocks: [...prev.clocks, clock],
        activityLog: appendLog(prev.activityLog, 'Clock Studio', `Added "${clock.name}".`),
      };
    });
  }, [activeTheme.colors.accent, activeTheme.colors.text]);

  const updateClock = useCallback((id: string, patch: Partial<ClockConfig>) => {
    setState((prev) => ({
      ...prev,
      clocks: prev.clocks.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteClock = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      clocks: prev.clocks.filter((c) => c.id !== id),
      activityLog: appendLog(prev.activityLog, 'Clock Studio', 'Removed a desktop clock.'),
    }));
  }, []);

  const addWidget = useCallback((type: WidgetType) => {
    const meta = WIDGET_CATALOG.find((w) => w.type === type);
    setState((prev) => {
      const existing = prev.widgets.find((w) => w.type === type);
      if (existing && !existing.enabled) {
        return {
          ...prev,
          widgets: prev.widgets.map((w) => (w.id === existing.id ? { ...w, enabled: true } : w)),
          activityLog: appendLog(prev.activityLog, 'Widgets', `Enabled "${existing.title}" widget.`),
        };
      }
      const widget: WidgetConfig = {
        id: `widget-${Date.now().toString(36)}`,
        type,
        title: meta?.name ?? type,
        enabled: true,
        pinned: true,
        x: Math.min(66, 8 + (prev.widgets.filter((w) => w.enabled).length * 9) % 54),
        y: Math.min(60, 14 + (prev.widgets.filter((w) => w.enabled).length * 8) % 44),
        width: meta?.defaultWidth ?? 270,
        height: meta?.defaultHeight ?? 210,
        opacity: 0.9,
        backgroundColor: activeTheme.colors.surface,
        borderColor: activeTheme.colors.border,
        textColor: activeTheme.colors.text,
        fontFamily: 'DM Sans',
        borderRadius: activeTheme.borderRadius,
        blur: 16,
        monitorId: prev.settings.activeMonitorId,
        settings: type === 'weather' ? { city: '', units: 'C' } : type === 'world-clock' ? { timezones: ['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'] } : type === 'productivity' ? { dailyGoal: 4 } : type === 'timer' ? { pomodoroMinutes: 25 } : {},
      };
      return {
        ...prev,
        widgets: [...prev.widgets, widget],
        activityLog: appendLog(prev.activityLog, 'Widgets', `Added "${widget.title}" widget.`),
      };
    });
  }, [activeTheme.borderRadius, activeTheme.colors.border, activeTheme.colors.surface, activeTheme.colors.text]);

  const updateWidget = useCallback((id: string, patch: Partial<WidgetConfig>) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? { ...w, ...patch, settings: patch.settings ? { ...w.settings, ...patch.settings } : w.settings } : w)),
    }));
  }, []);

  const deleteWidget = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.filter((w) => w.id !== id),
      activityLog: appendLog(prev.activityLog, 'Widgets', 'Removed widget from workspace.'),
    }));
  }, []);

  const saveWidgetLayout = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => {
      const id = `layout-${Date.now().toString(36)}`;
      return {
        ...prev,
        activeWidgetLayoutId: id,
        widgetLayouts: [
          ...prev.widgetLayouts,
          { id, name: trimmed, widgets: prev.widgets.map((w) => ({ ...w, settings: { ...w.settings } })), createdAt: new Date().toISOString() },
        ],
        activityLog: appendLog(prev.activityLog, 'Widgets', `Saved layout "${trimmed}".`),
      };
    });
  }, []);

  const applyWidgetLayout = useCallback((layoutId: string) => {
    setState((prev) => {
      const found = prev.widgetLayouts.find((l) => l.id === layoutId);
      if (!found) return prev;
      return {
        ...prev,
        activeWidgetLayoutId: layoutId,
        widgets: found.widgets.map((w) => ({ ...w, settings: { ...w.settings } })),
        activityLog: appendLog(prev.activityLog, 'Widgets', `Switched to layout "${found.name}".`),
      };
    });
  }, []);

  const deleteWidgetLayout = useCallback((layoutId: string) => {
    setState((prev) => ({
      ...prev,
      widgetLayouts: prev.widgetLayouts.filter((l) => l.id !== layoutId),
    }));
  }, []);

  const restoreDefaultWidgets = useCallback(() => {
    const defaults = createDefaultState().widgets;
    setState((prev) => ({
      ...prev,
      widgets: defaults,
      activeWidgetLayoutId: 'layout-default',
      activityLog: appendLog(prev.activityLog, 'Widgets', 'Restored default widget layout.'),
    }));
  }, []);

  const addNote = useCallback((title: string, content: string) => {
    setState((prev) => ({
      ...prev,
      notes: [
        { id: `note-${Date.now().toString(36)}`, title: title.trim() || 'Quick note', content, pinned: false, updatedAt: new Date().toISOString() },
        ...prev.notes,
      ],
    }));
  }, []);

  const updateNote = useCallback((id: string, patch: Partial<NoteItem>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)),
    }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
  }, []);

  const addTodo = useCallback((text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      todos: [...prev.todos, { id: `todo-${Date.now().toString(36)}`, text: clean, done: false }],
    }));
  }, []);

  const toggleTodo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  }, []);

  const deleteTodo = useCallback((id: string) => {
    setState((prev) => ({ ...prev, todos: prev.todos.filter((t) => t.id !== id) }));
  }, []);

  const addCalendarEvent = useCallback((date: string, title: string, time: string) => {
    const clean = title.trim();
    if (!clean || !date) return;
    const item: CalendarEvent = { id: `evt-${Date.now().toString(36)}`, date, title: clean, time: time || '09:00' };
    setState((prev) => ({
      ...prev,
      calendarEvents: [...prev.calendarEvents, item],
    }));
  }, []);

  const deleteCalendarEvent = useCallback((id: string) => {
    setState((prev) => ({ ...prev, calendarEvents: prev.calendarEvents.filter((e) => e.id !== id) }));
  }, []);

  const addWallpaper = useCallback((item: WallpaperItem) => {
    setState((prev) => ({
      ...prev,
      wallpapers: [item, ...prev.wallpapers],
      wallpaperSettings: {
        ...prev.wallpaperSettings,
        activeWallpaperId: item.id,
        historyIds: [item.id, ...prev.wallpaperSettings.historyIds.filter((h) => h !== item.id)].slice(0, 20),
      },
      activityLog: appendLog(prev.activityLog, 'Wallpapers', `Added wallpaper "${item.name}".`),
    }));
  }, []);

  const updateWallpaper = useCallback((id: string, patch: Partial<WallpaperItem>) => {
    setState((prev) => ({
      ...prev,
      wallpapers: prev.wallpapers.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  }, []);

  const deleteWallpaper = useCallback((id: string) => {
    setState((prev) => {
      const remaining = prev.wallpapers.filter((w) => w.id !== id);
      if (remaining.length === 0) return prev;
      const nextActive = prev.wallpaperSettings.activeWallpaperId === id ? remaining[0].id : prev.wallpaperSettings.activeWallpaperId;
      return {
        ...prev,
        wallpapers: remaining,
        wallpaperSettings: {
          ...prev.wallpaperSettings,
          activeWallpaperId: nextActive,
          playlistIds: prev.wallpaperSettings.playlistIds.filter((pid) => pid !== id),
        },
        activityLog: appendLog(prev.activityLog, 'Wallpapers', 'Removed wallpaper from library.'),
      };
    });
  }, []);

  const applyWallpaperToWindowsDesktop = useCallback(
    async (target?: WallpaperItem): Promise<NativeWallpaperResult> => {
      const wp = target ?? activeWallpaper;
      const result = await applyDesktopWallpaperNative({
        kind: wp.kind,
        src: wp.src,
        name: wp.name,
      });
      setState((prev) => ({
        ...prev,
        activityLog: appendLog(prev.activityLog, 'Wallpapers', result.message),
      }));
      return result;
    },
    [activeWallpaper]
  );

  const setActiveWallpaper = useCallback((id: string, monitorId?: string) => {
    const wpSnapshot = state.wallpapers.find((w) => w.id === id);
    setState((prev) => {
      const wp = prev.wallpapers.find((w) => w.id === id);
      if (!wp) return prev;
      const perMon = monitorId
        ? { ...prev.wallpaperSettings.perMonitorWallpaper, [monitorId]: id }
        : { ...prev.wallpaperSettings.perMonitorWallpaper, [prev.settings.activeMonitorId]: id };
      return {
        ...prev,
        wallpaperSettings: {
          ...prev.wallpaperSettings,
          activeWallpaperId: monitorId && monitorId !== prev.settings.activeMonitorId ? prev.wallpaperSettings.activeWallpaperId : id,
          perMonitorWallpaper: perMon,
          historyIds: [id, ...prev.wallpaperSettings.historyIds.filter((h) => h !== id)].slice(0, 20),
        },
        activityLog: appendLog(prev.activityLog, 'Wallpapers', `Set wallpaper to "${wp.name}".`),
      };
    });

    if (wpSnapshot && wpSnapshot.kind === 'image' && getElectronAPI() && !isOverlayWindow) {
      applyDesktopWallpaperNative({
        kind: wpSnapshot.kind,
        src: wpSnapshot.src,
        name: wpSnapshot.name,
      }).then((result) => {
        setState((prev) => ({
          ...prev,
          activityLog: appendLog(prev.activityLog, 'Wallpapers', result.message),
        }));
      }).catch(() => undefined);
    }
  }, [isOverlayWindow, state.wallpapers]);

  const updateWallpaperSettings = useCallback((patch: Partial<WallpaperSettings>) => {
    setState((prev) => ({
      ...prev,
      wallpaperSettings: { ...prev.wallpaperSettings, ...patch },
    }));
  }, []);

  const applyTheme = useCallback((themeId: string) => {
    setState((prev) => {
      const theme = [...BUILT_IN_THEMES, ...prev.customThemes].find((t) => t.id === themeId);
      if (!theme) return prev;
      const preset = ANIMATION_PRESETS[theme.animationPreset]?.patch ?? {};
      const wpExists = prev.wallpapers.some((w) => w.id === theme.wallpaperId);
      return {
        ...prev,
        activeThemeId: theme.id,
        orb: {
          ...prev.orb,
          animation: theme.orb.animation,
          colors: [...theme.orb.colors],
          glowIntensity: theme.orb.glowIntensity,
          borderThickness: theme.orb.borderThickness,
        },
        clocks: prev.clocks.map((c, idx) =>
          idx === 0
            ? { ...c, style: theme.clock.style, color: theme.clock.color, gradientEnd: theme.clock.gradientEnd, glowIntensity: theme.clock.glowIntensity }
            : c
        ),
        widgets: prev.widgets.map((w) => ({
          ...w,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          textColor: theme.colors.text,
          borderRadius: theme.borderRadius,
        })),
        wallpaperSettings: wpExists
          ? { ...prev.wallpaperSettings, activeWallpaperId: theme.wallpaperId }
          : prev.wallpaperSettings,
        animation: { ...prev.animation, preset: theme.animationPreset, ...preset },
        activityLog: appendLog(prev.activityLog, 'Theme', `Applied "${theme.name}" theme.`),
      };
    });
  }, []);

  const saveCustomTheme = useCallback((theme: ScreenForgeTheme) => {
    setState((prev) => {
      const exists = prev.customThemes.some((t) => t.id === theme.id);
      const nextList = exists
        ? prev.customThemes.map((t) => (t.id === theme.id ? theme : t))
        : [theme, ...prev.customThemes];
      return {
        ...prev,
        customThemes: nextList,
        activityLog: appendLog(prev.activityLog, 'Theme Editor', `Saved custom theme "${theme.name}".`),
      };
    });
  }, []);

  const deleteCustomTheme = useCallback((themeId: string) => {
    setState((prev) => ({
      ...prev,
      customThemes: prev.customThemes.filter((t) => t.id !== themeId),
      activeThemeId: prev.activeThemeId === themeId ? 'theme-aurora' : prev.activeThemeId,
      activityLog: appendLog(prev.activityLog, 'Theme Editor', 'Deleted custom theme.'),
    }));
  }, []);

  const updateAnimation = useCallback((patch: Partial<AnimationConfig>) => {
    setState((prev) => ({ ...prev, animation: { ...prev.animation, ...patch } }));
  }, []);

  const applyAnimationPreset = useCallback((presetId: AnimationPresetId) => {
    const patch = ANIMATION_PRESETS[presetId]?.patch ?? {};
    setState((prev) => ({
      ...prev,
      animation: { ...prev.animation, preset: presetId, ...patch },
      activityLog: appendLog(prev.activityLog, 'Animation', `Applied "${ANIMATION_PRESETS[presetId].label}" animation preset.`),
    }));
  }, []);

  const updateDock = useCallback((patch: Partial<DockConfig>) => {
    setState((prev) => ({ ...prev, dock: { ...prev.dock, ...patch } }));
  }, []);

  const updateQuickPanel = useCallback((patch: Partial<QuickPanelConfig>) => {
    setState((prev) => ({ ...prev, quickPanel: { ...prev.quickPanel, ...patch } }));
  }, []);

  const updateDisplayEnhancer = useCallback((patch: Partial<DisplayEnhancerConfig>) => {
    setState((prev) => ({ ...prev, displayEnhancer: { ...prev.displayEnhancer, ...patch } }));
  }, []);

  const updateColorStudio = useCallback((patch: Partial<ColorStudioConfig>) => {
    setState((prev) => ({ ...prev, colorStudio: { ...prev.colorStudio, ...patch } }));
  }, []);

  const updateFocusMode = useCallback((patch: Partial<FocusModeConfig>) => {
    setState((prev) => ({
      ...prev,
      focusMode: { ...prev.focusMode, ...patch },
      activityLog:
        typeof patch.active === 'boolean'
          ? appendLog(prev.activityLog, 'Focus Mode', patch.active ? 'Focus Mode activated.' : 'Focus Mode ended.')
          : prev.activityLog,
    }));
  }, []);

  const addVirtualMonitor = useCallback(() => {
    setState((prev) => {
      const idx = prev.monitors.length + 1;
      const mon: MonitorInfo = {
        id: `monitor-virtual-${Date.now().toString(36)}`,
        label: `Secondary Display ${idx} (Layout Slot)`,
        width: 2560,
        height: 1440,
        scaleFactor: 1,
        x: prev.monitors.reduce((sum, m) => sum + m.width, 0),
        y: 0,
        primary: false,
        connected: true,
        source: 'virtual-layout',
      };
      return {
        ...prev,
        monitors: [...prev.monitors, mon],
        activityLog: appendLog(prev.activityLog, 'Multi-Monitor', `Added layout slot "${mon.label}".`),
      };
    });
  }, []);

  const toggleMonitorConnected = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.monitors.find((m) => m.id === id);
      if (!target || target.primary) return prev;
      const nextMonitors = prev.monitors.map((m) =>
        m.id === id ? { ...m, connected: !m.connected } : m
      );
      const fallbackId = prev.monitors.find((m) => m.primary)?.id ?? 'monitor-primary';
      const nextActive = prev.settings.activeMonitorId === id && target.connected ? fallbackId : prev.settings.activeMonitorId;
      return {
        ...prev,
        monitors: nextMonitors,
        settings: { ...prev.settings, activeMonitorId: nextActive },
        orb: prev.orb.monitorId === id && target.connected ? { ...prev.orb, monitorId: fallbackId } : prev.orb,
        activityLog: appendLog(prev.activityLog, 'Multi-Monitor', `${target.connected ? 'Disconnected' : 'Reconnected'} "${target.label}".`),
      };
    });
  }, []);

  const removeVirtualMonitor = useCallback((id: string) => {
    setState((prev) => {
      const fallback = prev.monitors.find((m) => m.primary)?.id ?? 'monitor-primary';
      return {
        ...prev,
        monitors: prev.monitors.filter((m) => m.id !== id || m.source !== 'virtual-layout'),
        settings: {
          ...prev.settings,
          activeMonitorId: prev.settings.activeMonitorId === id ? fallback : prev.settings.activeMonitorId,
        },
      };
    });
  }, []);

  const saveProfile = useCallback((name: string, description: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => {
      const profile: Profile = {
        id: `profile-${Date.now().toString(36)}`,
        name: trimmed,
        description: description.trim() || 'Saved desktop profile snapshot.',
        themeId: prev.activeThemeId,
        wallpaperId: prev.wallpaperSettings.activeWallpaperId,
        orbEnabled: prev.orb.enabled,
        orbAnimation: prev.orb.animation,
        clockStyle: prev.clocks[0]?.style ?? 'minimal',
        widgetLayoutId: prev.activeWidgetLayoutId,
        focusMode: prev.focusMode.active,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        profiles: [profile, ...prev.profiles],
        activeProfileId: profile.id,
        activityLog: appendLog(prev.activityLog, 'Profiles', `Saved profile "${trimmed}".`),
      };
    });
  }, []);

  const applyProfile = useCallback((id: string) => {
    setState((prev) => {
      const p = prev.profiles.find((item) => item.id === id);
      if (!p) return prev;
      const layout = prev.widgetLayouts.find((l) => l.id === p.widgetLayoutId);
      return {
        ...prev,
        activeProfileId: p.id,
        activeThemeId: p.themeId,
        wallpaperSettings: prev.wallpapers.some((w) => w.id === p.wallpaperId)
          ? { ...prev.wallpaperSettings, activeWallpaperId: p.wallpaperId }
          : prev.wallpaperSettings,
        orb: { ...prev.orb, enabled: p.orbEnabled, visible: p.orbEnabled, animation: p.orbAnimation },
        clocks: prev.clocks.map((c, idx) => (idx === 0 ? { ...c, style: p.clockStyle } : c)),
        widgets: layout ? layout.widgets.map((w) => ({ ...w, settings: { ...w.settings } })) : prev.widgets,
        focusMode: { ...prev.focusMode, active: p.focusMode },
        activityLog: appendLog(prev.activityLog, 'Profiles', `Activated profile "${p.name}".`),
      };
    });
  }, []);

  const deleteProfile = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.filter((p) => p.id !== id),
    }));
  }, []);

  const addAutomationRule = useCallback((rule: Omit<AutomationRule, 'id'>) => {
    setState((prev) => ({
      ...prev,
      automationRules: [{ ...rule, id: `rule-${Date.now().toString(36)}` }, ...prev.automationRules],
      activityLog: appendLog(prev.activityLog, 'Automation', `Created rule "${rule.name}".`),
    }));
  }, []);

  const updateAutomationRule = useCallback((id: string, patch: Partial<AutomationRule>) => {
    setState((prev) => ({
      ...prev,
      automationRules: prev.automationRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, []);

  const deleteAutomationRule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      automationRules: prev.automationRules.filter((r) => r.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      activityLog:
        typeof patch.safeMode === 'boolean'
          ? appendLog(prev.activityLog, 'Safety', patch.safeMode ? 'Safe Mode enabled: all overlays paused.' : 'Safe Mode disabled.')
          : prev.activityLog,
    }));
  }, []);

  const toggleEmergencyHide = useCallback((force?: boolean) => {
    setState((prev) => {
      const next = typeof force === 'boolean' ? force : !prev.emergencyHidden;
      return {
        ...prev,
        emergencyHidden: next,
        activityLog: appendLog(prev.activityLog, 'Safety', next ? 'All overlays hidden immediately.' : 'Overlays restored.'),
      };
    });
  }, []);

  const resetAllData = useCallback(() => {
    clearPersistedState();
    const fresh = createDefaultState();
    fresh.activityLog = [logItem('System', 'Workspace reset to factory defaults.')];
    setState(fresh);
  }, []);

  const value = useMemo<ScreenForgeContextValue>(
    () => ({
      state,
      allThemes,
      activeTheme,
      activeWallpaper,
      systemMetrics,
      recoveredNotice,
      dismissRecoveredNotice: () => setRecoveredNotice(false),
      setSection,
      updateOrb,
      saveOrbPreset,
      applyOrbPreset,
      deleteOrbPreset,
      addClock,
      updateClock,
      deleteClock,
      addWidget,
      updateWidget,
      deleteWidget,
      saveWidgetLayout,
      applyWidgetLayout,
      deleteWidgetLayout,
      restoreDefaultWidgets,
      addNote,
      updateNote,
      deleteNote,
      addTodo,
      toggleTodo,
      deleteTodo,
      addCalendarEvent,
      deleteCalendarEvent,
      addWallpaper,
      updateWallpaper,
      deleteWallpaper,
      setActiveWallpaper,
      applyWallpaperToWindowsDesktop,
      updateWallpaperSettings,
      applyTheme,
      saveCustomTheme,
      deleteCustomTheme,
      updateAnimation,
      applyAnimationPreset,
      updateDock,
      updateQuickPanel,
      updateDisplayEnhancer,
      updateColorStudio,
      updateFocusMode,
      refreshMonitors,
      addVirtualMonitor,
      toggleMonitorConnected,
      removeVirtualMonitor,
      refreshMetrics,
      saveProfile,
      applyProfile,
      deleteProfile,
      addAutomationRule,
      updateAutomationRule,
      deleteAutomationRule,
      updateSettings,
      toggleEmergencyHide,
      resetAllData,
      logActivity,
    }),
    [
      state, allThemes, activeTheme, activeWallpaper, systemMetrics, recoveredNotice,
      setSection, updateOrb, saveOrbPreset, applyOrbPreset, deleteOrbPreset,
      addClock, updateClock, deleteClock, addWidget, updateWidget, deleteWidget,
      saveWidgetLayout, applyWidgetLayout, deleteWidgetLayout, restoreDefaultWidgets,
      addNote, updateNote, deleteNote, addTodo, toggleTodo, deleteTodo,
      addCalendarEvent, deleteCalendarEvent, addWallpaper, updateWallpaper,
      deleteWallpaper, setActiveWallpaper, applyWallpaperToWindowsDesktop, updateWallpaperSettings, applyTheme,
      saveCustomTheme, deleteCustomTheme, updateAnimation, applyAnimationPreset,
      updateDock, updateQuickPanel, updateDisplayEnhancer, updateColorStudio,
      updateFocusMode, refreshMonitors, addVirtualMonitor, toggleMonitorConnected,
      removeVirtualMonitor, refreshMetrics, saveProfile, applyProfile, deleteProfile,
      addAutomationRule, updateAutomationRule, deleteAutomationRule, updateSettings,
      toggleEmergencyHide, resetAllData, logActivity,
    ]
  );

  return <ScreenForgeContext.Provider value={value}>{children}</ScreenForgeContext.Provider>;
}

export function useScreenForge(): ScreenForgeContextValue {
  const ctx = useContext(ScreenForgeContext);
  if (!ctx) throw new Error('useScreenForge must be used inside ScreenForgeProvider');
  return ctx;
}
