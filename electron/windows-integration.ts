/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'child_process';
import { app, BrowserWindow, screen } from 'electron';
import fs from 'fs';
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
      'Static image wallpapers apply directly to the Windows desktop using SystemParametersInfoW.',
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

const ALLOWED_WALLPAPER_EXTS = new Set(['.jpg', '.jpeg', '.png', '.bmp']);

/**
 * Safely applies a static image wallpaper to the real Windows 10/11 desktop
 * via SystemParametersInfoW. Uses execFile + environment variable so no user
 * string is ever interpolated into PowerShell.
 */
export function applyWindowsWallpaper(payload: {
  kind: string;
  src: string;
  name: string;
}): Promise<{ ok: boolean; message: string }> {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ ok: false, message: 'Native desktop wallpaper updates are only available on Windows.' });
      return;
    }

    if (payload.kind !== 'image') {
      resolve({
        ok: false,
        message: 'Live/video/GIF wallpapers run inside the ScreenForge stage; Windows native wallpaper supports static JPG/PNG/BMP images.',
      });
      return;
    }

    const rawSrc = payload.src.replace(/^\.\//, '');
    const assetsRoot = path.resolve(__dirname, '..', 'dist', 'src', 'assets', 'images');
    const resolvedCandidate = rawSrc.startsWith('src/assets/images/') || rawSrc.startsWith('/src/assets/images/')
      ? path.resolve(__dirname, '..', 'dist', rawSrc.replace(/^\//, ''))
      : null;

    if (!resolvedCandidate || !resolvedCandidate.startsWith(assetsRoot + path.sep)) {
      resolve({
        ok: false,
        message: 'Only bundled ScreenForge studio images can be applied directly right now. Use a JPG/PNG/BMP file.',
      });
      return;
    }

    const ext = path.extname(resolvedCandidate).toLowerCase();
    if (!ALLOWED_WALLPAPER_EXTS.has(ext) || !fs.existsSync(resolvedCandidate)) {
      resolve({ ok: false, message: 'Selected wallpaper image file could not be found on disk.' });
      return;
    }

    // Copy out of app.asar (Windows SystemParametersInfoW requires a real filesystem path)
    const wpDir = path.join(app.getPath('userData'), 'wallpapers');
    const safeFileName = `active_wallpaper${ext}`;
    const targetPath = path.join(wpDir, safeFileName);
    try {
      fs.mkdirSync(wpDir, { recursive: true });
      fs.copyFileSync(resolvedCandidate, targetPath);
    } catch {
      resolve({ ok: false, message: 'Failed to copy wallpaper image into userData.' });
      return;
    }

    const psScript = [
      'Add-Type -TypeDefinition @"',
      'using System.Runtime.InteropServices;',
      'public class SfWallpaper {',
      '  [DllImport("user32.dll", CharSet = CharSet.Unicode)]',
      '  public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);',
      '}',
      '"@',
      '$path = $env:SF_WALLPAPER_PATH',
      'if (-not (Test-Path -LiteralPath $path)) { exit 1 }',
      '[SfWallpaper]::SystemParametersInfo(20, 0, $path, 3) | Out-Null',
    ].join('\n');

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript],
      { env: { ...process.env, SF_WALLPAPER_PATH: targetPath }, windowsHide: true },
      (err) => {
        if (err) {
          resolve({ ok: false, message: 'Windows rejected the wallpaper update request.' });
        } else {
          resolve({ ok: true, message: `Applied "${payload.name}" to your Windows desktop.` });
        }
      }
    );
  });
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
