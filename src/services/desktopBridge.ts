/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AnimationConfig,
  AuraOrbConfig,
  ClockConfig,
  MonitorInfo,
  SystemMetricsSnapshot,
  WidgetConfig,
} from '../types/screenforge';

export interface NativeWallpaperResult {
  ok: boolean;
  message: string;
}

export interface ElectronScreenForgeAPI {
  isElectron: true;
  getDisplays: () => Promise<MonitorInfo[]>;
  getSystemMetrics: () => Promise<SystemMetricsSnapshot>;
  syncOrbOverlay: (config: AuraOrbConfig) => Promise<void>;
  syncClocksOverlay: (clocks: ClockConfig[]) => Promise<void>;
  syncWidgetsOverlay: (widgets: WidgetConfig[]) => Promise<void>;
  syncAnimationOverlay: (animation: AnimationConfig) => Promise<void>;
  applyDesktopWallpaper: (payload: { kind: string; src: string; name: string }) => Promise<NativeWallpaperResult>;
  setClickThrough: (target: 'orb' | 'clocks' | 'widgets', enabled: boolean) => Promise<void>;
  emergencyHideAll: (hidden: boolean) => Promise<void>;
  setSafeMode: (enabled: boolean) => Promise<void>;
  setStartWithWindows: (enabled: boolean) => Promise<void>;
  getSavedState: () => Promise<unknown | null>;
  saveState: (state: unknown) => Promise<boolean>;
  onShortcut: (cb: (action: 'toggle-orb' | 'emergency-hide' | 'toggle-quick-panel') => void) => () => void;
  onOrbState: (cb: (config: AuraOrbConfig) => void) => () => void;
  onClocksState: (cb: (clocks: ClockConfig[]) => void) => () => void;
  onWidgetsState: (cb: (widgets: WidgetConfig[]) => void) => () => void;
  onAnimationState: (cb: (animation: AnimationConfig) => void) => () => void;
}

declare global {
  interface Window {
    screenforge?: ElectronScreenForgeAPI;
  }
}

export function getElectronAPI(): ElectronScreenForgeAPI | null {
  if (typeof window === 'undefined') return null;
  if (window.screenforge && window.screenforge.isElectron) return window.screenforge;
  return null;
}

export function getRuntimeCapabilities() {
  const electron = Boolean(getElectronAPI());
  const hasBatteryApi = typeof navigator !== 'undefined' && 'getBattery' in navigator;
  const hasConnectionApi = typeof navigator !== 'undefined' && 'connection' in navigator;
  const hasNotifications = typeof window !== 'undefined' && 'Notification' in window;
  const hasMediaDevices = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

  return {
    isElectron: electron,
    realDesktopOverlay: electron,
    globalHotkeys: electron,
    windowsStartupRegistration: electron,
    systemCpuGpuDiskMetrics: electron,
    batteryApi: hasBatteryApi || electron,
    networkInfoApi: hasConnectionApi || electron,
    notificationsApi: hasNotifications,
    microphoneAudioApi: hasMediaDevices,
  };
}

export async function readMonitors(): Promise<MonitorInfo[]> {
  const api = getElectronAPI();
  if (api) {
    try {
      return await api.getDisplays();
    } catch {
      // fall through to screen fallback
    }
  }

  if (typeof window === 'undefined') {
    return [
      {
        id: 'monitor-primary',
        label: 'Primary Display',
        width: 1920,
        height: 1080,
        scaleFactor: 1,
        x: 0,
        y: 0,
        primary: true,
        connected: true,
        source: 'browser-screen',
      },
    ];
  }

  return [
    {
      id: 'monitor-primary',
      label: 'Primary Display (Browser Screen)',
      width: window.screen?.width || window.innerWidth,
      height: window.screen?.height || window.innerHeight,
      scaleFactor: Number((window.devicePixelRatio || 1).toFixed(2)),
      x: 0,
      y: 0,
      primary: true,
      connected: true,
      source: 'browser-screen',
    },
  ];
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
}

interface NetworkInfoLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

export async function readSystemMetrics(): Promise<SystemMetricsSnapshot> {
  const api = getElectronAPI();
  if (api) {
    try {
      return await api.getSystemMetrics();
    } catch {
      // fallback below
    }
  }

  let batteryLevelPct: number | null = null;
  let batteryCharging: boolean | null = null;
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & {
    getBattery?: () => Promise<BatteryManagerLike>;
    connection?: NetworkInfoLike;
    deviceMemory?: number;
  }) : null;

  if (nav?.getBattery) {
    try {
      const bm = await nav.getBattery();
      batteryLevelPct = Math.round(bm.level * 100);
      batteryCharging = bm.charging;
    } catch {
      // unavailable
    }
  }

  const conn = nav?.connection;
  const notes: string[] = [
    'Live CPU %, GPU %, and disk usage are intentionally omitted in the browser preview because browsers restrict hardware telemetry.',
    'Run the Windows Electron build to access native OS metrics and real desktop overlay windows.',
  ];

  return {
    source: 'browser',
    cpuCores: nav?.hardwareConcurrency ?? null,
    cpuUsagePct: null,
    memoryTotalGb: nav?.deviceMemory ?? null,
    memoryUsedPct: null,
    gpuName: null,
    gpuUsagePct: null,
    diskUsagePct: null,
    batteryLevelPct,
    batteryCharging,
    online: nav ? nav.onLine : true,
    effectiveConnection: conn?.effectiveType ?? null,
    downlinkMbps: typeof conn?.downlink === 'number' ? conn.downlink : null,
    rttMs: typeof conn?.rtt === 'number' ? conn.rtt : null,
    platform: nav?.platform || 'Web Preview',
    screenResolution:
      typeof window !== 'undefined'
        ? `${window.screen?.width || window.innerWidth} × ${window.screen?.height || window.innerHeight}`
        : 'Unknown',
    devicePixelRatio: typeof window !== 'undefined' ? Number((window.devicePixelRatio || 1).toFixed(2)) : 1,
    notes,
  };
}

export function syncOrbToDesktop(config: AuraOrbConfig): void {
  getElectronAPI()?.syncOrbOverlay(config).catch(() => undefined);
}

export function syncClocksToDesktop(clocks: ClockConfig[]): void {
  getElectronAPI()?.syncClocksOverlay(clocks).catch(() => undefined);
}

export function syncWidgetsToDesktop(widgets: WidgetConfig[]): void {
  getElectronAPI()?.syncWidgetsOverlay(widgets).catch(() => undefined);
}

export function syncAnimationToDesktop(animation: AnimationConfig): void {
  getElectronAPI()?.syncAnimationOverlay(animation).catch(() => undefined);
}

export async function applyDesktopWallpaperNative(payload: {
  kind: string;
  src: string;
  name: string;
}): Promise<NativeWallpaperResult> {
  const api = getElectronAPI();
  if (!api) {
    return {
      ok: false,
      message: 'Native Windows desktop wallpaper requires the ScreenForge Windows desktop app (.exe).',
    };
  }
  try {
    return await api.applyDesktopWallpaper(payload);
  } catch {
    return {
      ok: false,
      message: 'Failed to communicate with the Windows wallpaper helper.',
    };
  }
}

export function syncEmergencyHide(hidden: boolean): void {
  getElectronAPI()?.emergencyHideAll(hidden).catch(() => undefined);
}

export function syncSafeMode(enabled: boolean): void {
  getElectronAPI()?.setSafeMode(enabled).catch(() => undefined);
}

export function syncStartWithWindows(enabled: boolean): void {
  getElectronAPI()?.setStartWithWindows(enabled).catch(() => undefined);
}
