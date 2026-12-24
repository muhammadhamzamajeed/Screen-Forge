/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserWindow } from 'electron';
import { applyOverlaySecurity, resolveDisplayBounds, resolvePreloadPath } from './windows-integration';

export type OverlayKind = 'orb' | 'clocks' | 'widgets';

/**
 * Manages separate transparent, frameless, always-on-top Electron overlay windows
 * for the floating Aura Orb, Desktop Clocks, and Desktop Widgets.
 *
 * NOTE: These are standard transparent Electron overlay windows and intentionally
 * do not claim to hijack the native Windows WorkerW desktop wallpaper surface.
 */
export class OverlayManager {
  private windows = new Map<OverlayKind, BrowserWindow>();
  private emergencyHidden = false;
  private safeMode = false;
  private rendererUrl: string;

  constructor(rendererUrl: string) {
    this.rendererUrl = rendererUrl;
  }

  private createOverlayWindow(kind: OverlayKind, width: number, height: number, x: number, y: number): BrowserWindow {
    const win = new BrowserWindow({
      width,
      height,
      x,
      y,
      transparent: true,
      frame: false,
      resizable: kind !== 'orb',
      skipTaskbar: true,
      hasShadow: false,
      alwaysOnTop: true,
      focusable: kind !== 'orb',
      show: false,
      webPreferences: {
        preload: resolvePreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    applyOverlaySecurity(win);
    win.loadURL(`${this.rendererUrl}#overlay-${kind}`).catch(() => undefined);

    // Automatic crash recovery
    win.webContents.on('render-process-gone', (_event, details) => {
      if (details.reason !== 'clean-exit' && !this.safeMode) {
        this.windows.delete(kind);
        setTimeout(() => {
          if (!this.safeMode) {
            this.ensureWindow(kind);
          }
        }, 1200);
      }
    });

    win.on('closed', () => {
      this.windows.delete(kind);
    });

    this.windows.set(kind, win);
    return win;
  }

  private ensureWindow(kind: OverlayKind): BrowserWindow | null {
    if (this.safeMode) return null;
    const existing = this.windows.get(kind);
    if (existing && !existing.isDestroyed()) return existing;
    const area = resolveDisplayBounds('monitor-primary');
    return this.createOverlayWindow(
      kind,
      kind === 'orb' ? 280 : 420,
      kind === 'orb' ? 180 : 320,
      area.x + Math.round(area.width * 0.65),
      area.y + Math.round(area.height * 0.14)
    );
  }

  syncOrb(config: Record<string, unknown>): void {
    if (this.safeMode || this.emergencyHidden || !config.enabled || !config.visible) {
      this.windows.get('orb')?.hide();
      return;
    }
    const win = this.ensureWindow('orb');
    if (!win) return;
    const area = resolveDisplayBounds(String(config.monitorId ?? 'monitor-primary'));
    const w = Math.round(Number(config.width ?? 220)) + 56;
    const h = Math.round(Number(config.height ?? 112)) + 56;
    const x = area.x + Math.round((Number(config.x ?? 72) / 100) * Math.max(0, area.width - w));
    const y = area.y + Math.round((Number(config.y ?? 22) / 100) * Math.max(0, area.height - h));

    win.setBounds({ x, y, width: w, height: h });
    win.setAlwaysOnTop(Boolean(config.alwaysOnTop), 'floating');
    win.setIgnoreMouseEvents(Boolean(config.clickThrough), { forward: true });
    win.webContents.send('screenforge:orb-state', config);
    if (!win.isVisible()) win.showInactive();
  }

  setClickThrough(target: OverlayKind, enabled: boolean): void {
    const win = this.windows.get(target);
    if (win && !win.isDestroyed()) {
      win.setIgnoreMouseEvents(enabled, { forward: true });
    }
  }

  setEmergencyHidden(hidden: boolean): void {
    this.emergencyHidden = hidden;
    for (const win of this.windows.values()) {
      if (win.isDestroyed()) continue;
      if (hidden) win.hide();
      else if (!this.safeMode) win.showInactive();
    }
  }

  setSafeMode(enabled: boolean): void {
    this.safeMode = enabled;
    if (enabled) {
      this.destroyAll();
    }
  }

  destroyAll(): void {
    for (const win of this.windows.values()) {
      if (!win.isDestroyed()) win.close();
    }
    this.windows.clear();
  }
}
