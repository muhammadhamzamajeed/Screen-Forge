/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { contextBridge, ipcRenderer } from 'electron';

const ALLOWED_SHORTCUTS = new Set(['toggle-orb', 'emergency-hide', 'toggle-quick-panel']);

contextBridge.exposeInMainWorld('screenforge', {
  isElectron: true as const,
  getDisplays: () => ipcRenderer.invoke('screenforge:get-displays'),
  getSystemMetrics: () => ipcRenderer.invoke('screenforge:get-metrics'),
  syncOrbOverlay: (config: unknown) => ipcRenderer.invoke('screenforge:sync-orb', config),
  syncClocksOverlay: (clocks: unknown) => ipcRenderer.invoke('screenforge:sync-clocks', clocks),
  syncWidgetsOverlay: (widgets: unknown) => ipcRenderer.invoke('screenforge:sync-widgets', widgets),
  setClickThrough: (target: 'orb' | 'clocks' | 'widgets', enabled: boolean) =>
    ipcRenderer.invoke('screenforge:set-click-through', { target, enabled }),
  emergencyHideAll: (hidden: boolean) => ipcRenderer.invoke('screenforge:emergency-hide', Boolean(hidden)),
  setSafeMode: (enabled: boolean) => ipcRenderer.invoke('screenforge:set-safe-mode', Boolean(enabled)),
  setStartWithWindows: (enabled: boolean) => ipcRenderer.invoke('screenforge:set-startup', Boolean(enabled)),
  getSavedState: () => ipcRenderer.invoke('screenforge:get-state'),
  saveState: (state: unknown) => ipcRenderer.invoke('screenforge:save-state', state),
  onShortcut: (cb: (action: 'toggle-orb' | 'emergency-hide' | 'toggle-quick-panel') => void) => {
    const listener = (_event: Electron.IpcRendererEvent, action: string) => {
      if (ALLOWED_SHORTCUTS.has(action)) {
        cb(action as 'toggle-orb' | 'emergency-hide' | 'toggle-quick-panel');
      }
    };
    ipcRenderer.on('screenforge:shortcut', listener);
    return () => ipcRenderer.removeListener('screenforge:shortcut', listener);
  },
});
