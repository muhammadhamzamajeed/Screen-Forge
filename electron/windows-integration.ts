/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { app, BrowserWindow, screen } from 'electron';
import os from 'os';
import path from 'path';

export interface DesktopDisplay {
  id: string;
  label: string;
  width: number;
  height: number;
  scaleFactor: number;
  x: number;
  y: number;
  primary: boolean;
  connected: boolean;
  source: 'electron';
}

export function getConnectedDisplays(): DesktopDisplay[] {
  const primaryId = screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((d, idx) => ({
    id: `display-${d.id}`,
    label: d.id === primaryId ? `Primary Display (${d.bounds.width}×${d.bounds.height})` : `Display ${idx + 1} (${d.bounds.width}×${d.bounds.height})`,
    width: d.bounds.width,
    height: d.bounds.height,
    scaleFactor: d.scaleFactor,
    x: d.bounds.x,
    y: d.bounds.y,
    primary: d.id === primaryId,
    connected: true,
    source: 'electron',
  }));
}

export function resolveDisplayBounds(monitorId: string) {
  const displays = screen.getAllDisplays();
  const match = displays.find((d) => `display-${d.id}` === monitorId);
  return (match ?? screen.getPrimaryDisplay()).workArea;
}

let prevCpuTimes = os.cpus().map((c) => c.times);

function sampleCpuUsagePct(): number {
  const current = os.cpus().map((c) => c.times);
  let idleDelta = 0;
  let totalDelta = 0;
  for (let i = 0; i < current.length; i++) {
    const prev = prevCpuTimes[i];
    const cur = current[i];
    if (!prev) continue;
    const prevTotal = prev.user + prev.nice + prev.sys + prev.idle + prev.irq;
    const curTotal = cur.user + cur.nice + cur.sys + cur.idle + cur.irq;
    idleDelta += cur.idle - prev.idle;
    totalDelta += curTotal - prevTotal;
  }
  prevCpuTimes = current;
  if (totalDelta <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((1 - idleDelta / totalDelta) * 100)));
}

export function readOsMetricsSnapshot() {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const primary = screen.getPrimaryDisplay();
  return {
    source: 'electron' as const,
    cpuCores: os.cpus().length,
    cpuUsagePct: sampleCpuUsagePct(),
    memoryTotalGb: Math.round((totalMem / 1024 ** 3) * 10) / 10,
    memoryUsedPct: Math.round(((totalMem - freeMem) / totalMem) * 100),
    gpuName: null,
    gpuUsagePct: null,
    diskUsagePct: null,
    batteryLevelPct: null,
    batteryCharging: null,
    online: true,
    effectiveConnection: null,
    downlinkMbps: null,
    rttMs: null,
    platform: `${os.platform()} ${os.release()}`,
    screenResolution: `${primary.bounds.width} × ${primary.bounds.height}`,
    devicePixelRatio: primary.scaleFactor,
    notes: [
      'ScreenForge overlays use standard transparent, frameless Electron windows rather than modifying the native Windows desktop wallpaper layer (WorkerW).',
      'Per-adapter GPU utilization and disk percentage require optional native Windows PDH/DXGI bindings.',
    ],
  };
}

export function configureWindowsLoginStartup(enabled: boolean): void {
  if (process.platform !== 'win32') return;
  try {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      path: process.execPath,
      args: ['--hidden'],
    });
  } catch {
    // non-fatal if policy blocks startup registration
  }
}

export function resolvePreloadPath(): string {
  return path.join(__dirname, 'preload.js');
}

export function applyOverlaySecurity(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://') && !url.startsWith('http://localhost:3000')) {
      e.preventDefault();
    }
  });
}
