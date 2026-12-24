/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Maximize2,
  Pause,
  Pipette,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { DesktopStageOverlay } from '../components/DesktopStageOverlay';
import { Button, NoticeBanner, Panel, SectionHeader, SelectField, SliderField, ToggleSwitch } from '../components/ui';
import { CLOCK_STYLE_LIBRARY } from '../data/presets';
import { getRuntimeCapabilities } from '../services/desktopBridge';
import { useScreenForge } from '../services/store';
import { downloadTextFile } from '../services/themeEngine';
import type { AutomationActionType } from '../types/screenforge';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function FocusModeView() {
  const { state, updateFocusMode } = useScreenForge();
  const [remaining, setRemaining] = useState(state.focusMode.sessionMinutes * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) setRemaining(state.focusMode.sessionMinutes * 60);
  }, [running, state.focusMode.sessionMinutes]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          setRunning(false);
          updateFocusMode({ active: false });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, updateFocusMode]);

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Focus Mode"
        description="Dim visual ambience, optionally hide floating overlays, and run a quiet countdown session."
        actions={
          <Button
            size="sm"
            variant={state.focusMode.active ? 'secondary' : 'primary'}
            onClick={() => updateFocusMode({ active: !state.focusMode.active })}
          >
            {state.focusMode.active ? 'End Focus Mode' : 'Activate Focus Mode'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel className="flex flex-col items-center justify-center py-10 text-center">
          <div className="text-xs text-[var(--sf-text-muted)]">Focus Session Timer</div>
          <div className="mt-2 font-mono text-6xl font-semibold tabular-nums text-[var(--sf-text)]">
            {mins}:{secs}
          </div>
          <div className="mt-6 flex items-center gap-3">
            <Button
              variant="primary"
              onClick={() => {
                if (!running && !state.focusMode.active) updateFocusMode({ active: true });
                setRunning((r) => !r);
              }}
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Start Session'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRunning(false);
                setRemaining(state.focusMode.sessionMinutes * 60);
              }}
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
          </div>
        </Panel>

        <Panel className="space-y-2">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Distraction Controls</h2>
          <SliderField label="Session Length" value={state.focusMode.sessionMinutes} min={5} max={90} step={5} unit=" min" onChange={(sessionMinutes) => updateFocusMode({ sessionMinutes })} />
          <SliderField label="Desktop Dimming" value={state.focusMode.dimDesktop} min={0} max={60} unit="%" onChange={(dimDesktop) => updateFocusMode({ dimDesktop })} />
          <ToggleSwitch label="Hide Aura Orb" checked={state.focusMode.hideOrb} onChange={(hideOrb) => updateFocusMode({ hideOrb })} />
          <ToggleSwitch label="Hide Desktop Widgets" checked={state.focusMode.hideWidgets} onChange={(hideWidgets) => updateFocusMode({ hideWidgets })} />
          <ToggleSwitch label="Hide Floating Dock" checked={state.focusMode.hideDock} onChange={(hideDock) => updateFocusMode({ hideDock })} />
          <ToggleSwitch label="Pause Live Wallpaper" checked={state.focusMode.pauseLiveWallpaper} onChange={(pauseLiveWallpaper) => updateFocusMode({ pauseLiveWallpaper })} />
        </Panel>
      </div>

      <DesktopStageOverlay heightClass="h-[340px]" />
    </div>
  );
}

