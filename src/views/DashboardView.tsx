/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Eye, EyeOff, Moon, Orbit, RefreshCw, ShieldAlert } from 'lucide-react';
import { DesktopStageOverlay } from '../components/DesktopStageOverlay';
import { Button, NoticeBanner, Panel, SectionHeader, ToggleSwitch } from '../components/ui';
import { ORB_ANIMATION_LIBRARY } from '../data/presets';
import { getRuntimeCapabilities } from '../services/desktopBridge';
import { useScreenForge } from '../services/store';

export function DashboardView() {
  const {
    state,
    activeTheme,
    activeWallpaper,
    systemMetrics,
    setSection,
    updateOrb,
    updateFocusMode,
    updateDisplayEnhancer,
    updateSettings,
    toggleEmergencyHide,
    refreshMetrics,
  } = useScreenForge();

  const caps = getRuntimeCapabilities();
  const primaryClock = state.clocks.find((c) => c.enabled) ?? state.clocks[0];
  const activeWidgets = state.widgets.filter((w) => w.enabled);
  const connectedMonitors = state.monitors.filter((m) => m.connected);
  const activeProfile = state.profiles.find((p) => p.id === state.activeProfileId);
  const orbMeta = ORB_ANIMATION_LIBRARY.find((a) => a.id === state.orb.animation);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Dashboard"
        description="Real-time overview of your ScreenForge desktop stage, overlays, monitors, and active configuration."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setSection('aura-orb')}>
              <Orbit className="h-3.5 w-3.5" /> Configure Aura Orb
            </Button>
            <Button variant={state.emergencyHidden ? 'primary' : 'danger'} size="sm" onClick={() => toggleEmergencyHide()}>
              {state.emergencyHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {state.emergencyHidden ? 'Restore Overlays' : 'Hide All Overlays'}
            </Button>
          </>
        }
      />

      {!caps.isElectron && !state.settings.desktopOverlayHintDismissed && (
        <NoticeBanner
          title="Running in Web Preview Mode"
          action={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => updateSettings({ desktopOverlayHintDismissed: true })}
            >
              Dismiss
            </Button>
          }
        >
          Transparent always-on-top Windows desktop overlays, global shortcuts outside this window, and native CPU/GPU telemetry run inside the bundled Electron desktop build. All controls below operate on live real state inside this stage.
        </NoticeBanner>
      )}

      {state.settings.safeMode && (
        <NoticeBanner
          tone="warning"
          title="Safe Mode is Active"
          action={
            <Button size="sm" variant="secondary" onClick={() => updateSettings({ safeMode: false })}>
              <ShieldAlert className="h-3.5 w-3.5" /> Exit Safe Mode
            </Button>
          }
        >
          All overlay elements are paused so you can adjust display and performance settings safely.
        </NoticeBanner>
      )}

      {/* Single dominant interactive visual anchor */}
      <DesktopStageOverlay heightClass="h-[460px]" />

      {/* Real state summary grid (flat single-elevation hairlines, zero pill clutter) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel className="p-4">
          <div className="text-xs text-[var(--sf-text-muted)]">Active Theme</div>
          <div className="mt-1 font-display text-lg font-semibold text-[var(--sf-text)]">{activeTheme.name}</div>
          <div className="mt-1 text-xs text-[var(--sf-text-muted)]">
            {activeTheme.mode === 'dark' ? 'Dark' : 'Light'} · {activeTheme.category}
          </div>
          <button
            type="button"
            onClick={() => setSection('skin-gallery')}
            className="mt-3 text-xs font-medium text-[var(--sf-accent)] hover:underline cursor-pointer"
          >
            Browse themes
          </button>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-[var(--sf-text-muted)]">Aura Orb Status</div>
          <div className="mt-1 font-display text-lg font-semibold text-[var(--sf-text)]">
            {state.settings.safeMode || state.emergencyHidden
              ? 'Paused'
              : state.orb.enabled && state.orb.visible
                ? 'Active'
                : 'Hidden'}
          </div>
          <div className="mt-1 text-xs text-[var(--sf-text-muted)]">
            {orbMeta?.name ?? state.orb.animation} · {state.orb.clickThrough ? 'Click-through' : 'Draggable'}
          </div>
          <button
            type="button"
            onClick={() => setSection('aura-orb')}
            className="mt-3 text-xs font-medium text-[var(--sf-accent)] hover:underline cursor-pointer"
          >
            Open Aura Orb Studio
          </button>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-[var(--sf-text-muted)]">Active Wallpaper</div>
          <div className="mt-1 truncate font-display text-lg font-semibold text-[var(--sf-text)]">
            {activeWallpaper.name}
          </div>
          <div className="mt-1 text-xs text-[var(--sf-text-muted)]">
            {activeWallpaper.kind.toUpperCase()} · {state.wallpaperSettings.livePlaying ? 'Playing' : 'Paused'}
          </div>
          <button
            type="button"
            onClick={() => setSection('wallpaper-studio')}
            className="mt-3 text-xs font-medium text-[var(--sf-accent)] hover:underline cursor-pointer"
          >
            Open Wallpaper Studio
          </button>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-[var(--sf-text-muted)]">Widgets & Monitors</div>
          <div className="mt-1 font-display text-lg font-semibold tabular-nums text-[var(--sf-text)]">
            {activeWidgets.length} active · {connectedMonitors.length} display{connectedMonitors.length === 1 ? '' : 's'}
          </div>
          <div className="mt-1 text-xs text-[var(--sf-text-muted)] tabular-nums">
            {connectedMonitors[0] ? `${connectedMonitors[0].width}×${connectedMonitors[0].height} @${connectedMonitors[0].scaleFactor}x` : 'No display detected'}
          </div>
          <button
            type="button"
            onClick={() => setSection('widget-center')}
            className="mt-3 text-xs font-medium text-[var(--sf-accent)] hover:underline cursor-pointer"
          >
            Manage widgets
          </button>
        </Panel>
      </div>

      {/* Quick controls + Real state breakdown + Recent activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel>
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Quick Settings</h2>
          <div className="mt-2 divide-y divide-[var(--sf-border)]">
            <ToggleSwitch
              label="Show Aura Orb"
              description={`Shortcut: ${state.orb.shortcut}`}
              checked={state.orb.enabled && state.orb.visible}
              onChange={(v) => updateOrb({ enabled: v, visible: v }, v ? 'Orb shown from dashboard.' : 'Orb hidden from dashboard.')}
            />
            <ToggleSwitch
              label="Click-through Mode"
              description="Let clicks pass cleanly through the Aura Orb"
              checked={state.orb.clickThrough}
              onChange={(v) => updateOrb({ clickThrough: v })}
            />
            <ToggleSwitch
              label="Focus Mode"
              description="Dim stage and minimize visual distractions"
              checked={state.focusMode.active}
              onChange={(v) => updateFocusMode({ active: v })}
            />
            <ToggleSwitch
              label="Night Mode Tint"
              description="Apply warm evening overlay across preview stage"
              checked={state.displayEnhancer.nightMode}
              onChange={(v) => updateDisplayEnhancer({ nightMode: v })}
            />
            <ToggleSwitch
              label="Low-Performance Mode"
              description="Cap orb rendering to 20 FPS at 1× DPR"
              checked={state.orb.lowPerformanceMode}
              onChange={(v) => updateOrb({ lowPerformanceMode: v })}
            />
          </div>
        </Panel>

        <Panel>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">System & Profile State</h2>
            <button
              type="button"
              onClick={refreshMetrics}
              className="inline-flex items-center gap-1 text-xs text-[var(--sf-accent)] hover:underline cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" /> Refresh
            </button>
          </div>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2 border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">Current Profile</dt>
              <dd className="font-medium text-[var(--sf-text)]">{activeProfile?.name ?? 'Custom'}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">Primary Clock</dt>
              <dd className="font-medium capitalize text-[var(--sf-text)]">{primaryClock?.style.replace('-', ' ') ?? 'None'}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">Motion Mode</dt>
              <dd className="font-medium text-[var(--sf-text)]">
                {state.animation.reducedMotion || !state.animation.enabled ? 'Reduced / Off' : state.animation.preset}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">CPU Threads</dt>
              <dd className="font-mono tabular-nums text-[var(--sf-text)]">{systemMetrics?.cpuCores ?? 'Unavailable'}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">CPU / GPU Load</dt>
              <dd className="text-xs text-[var(--sf-text-muted)]">
                {systemMetrics?.cpuUsagePct !== null && systemMetrics?.cpuUsagePct !== undefined
                  ? `${systemMetrics.cpuUsagePct}% / ${systemMetrics.gpuUsagePct ?? 'N/A'}%`
                  : 'Requires Desktop App'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--sf-text-muted)]">Display Scale</dt>
              <dd className="font-mono tabular-nums text-[var(--sf-text)]">{systemMetrics?.devicePixelRatio ?? 1}× DPR</dd>
            </div>
          </dl>
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setSection('profiles')}>
              Switch Profile
            </Button>
            <Button size="sm" variant="ghost" onClick={() => updateFocusMode({ active: !state.focusMode.active })}>
              <Moon className="h-3.5 w-3.5" /> {state.focusMode.active ? 'End Focus' : 'Start Focus'}
            </Button>
          </div>
        </Panel>

        <Panel>
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Recent Activity</h2>
          <div className="mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1 text-xs">
            {state.activityLog.slice(0, 10).map((entry) => (
              <div key={entry.id} className="border-b border-[var(--sf-border)] pb-2 last:border-b-0">
                <div className="flex items-center justify-between text-[var(--sf-text-muted)]">
                  <span className="font-medium text-[var(--sf-text)]">{entry.area}</span>
                  <span className="font-mono tabular-nums">
                    {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="mt-0.5 text-[var(--sf-text-muted)]">{entry.message}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
