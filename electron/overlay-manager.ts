/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserWindow } from 'electron';
import { applyOverlaySecurity, resolveDisplayBounds, resolvePreloadPath } from './windows-integration';

export type OverlayKind = 'orb' | 'clocks' | 'widgets';

/**
 * Manages separate transparent, frameless, Electron overlay windows on the
 * actual Windows desktop for the floating Aura Orb, Desktop Clocks, and
 * Desktop Widgets.
 *
 * NOTE: These are standard transparent Electron overlay windows and intentionally
 * do not claim to hijack the native Windows WorkerW desktop wallpaper surface.
 */
export class OverlayManager {
  private windows = new Map<OverlayKind, BrowserWindow>();
  private ready = new Set<OverlayKind>();
  private latestOrb: Record<string, unknown> | null = null;
  private latestClocks: Record<string, unknown>[] = [];
  private latestWidgets: Record<string, unknown>[] = [];
  private latestAnimation: Record<string, unknown> | null = null;
  private emergencyHidden = false;
  private safeMode = false;
  private rendererUrl: string;

  constructor(rendererUrl: string) {
    this.rendererUrl = rendererUrl;
  }

  private createOverlayWindow(kind: OverlayKind, bounds: { x: number; y: number; width: number; height: number }): BrowserWindow {
    const isOrb = kind === 'orb';
    const win = new BrowserWindow({
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      transparent: true,
      backgroundColor: '#00000000',
      frame: false,
      resizable: false,
      movable: isOrb,
      skipTaskbar: true,
      hasShadow: false,
      alwaysOnTop: isOrb,
      focusable: false,
      show: false,
      webPreferences: {
        preload: resolvePreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    applyOverlaySecurity(win);
    win.setMenuBarVisibility(false);

    win.webContents.on('did-finish-load', () => {
      this.ready.add(kind);
      this.flushWindow(kind, win);
    });

    // Automatic crash recovery
    win.webContents.on('render-process-gone', (_event, details) => {
      this.ready.delete(kind);
      if (details.reason !== 'clean-exit' && !this.safeMode) {
        this.windows.delete(kind);
        setTimeout(() => {
          if (!this.safeMode) {
            if (kind === 'orb' && this.latestOrb) this.syncOrb(this.latestOrb);
            if (kind === 'clocks') this.syncClocks(this.latestClocks);
            if (kind === 'widgets') this.syncWidgets(this.latestWidgets);
          }
        }, 1200);
      }
    });

    win.on('closed', () => {
      this.windows.delete(kind);
      this.ready.delete(kind);
    });

    win.loadURL(`${this.rendererUrl}#overlay-${kind}`).catch(() => undefined);
    this.windows.set(kind, win);
    return win;
  }

  private flushWindow(kind: OverlayKind, win: BrowserWindow): void {
    if (win.isDestroyed()) return;
    if (this.latestAnimation) {
      win.webContents.send('screenforge:animation-state', this.latestAnimation);
    }
    if (kind === 'orb' && this.latestOrb) {
      win.webContents.send('screenforge:orb-state', this.latestOrb);
      if (!this.emergencyHidden && !this.safeMode && this.latestOrb.enabled && this.latestOrb.visible) {
        win.showInactive();
      }
    } else if (kind === 'clocks') {
      win.webContents.send('screenforge:clocks-state', this.latestClocks);
      if (!this.emergencyHidden && !this.safeMode && this.latestClocks.some((c) => c.enabled)) {
        win.showInactive();
      }
    } else if (kind === 'widgets') {
      win.webContents.send('screenforge:widgets-state', this.latestWidgets);
      if (!this.emergencyHidden && !this.safeMode && this.latestWidgets.some((w) => w.enabled)) {
        win.showInactive();
      }
    }
  }

  syncAnimation(anim: Record<string, unknown>): void {
    this.latestAnimation = anim;
    for (const [kind, win] of this.windows.entries()) {
      if (!win.isDestroyed() && this.ready.has(kind)) {
        win.webContents.send('screenforge:animation-state', anim);
      }
    }
  }

  syncOrb(config: Record<string, unknown>): void {
    this.latestOrb = config;
    if (this.safeMode || this.emergencyHidden || !config.enabled || !config.visible) {
      this.windows.get('orb')?.hide();
      return;
    }

    const area = resolveDisplayBounds(String(config.monitorId ?? 'monitor-primary'));
    const w = Math.round(Number(config.width ?? 220)) + 64;
    const h = Math.round(Number(config.height ?? 112)) + 64;
    const x = area.x + Math.round((Number(config.x ?? 72) / 100) * Math.max(0, area.width - w));
    const y = area.y + Math.round((Number(config.y ?? 22) / 100) * Math.max(0, area.height - h));

    let win = this.windows.get('orb');
    if (!win || win.isDestroyed()) {
      win = this.createOverlayWindow('orb', { x, y, width: w, height: h });
    } else {
      win.setBounds({ x, y, width: w, height: h });
    }

    win.setAlwaysOnTop(Boolean(config.alwaysOnTop), 'floating');
    win.setIgnoreMouseEvents(Boolean(config.clickThrough), { forward: true });

    if (this.ready.has('orb')) {
      win.webContents.send('screenforge:orb-state', config);
      if (!win.isVisible()) win.showInactive();
    }
  }

  syncClocks(clocks: Record<string, unknown>[]): void {
    this.latestClocks = clocks;
    const enabled = clocks.filter((c) => Boolean(c.enabled));
    if (this.safeMode || this.emergencyHidden || enabled.length === 0) {
      this.windows.get('clocks')?.hide();
      return;
    }

    const area = resolveDisplayBounds(String(enabled[0].monitorId ?? 'monitor-primary'));
    let win = this.windows.get('clocks');
    if (!win || win.isDestroyed()) {
      win = this.createOverlayWindow('clocks', area);
    } else {
      win.setBounds(area);
    }

    // Desktop clocks float above the wallpaper and stay click-through so desktop icons stay usable
    win.setAlwaysOnTop(false);
    win.setIgnoreMouseEvents(true, { forward: true });

    if (this.ready.has('clocks')) {
      win.webContents.send('screenforge:clocks-state', enabled);
      if (!win.isVisible()) win.showInactive();
    }
  }

  syncWidgets(widgets: Record<string, unknown>[]): void {
    this.latestWidgets = widgets;
    const enabled = widgets.filter((w) => Boolean(w.enabled));
    if (this.safeMode || this.emergencyHidden || enabled.length === 0) {
      this.windows.get('widgets')?.hide();
      return;
    }

    const area = resolveDisplayBounds(String(enabled[0].monitorId ?? 'monitor-primary'));
    let win = this.windows.get('widgets');
    if (!win || win.isDestroyed()) {
      win = this.createOverlayWindow('widgets', area);
    } else {
      win.setBounds(area);
    }

    win.setAlwaysOnTop(false);
    win.setIgnoreMouseEvents(true, { forward: true });

    if (this.ready.has('widgets')) {
      win.webContents.send('screenforge:widgets-state', enabled);
      if (!win.isVisible()) win.showInactive();
    }
  }

  setClickThrough(target: OverlayKind, enabled: boolean): void {
    const win = this.windows.get(target);
    if (win && !win.isDestroyed()) {
      win.setIgnoreMouseEvents(enabled, { forward: true });
    }
  }

  setEmergencyHidden(hidden: boolean): void {
    this.emergencyHidden = hidden;
    for (const [kind, win] of this.windows.entries()) {
      if (win.isDestroyed()) continue;
      if (hidden) {
        win.hide();
      } else if (!this.safeMode) {
        if (kind === 'orb' && this.latestOrb?.enabled && this.latestOrb?.visible) win.showInactive();
        if (kind === 'clocks' && this.latestClocks.some((c) => c.enabled)) win.showInactive();
        if (kind === 'widgets' && this.latestWidgets.some((w) => w.enabled)) win.showInactive();
      }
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
    this.ready.clear();
  }
}