export function ScreenToolsView() {
  const { systemMetrics, refreshMetrics } = useScreenForge();
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  const [pickerMsg, setPickerMsg] = useState<string | null>(null);
  const [testColor, setTestColor] = useState<string | null>(null);

  const launchEyedropper = async () => {
    const win = window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
    if (!win.EyeDropper) {
      setPickerMsg('Native screen EyeDropper is supported in Chromium/Electron desktop builds.');
      return;
    }
    try {
      const res = await new win.EyeDropper().open();
      setPickedColor(res.sRGBHex);
      setPickerMsg(`Sampled ${res.sRGBHex}`);
    } catch {
      setPickerMsg('Color sampling canceled.');
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Screen Tools"
        description="Real browser/display inspection tools: resolution diagnostics, screen color sampler, fullscreen toggle, and OLED uniformity check."
        actions={
          <Button size="sm" variant="secondary" onClick={refreshMetrics}>
            Refresh Metrics
          </Button>
        }
      />

      {testColor && (
        <div
          onClick={() => setTestColor(null)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Escape' || e.key === 'Enter') setTestColor(null); }}
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center"
          style={{ backgroundColor: testColor }}
        >
          <span className="rounded-lg bg-black/60 px-4 py-2 text-xs text-white">
            Click anywhere or press Escape to exit uniformity check
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Display Diagnostics</h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-[var(--sf-border)] pb-1.5">
              <dt className="text-[var(--sf-text-muted)]">Screen Resolution</dt>
              <dd className="font-mono tabular-nums text-[var(--sf-text)]">{systemMetrics?.screenResolution ?? 'Detecting...'}</dd>
            </div>
            <div className="flex justify-between border-b border-[var(--sf-border)] pb-1.5">
              <dt className="text-[var(--sf-text-muted)]">Device Pixel Ratio</dt>
              <dd className="font-mono tabular-nums text-[var(--sf-text)]">{systemMetrics?.devicePixelRatio ?? 1}×</dd>
            </div>
            <div className="flex justify-between border-b border-[var(--sf-border)] pb-1.5">
              <dt className="text-[var(--sf-text-muted)]">Viewport Size</dt>
              <dd className="font-mono tabular-nums text-[var(--sf-text)]">{window.innerWidth}×{window.innerHeight}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--sf-text-muted)]">Color Depth</dt>
              <dd className="font-mono tabular-nums text-[var(--sf-text)]">{window.screen.colorDepth}-bit</dd>
            </div>
          </dl>
          <Button size="sm" variant="secondary" onClick={toggleFullscreen}>
            <Maximize2 className="h-3.5 w-3.5" /> Toggle Fullscreen
          </Button>
        </Panel>

        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Color Sampler</h2>
          <p className="text-xs text-[var(--sf-text-muted)]">Pick any pixel color directly off the screen using the Chromium/Electron EyeDropper API.</p>
          <Button size="sm" variant="primary" onClick={launchEyedropper}>
            <Pipette className="h-3.5 w-3.5" /> Sample Pixel Color
          </Button>
          {pickedColor && (
            <div className="flex items-center gap-3 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] p-2.5 text-xs">
              <span className="h-7 w-7 rounded border border-white/15" style={{ backgroundColor: pickedColor }} />
              <span className="font-mono text-[var(--sf-text)]">{pickedColor}</span>
            </div>
          )}
          {pickerMsg && <p className="text-xs text-[var(--sf-text-muted)]">{pickerMsg}</p>}
        </Panel>

        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Uniformity & Pixel Check</h2>
          <p className="text-xs text-[var(--sf-text-muted)]">Open a solid full-screen canvas to inspect OLED banding, backlight bleed, or stuck pixels.</p>
          <div className="flex flex-wrap gap-2">
            {[
              { name: 'Black', hex: '#000000' },
              { name: 'White', hex: '#FFFFFF' },
              { name: 'Gray 50%', hex: '#808080' },
              { name: 'Red', hex: '#DC2626' },
              { name: 'Green', hex: '#16A34A' },
              { name: 'Blue', hex: '#2563EB' },
            ].map((sw) => (
              <button
                key={sw.name}
                type="button"
                onClick={() => setTestColor(sw.hex)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--sf-text)] cursor-pointer hover:border-sky-400/40"
              >
                <span className="h-3 w-3 rounded-sm border border-white/20" style={{ backgroundColor: sw.hex }} />
                {sw.name}
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function ProfilesView() {
  const { state, allThemes, saveProfile, applyProfile, deleteProfile } = useScreenForge();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Profiles"
        description="Snapshot your active theme, wallpaper, Aura Orb state, clock style, widget layout, and Focus Mode into one-click profiles."
      />

      <Panel>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            saveProfile(name, desc);
            setName('');
            setDesc('');
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Profile name (e.g. Night Coding)"
            className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs text-[var(--sf-text)]"
          />
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description"
            className="min-w-[220px] flex-1 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs text-[var(--sf-text)]"
          />
          <Button size="sm" variant="primary" type="submit">
            <Plus className="h-3.5 w-3.5" /> Save Current State
          </Button>
        </form>
      </Panel>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {state.profiles.map((p) => {
          const active = state.activeProfileId === p.id;
          const themeName = allThemes.find((t) => t.id === p.themeId)?.name ?? p.themeId;
          return (
            <Panel key={p.id} className={`flex flex-col justify-between gap-4 ${active ? 'border-[var(--sf-accent)]' : ''}`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[var(--sf-text)]">{p.name}</h3>
                  {active && <span className="text-xs font-medium text-[var(--sf-accent)]"><Check className="inline h-3.5 w-3.5" /> Active</span>}
                </div>
                <p className="mt-1 text-xs text-[var(--sf-text-muted)]">{p.description}</p>
                <div className="mt-3 text-xs text-[var(--sf-text-muted)]">
                  {themeName} · Orb {p.orbEnabled ? 'On' : 'Off'} · Clock {p.clockStyle}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--sf-border)] pt-3">
                <Button size="sm" variant={active ? 'secondary' : 'primary'} onClick={() => applyProfile(p.id)}>
                  Activate
                </Button>
                {state.profiles.length > 1 && (
                  <button type="button" onClick={() => deleteProfile(p.id)} className="p-1.5 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer" aria-label={`Delete ${p.name}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

export function AutomationView() {
  const { state, allThemes, addAutomationRule, updateAutomationRule, deleteAutomationRule } = useScreenForge();
  const [name, setName] = useState('');
  const [time, setTime] = useState('20:00');
  const [action, setAction] = useState<AutomationActionType>('switch-theme');
  const [targetValue, setTargetValue] = useState('theme-aurora');
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const targetOptions = (() => {
    if (action === 'switch-theme') return allThemes.map((t) => ({ value: t.id, label: t.name }));
    if (action === 'switch-wallpaper') return state.wallpapers.map((w) => ({ value: w.id, label: w.name }));
    if (action === 'toggle-orb' || action === 'toggle-focus-mode') return [{ value: 'on', label: 'Enable' }, { value: 'off', label: 'Disable' }];
    if (action === 'switch-clock-style') return CLOCK_STYLE_LIBRARY.map((c) => ({ value: c.id, label: c.name }));
    if (action === 'activate-layout') return state.widgetLayouts.map((l) => ({ value: l.id, label: l.name }));
    return state.profiles.map((p) => ({ value: p.id, label: p.name }));
  })();

  const handleActionChange = (next: AutomationActionType) => {
    setAction(next);
    if (next === 'switch-theme') setTargetValue(allThemes[0]?.id ?? 'theme-aurora');
    else if (next === 'switch-wallpaper') setTargetValue(state.wallpapers[0]?.id ?? 'wp-ocean');
    else if (next === 'toggle-orb' || next === 'toggle-focus-mode') setTargetValue('on');
    else if (next === 'switch-clock-style') setTargetValue('minimal');
    else if (next === 'activate-layout') setTargetValue(state.widgetLayouts[0]?.id ?? 'layout-default');
    else setTargetValue(state.profiles[0]?.id ?? 'profile-studio');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Automation"
        description="Opt-in local schedules that switch themes, wallpapers, Aura Orb visibility, clock skins, layouts, or Focus Mode automatically."
      />

      <NoticeBanner title="Opt-In Local Scheduler">
        Every schedule starts disabled by default until you explicitly enable it. Rules evaluate locally without sending data anywhere.
      </NoticeBanner>

      <Panel>
        <h2 className="mb-3 font-display text-base font-semibold text-[var(--sf-text)]">Create Schedule Rule</h2>
        <form
          className="grid grid-cols-1 gap-3 md:grid-cols-12"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || days.length === 0) return;
            addAutomationRule({ name: name.trim(), enabled: true, time, days, action, targetValue });
            setName('');
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rule name"
            className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs text-[var(--sf-text)] md:col-span-3"
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 font-mono text-xs text-[var(--sf-text)] md:col-span-2"
          />
          <select
            value={action}
            onChange={(e) => handleActionChange(e.target.value as AutomationActionType)}
            className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs text-[var(--sf-text)] md:col-span-3"
          >
            <option value="switch-theme">Switch Theme</option>
            <option value="switch-wallpaper">Switch Wallpaper</option>
            <option value="toggle-orb">Toggle Aura Orb</option>
            <option value="switch-clock-style">Change Clock Skin</option>
            <option value="activate-layout">Activate Widget Layout</option>
            <option value="toggle-focus-mode">Toggle Focus Mode</option>
            <option value="switch-profile">Switch Profile</option>
          </select>
          <select
            value={targetValue}
            onChange={(e) => setTargetValue(e.target.value)}
            className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs text-[var(--sf-text)] md:col-span-2"
          >
            {targetOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <Button size="sm" variant="primary" type="submit" className="md:col-span-2">Add Rule</Button>
          <div className="flex flex-wrap items-center gap-1.5 md:col-span-12">
            {DAYS.map((label, idx) => {
              const active = days.includes(idx);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setDays((prev) => (prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort()))}
                  className={`rounded-md border px-2.5 py-1 text-xs cursor-pointer ${
                    active ? 'border-[var(--sf-accent)] bg-[var(--sf-accent-soft)] text-[var(--sf-text)]' : 'border-[var(--sf-border)] text-[var(--sf-text-muted)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </form>
      </Panel>

      <div className="space-y-3">
        {state.automationRules.map((rule) => (
          <Panel key={rule.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <div className="font-display text-sm font-semibold text-[var(--sf-text)]">{rule.name}</div>
              <div className="mt-0.5 text-xs text-[var(--sf-text-muted)]">
                <span className="font-mono tabular-nums">{rule.time}</span> · {rule.action.replace(/-/g, ' ')} → {rule.targetValue} · {rule.days.map((d) => DAYS[d]).join(', ')}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ToggleSwitch
                label={rule.enabled ? 'Enabled' : 'Paused'}
                checked={rule.enabled}
                onChange={(enabled) => updateAutomationRule(rule.id, { enabled })}
              />
              <button
                type="button"
                onClick={() => deleteAutomationRule(rule.id)}
                className="p-1.5 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                aria-label={`Delete ${rule.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

export function SettingsView() {
  const { state, updateSettings, toggleEmergencyHide, resetAllData } = useScreenForge();
  const [confirmReset, setConfirmReset] = useState(false);

  const exportBackup = () => {
    downloadTextFile('screenforge-backup.json', JSON.stringify(state, null, 2));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings"
        description="Safety recovery controls, startup options, global shortcuts, backups, and persistence preferences."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel className="space-y-2">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Reliability & Safe Mode</h2>
          <ToggleSwitch
            label="Safe Mode (Disable All Overlays)"
            description="Immediately pause Aura Orb, clocks, widgets, and dock without losing saved settings"
            checked={state.settings.safeMode}
            onChange={(safeMode) => updateSettings({ safeMode })}
          />
          <ToggleSwitch
            label="Hardware Acceleration"
            description="Applied on next restart in the Electron desktop app"
            checked={state.settings.hardwareAcceleration}
            onChange={(hardwareAcceleration) => updateSettings({ hardwareAcceleration })}
          />
          <ToggleSwitch
            label="Auto-Pause Effects on Battery"
            checked={state.settings.autoPauseOnBattery}
            onChange={(autoPauseOnBattery) => updateSettings({ autoPauseOnBattery })}
          />
          <ToggleSwitch
            label="Start With Windows"
            description="Registers ScreenForge login item inside Electron desktop builds"
            checked={state.settings.startWithWindows}
            onChange={(startWithWindows) => updateSettings({ startWithWindows })}
          />
          <ToggleSwitch
            label="Minimize to System Tray"
            description="Keep overlays running quietly when closing main window (Electron)"
            checked={state.settings.minimizeToTray}
            onChange={(minimizeToTray) => updateSettings({ minimizeToTray })}
          />
          <div className="pt-2">
            <Button size="sm" variant="danger" onClick={() => toggleEmergencyHide()}>
              <ShieldAlert className="h-3.5 w-3.5" />
              {state.emergencyHidden ? 'Restore Hidden Overlays' : 'Trigger Emergency Hide Now'}
            </Button>
          </div>
        </Panel>

        <Panel className="space-y-4">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Global Shortcuts & Backup</h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">Emergency Hide All Overlays</dt>
              <dd className="font-mono text-[var(--sf-text)]">{state.settings.emergencyHideShortcut}</dd>
            </div>
            <div className="flex justify-between border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">Show / Hide Aura Orb</dt>
              <dd className="font-mono text-[var(--sf-text)]">{state.settings.orbToggleShortcut}</dd>
            </div>
            <div className="flex justify-between border-b border-[var(--sf-border)] pb-2">
              <dt className="text-[var(--sf-text-muted)]">Toggle Quick Panel</dt>
              <dd className="font-mono text-[var(--sf-text)]">{state.settings.quickPanelShortcut}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--sf-text-muted)]">Telemetry & Tracking</dt>
              <dd className="font-medium text-emerald-400">Disabled (Local Only)</dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-2 border-t border-[var(--sf-border)] pt-4">
            <Button size="sm" variant="secondary" onClick={exportBackup}>
              <Download className="h-3.5 w-3.5" /> Export Backup JSON
            </Button>
            {!confirmReset ? (
              <Button size="sm" variant="danger" onClick={() => setConfirmReset(true)}>
                Reset Factory Defaults
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="danger" onClick={() => { resetAllData(); setConfirmReset(false); }}>
                  Confirm Reset
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function AboutView() {
  const caps = getRuntimeCapabilities();
  return (
    <div className="space-y-6">
      <SectionHeader
        title="About ScreenForge"
        description="Modular desktop customization suite built with React, TypeScript, Vite, Tailwind CSS, and Electron."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Architecture & Security Guarantees</h2>
          <ul className="space-y-2 text-xs text-[var(--sf-text-muted)] leading-relaxed">
            <li>• Electron renderer runs with contextIsolation enabled, nodeIntegration disabled, and sandboxed preload bridge.</li>
            <li>• All IPC messages and imported JSON theme files pass strict runtime schema validation — arbitrary scripts are never executed.</li>
            <li>• ScreenForge overlays use transparent frameless Electron windows rather than claiming to be native Windows WorkerW desktop wallpaper surfaces.</li>
            <li>• No telemetry or hidden tracking is embedded; Weather fetching occurs only when you enter a city using Open-Meteo.</li>
          </ul>
        </Panel>

        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Current Runtime Capabilities</h2>
          <dl className="space-y-2 text-xs">
            {[
              ['Electron Desktop Runtime', caps.isElectron ? 'Active' : 'Web Preview'],
              ['Transparent Desktop Overlay Windows', caps.realDesktopOverlay ? 'Available' : 'Requires Electron Build'],
              ['System-Wide Global Hotkeys', caps.globalHotkeys ? 'Available' : 'Window Focus Only'],
              ['Native CPU / GPU / Disk Telemetry', caps.systemCpuGpuDiskMetrics ? 'Available' : 'Requires Electron Build'],
              ['Web Battery Status API', caps.batteryApi ? 'Supported' : 'Not exposed'],
              ['Network Information API', caps.networkInfoApi ? 'Supported' : 'Not exposed'],
              ['Microphone Audio-Reactive FFT', caps.microphoneAudioApi ? 'Available (opt-in)' : 'Unavailable'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-[var(--sf-border)] pb-1.5 last:border-b-0">
                <dt className="text-[var(--sf-text-muted)]">{k}</dt>
                <dd className="font-medium text-[var(--sf-text)]">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  );
}
