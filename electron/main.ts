/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { app, BrowserWindow, globalShortcut, ipcMain, Menu, screen, Tray } from 'electron';
import path from 'path';
import { pathToFileURL } from 'url';
import {
  isPlainObject,
  validateClickThroughPayload,
  validateClocksPayload,
  validateOrbOverlayPayload,
  validateWallpaperPayload,
  validateWidgetsPayload,
} from './ipc-validation';
import { OverlayManager } from './overlay-manager';
import { AtomicJsonStore } from './persistence';
import {
  applyOverlaySecurity,
  applyWindowsWallpaper,
  configureWindowsLoginStartup,
  getConnectedDisplays,
  readOsMetricsSnapshot,
  resolvePreloadPath,
} from './windows-integration';

const isDev = process.env.NODE_ENV === 'development';
const rendererUrl = isDev
  ? 'http://localhost:3000'
  : pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let overlayManager: OverlayManager | null = null;
let store: AtomicJsonStore | null = null;
let isQuitting = false;

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0B0E14',
    title: 'ScreenForge',
    autoHideMenuBar: true,
    webPreferences: {
      preload: resolvePreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  applyOverlaySecurity(mainWindow);
  mainWindow.loadURL(rendererUrl).catch(() => undefined);

  mainWindow.on('close', (e) => {
    // Keep desktop overlays alive in background if tray is active
    if (!isQuitting && tray) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('screenforge:get-displays', () => getConnectedDisplays());
  ipcMain.handle('screenforge:get-metrics', () => readOsMetricsSnapshot());
  ipcMain.handle('screenforge:get-state', () => store?.read() ?? null);
  ipcMain.handle('screenforge:save-state', (_event, payload: unknown) => store?.write(payload) ?? false);

  ipcMain.handle('screenforge:sync-orb', (_event, raw: unknown) => {
    const clean = validateOrbOverlayPayload(raw);
    if (!clean) return;
    overlayManager?.syncOrb(clean);
  });

  ipcMain.handle('screenforge:sync-clocks', (_event, raw: unknown) => {
    const clean = validateClocksPayload(raw);
    overlayManager?.syncClocks(clean);
  });

  ipcMain.handle('screenforge:sync-widgets', (_event, raw: unknown) => {
    const clean = validateWidgetsPayload(raw);
    overlayManager?.syncWidgets(clean);
  });

  ipcMain.handle('screenforge:sync-animation', (_event, raw: unknown) => {
    if (!isPlainObject(raw)) return;
    overlayManager?.syncAnimation(raw);
  });

  ipcMain.handle('screenforge:apply-wallpaper', async (_event, raw: unknown) => {
    const clean = validateWallpaperPayload(raw);
    if (!clean) return { ok: false, message: 'Invalid wallpaper payload.' };
    return applyWindowsWallpaper(clean);
  });

  ipcMain.handle('screenforge:set-click-through', (_event, raw: unknown) => {
    const clean = validateClickThroughPayload(raw);
    if (!clean) return;
    overlayManager?.setClickThrough(clean.target, clean.enabled);
  });

  ipcMain.handle('screenforge:emergency-hide', (_event, hidden: unknown) => {
    overlayManager?.setEmergencyHidden(Boolean(hidden));
  });

  ipcMain.handle('screenforge:set-safe-mode', (_event, enabled: unknown) => {
    overlayManager?.setSafeMode(Boolean(enabled));
  });

  ipcMain.handle('screenforge:set-startup', (_event, enabled: unknown) => {
    configureWindowsLoginStartup(Boolean(enabled));
  });
}

function registerGlobalShortcuts(): void {
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    mainWindow?.webContents.send('screenforge:shortcut', 'emergency-hide');
    overlayManager?.setEmergencyHidden(true);
  });
  globalShortcut.register('CommandOrControl+Shift+O', () => {
    mainWindow?.webContents.send('screenforge:shortcut', 'toggle-orb');
  });
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    mainWindow?.webContents.send('screenforge:shortcut', 'toggle-quick-panel');
  });
}

const singleLock = app.requestSingleInstanceLock();
if (!singleLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    store = new AtomicJsonStore(app.getPath('userData'));
    overlayManager = new OverlayManager(rendererUrl);
    registerIpcHandlers();
    createMainWindow();
    registerGlobalShortcuts();

    screen.on('display-added', () => mainWindow?.webContents.send('screenforge:shortcut', 'toggle-orb'));
    screen.on('display-removed', () => overlayManager?.setEmergencyHidden(false));

    try {
      const menu = Menu.buildFromTemplate([
        { label: 'Show ScreenForge', click: () => mainWindow?.show() },
        { label: 'Emergency Hide Overlays', click: () => overlayManager?.setEmergencyHidden(true) },
        { label: 'Restore Overlays', click: () => overlayManager?.setEmergencyHidden(false) },
        { type: 'separator' },
        {
          label: 'Quit ScreenForge',
          click: () => {
            isQuitting = true;
            app.quit();
          },
        },
      ]);
      tray = new Tray(path.join(__dirname, '..', 'build', 'icon.ico'));
      tray.setToolTip('ScreenForge');
      tray.setContextMenu(menu);
    } catch {
      // optional tray icon not present in dev environment
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    overlayManager?.destroyAll();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && !tray) {
      app.quit();
    }
  });
}
