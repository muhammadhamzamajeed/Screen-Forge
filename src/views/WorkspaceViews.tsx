/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Monitor, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { DesktopStageOverlay } from '../components/DesktopStageOverlay';
import { Button, NoticeBanner, Panel, SectionHeader, SelectField, SliderField, ToggleSwitch } from '../components/ui';
import { ORB_ANIMATION_LIBRARY } from '../data/presets';
import { useScreenForge } from '../services/store';
import type { DockItem } from '../types/screenforge';

export function DisplayEnhancerView() {
  const { state, updateDisplayEnhancer } = useScreenForge();
  const d = state.displayEnhancer;

  const reset = () =>
    updateDisplayEnhancer({
      brightness: 100,
      contrast: 100,
      sharpness: 0,
      gamma: 1,
      blueLightFilter: 0,
      nightMode: false,
      nightModeWarmth: 35,
      vignette: 0,
      readingTint: false,
    });

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Display Enhancer"
        description="Tune visual brightness, contrast, blue-light warmth, night mode, and reading comfort filters live across the desktop stage."
        actions={
          <Button size="sm" variant="secondary" onClick={reset}>
            Reset Calibration
          </Button>
        }
      />

      <NoticeBanner title="Display Hardware Limitation">
        In the web preview, these controls adjust the live ScreenForge stage using GPU filters. True monitor hardware DDC/CI backlight brightness requires a native Windows helper DLL outside standard Electron APIs.
      </NoticeBanner>

      <DesktopStageOverlay heightClass="h-[360px]" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel className="space-y-2">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Luminance & Tone</h2>
          <SliderField label="Brightness" value={d.brightness} min={50} max={140} unit="%" onChange={(brightness) => updateDisplayEnhancer({ brightness })} />
          <SliderField label="Contrast" value={d.contrast} min={60} max={145} unit="%" onChange={(contrast) => updateDisplayEnhancer({ contrast })} />
          <SliderField label="Gamma Curve (Preview)" value={d.gamma} min={0.6} max={1.8} step={0.05} onChange={(gamma) => updateDisplayEnhancer({ gamma })} />
          <SliderField label="Vignette Focus" value={d.vignette} min={0} max={60} unit="%" onChange={(vignette) => updateDisplayEnhancer({ vignette })} />
        </Panel>

        <Panel className="space-y-2">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Eye Comfort & Night Mode</h2>
          <ToggleSwitch label="Night Mode" description="Apply warm evening color balance to reduce glare" checked={d.nightMode} onChange={(nightMode) => updateDisplayEnhancer({ nightMode })} />
          <SliderField label="Night Mode Warmth" value={d.nightModeWarmth} min={10} max={80} unit="%" onChange={(nightModeWarmth) => updateDisplayEnhancer({ nightModeWarmth })} />
          <SliderField label="Blue-Light Filter" value={d.blueLightFilter} min={0} max={80} unit="%" onChange={(blueLightFilter) => updateDisplayEnhancer({ blueLightFilter })} />
          <ToggleSwitch label="Paper Reading Tint" description="Gentle low-contrast amber wash for long text sessions" checked={d.readingTint} onChange={(readingTint) => updateDisplayEnhancer({ readingTint })} />
        </Panel>
      </div>
    </div>
  );
}

export function ColorStudioView() {
  const { state, updateColorStudio, updateOrb } = useScreenForge();
  const c = state.colorStudio;
  const [palName, setPalName] = useState('');

  const addPalette = (e: React.FormEvent) => {
    e.preventDefault();
    if (!palName.trim()) return;
    updateColorStudio({
      savedPalettes: [
        { id: `pal-${Date.now().toString(36)}`, name: palName.trim(), colors: [...state.orb.colors] },
        ...c.savedPalettes,
      ],
    });
    setPalName('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Color Studio"
        description="Fine-tune saturation, hue shift, grayscale focus, and save reusable color palettes directly from your Aura Orb."
        actions={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => updateColorStudio({ saturation: 100, temperature: 0, tint: 0, hueShift: 0, grayscale: false, colorBlindSimulation: 'none' })}
          >
            Reset Color
          </Button>
        }
      />

      <DesktopStageOverlay heightClass="h-[340px]" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel className="space-y-2">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Color Grading</h2>
          <SliderField label="Saturation" value={c.saturation} min={0} max={200} unit="%" onChange={(saturation) => updateColorStudio({ saturation })} />
          <SliderField label="Hue Shift" value={c.hueShift} min={-180} max={180} unit="°" onChange={(hueShift) => updateColorStudio({ hueShift })} />
          <ToggleSwitch label="Grayscale Mode" description="Switch stage to calm monochrome for distraction-free work" checked={c.grayscale} onChange={(grayscale) => updateColorStudio({ grayscale })} />
          <SelectField
            label="Accessibility Preview Profile"
            value={c.colorBlindSimulation}
            options={[
              { value: 'none', label: 'Standard Vision' },
              { value: 'protanopia', label: 'Protanopia check' },
              { value: 'deuteranopia', label: 'Deuteranopia check' },
              { value: 'tritanopia', label: 'Tritanopia check' },
            ]}
            onChange={(colorBlindSimulation) => updateColorStudio({ colorBlindSimulation })}
          />
        </Panel>

        <Panel className="space-y-4">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Saved Palettes</h2>
          <form onSubmit={addPalette} className="flex gap-2">
            <input
              value={palName}
              onChange={(e) => setPalName(e.target.value)}
              placeholder="Save current orb colors as..."
              className="flex-1 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs text-[var(--sf-text)]"
            />
            <Button size="sm" variant="primary" type="submit">Save</Button>
          </form>
          <div className="space-y-2">
            {c.savedPalettes.map((pal) => (
              <div key={pal.id} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] p-3">
                <div>
                  <div className="text-sm font-medium text-[var(--sf-text)]">{pal.name}</div>
                  <div className="mt-1.5 flex gap-1.5">
                    {pal.colors.map((hex) => (
                      <span key={hex} className="h-4 w-8 rounded border border-white/10" style={{ backgroundColor: hex }} title={hex} />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => updateOrb({ colors: [...pal.colors] }, `Applied palette "${pal.name}" to Aura Orb.`)}>
                    Apply to Orb
                  </Button>
                  <button
                    type="button"
                    onClick={() => updateColorStudio({ savedPalettes: c.savedPalettes.filter((p) => p.id !== pal.id) })}
                    className="p-1 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function DesktopCustomizerView() {
  const { state, allThemes, applyTheme, updateOrb, updateClock, updateDock, setSection } = useScreenForge();
  const primaryClock = state.clocks[0];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Desktop Customizer"
        description="Unified staging workspace to tune wallpaper, Aura Orb, clock placement, theme, and floating dock in one place."
      />

      <DesktopStageOverlay heightClass="h-[460px]" />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Panel className="space-y-2 p-4">
          <div className="text-xs font-medium text-[var(--sf-text-muted)]">Theme Skin</div>
          <select
            value={state.activeThemeId}
            onChange={(e) => applyTheme(e.target.value)}
            className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-2.5 py-2 text-xs text-[var(--sf-text)]"
          >
            {allThemes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button type="button" onClick={() => setSection('skin-gallery')} className="text-xs text-[var(--sf-accent)] hover:underline cursor-pointer">
            Open full gallery
          </button>
        </Panel>

        <Panel className="space-y-2 p-4">
          <div className="text-xs font-medium text-[var(--sf-text-muted)]">Orb Animation</div>
          <select
            value={state.orb.animation}
            onChange={(e) => updateOrb({ animation: e.target.value as typeof state.orb.animation })}
            className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-2.5 py-2 text-xs text-[var(--sf-text)]"
          >
            {ORB_ANIMATION_LIBRARY.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <ToggleSwitch label="Orb Visible" checked={state.orb.visible} onChange={(visible) => updateOrb({ visible })} />
        </Panel>

        <Panel className="space-y-2 p-4">
          <div className="text-xs font-medium text-[var(--sf-text-muted)]">Primary Clock</div>
          {primaryClock && (
            <ToggleSwitch
              label="Clock Visible"
              checked={primaryClock.enabled}
              onChange={(enabled) => updateClock(primaryClock.id, { enabled })}
            />
          )}
          <button type="button" onClick={() => setSection('clock-studio')} className="text-xs text-[var(--sf-accent)] hover:underline cursor-pointer">
            Customize clock skin
          </button>
        </Panel>

        <Panel className="space-y-2 p-4">
          <div className="text-xs font-medium text-[var(--sf-text-muted)]">Floating Dock</div>
          <ToggleSwitch
            label="Dock Visible"
            checked={state.dock.enabled}
            onChange={(enabled) => updateDock({ enabled })}
          />
          <button type="button" onClick={() => setSection('desktop-dock')} className="text-xs text-[var(--sf-accent)] hover:underline cursor-pointer">
            Configure dock items
          </button>
        </Panel>
      </div>
    </div>
  );
}

export function DesktopDockView() {
  const { state, updateDock, updateQuickPanel } = useScreenForge();
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState('dashboard');

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    const item: DockItem = {
      id: `dock-${Date.now().toString(36)}`,
      label: label.trim(),
      kind: 'section',
      target,
      icon: 'LayoutGrid',
      favorite: false,
    };
    updateDock({ items: [...state.dock.items, item] });
    setLabel('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Desktop Dock & Quick Panel"
        description="Configure the optional floating dock without replacing or interfering with the Windows taskbar."
        actions={
          <Button size="sm" variant="primary" onClick={() => updateQuickPanel({ open: !state.quickPanel.open })}>
            {state.quickPanel.open ? 'Close Quick Panel' : 'Open Quick Panel'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Dock Appearance</h2>
          <ToggleSwitch label="Enable Floating Dock" checked={state.dock.enabled} onChange={(enabled) => updateDock({ enabled })} />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Position"
              value={state.dock.position}
              options={[
                { value: 'bottom', label: 'Bottom center' },
                { value: 'left', label: 'Left edge' },
                { value: 'right', label: 'Right edge' },
              ]}
              onChange={(position) => updateDock({ position })}
            />
            <SelectField
              label="Icon Size"
              value={state.dock.size}
              options={[
                { value: 'compact', label: 'Compact' },
                { value: 'medium', label: 'Medium' },
                { value: 'large', label: 'Large' },
              ]}
              onChange={(size) => updateDock({ size })}
            />
            <SelectField
              label="Dock Skin"
              value={state.dock.skin}
              options={[
                { value: 'glass', label: 'Frosted Glass' },
                { value: 'solid', label: 'Solid Slate' },
                { value: 'minimal', label: 'Minimal Dark' },
                { value: 'accent', label: 'Tinted Accent' },
              ]}
              onChange={(skin) => updateDock({ skin })}
            />
            <SliderField label="Opacity" value={state.dock.opacity} min={0.3} max={1} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => updateDock({ opacity })} />
          </div>
          <ToggleSwitch label="Hover Zoom Animation" checked={state.dock.hoverZoom} onChange={(hoverZoom) => updateDock({ hoverZoom })} />
          <ToggleSwitch label="Auto-Hide (Fade Until Hover)" checked={state.dock.autoHide} onChange={(autoHide) => updateDock({ autoHide })} />
        </Panel>

        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Quick Panel Modules</h2>
          <div className="divide-y divide-[var(--sf-border)]">
            <ToggleSwitch label="Show Clock" checked={state.quickPanel.showClock} onChange={(showClock) => updateQuickPanel({ showClock })} />
            <ToggleSwitch label="Brightness Control" checked={state.quickPanel.showBrightness} onChange={(showBrightness) => updateQuickPanel({ showBrightness })} />
            <ToggleSwitch label="Night Mode Toggle" checked={state.quickPanel.showNightMode} onChange={(showNightMode) => updateQuickPanel({ showNightMode })} />
            <ToggleSwitch label="Focus Mode Toggle" checked={state.quickPanel.showFocusMode} onChange={(showFocusMode) => updateQuickPanel({ showFocusMode })} />
            <ToggleSwitch label="Wallpaper Switcher" checked={state.quickPanel.showWallpaperSwitch} onChange={(showWallpaperSwitch) => updateQuickPanel({ showWallpaperSwitch })} />
            <ToggleSwitch label="Orb Controls" checked={state.quickPanel.showOrbControls} onChange={(showOrbControls) => updateQuickPanel({ showOrbControls })} />
            <ToggleSwitch label="Widget Visibility" checked={state.quickPanel.showWidgetToggle} onChange={(showWidgetToggle) => updateQuickPanel({ showWidgetToggle })} />
            <ToggleSwitch label="Profile Switcher" checked={state.quickPanel.showProfileSwitch} onChange={(showProfileSwitch) => updateQuickPanel({ showProfileSwitch })} />
          </div>
        </Panel>
      </div>

      <Panel className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Dock Shortcuts ({state.dock.items.length})</h2>
        <form onSubmit={addItem} className="flex flex-wrap gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Shortcut label"
            className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-1.5 text-xs text-[var(--sf-text)]"
          />
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-1.5 text-xs text-[var(--sf-text)]"
          >
            <option value="dashboard">Dashboard</option>
            <option value="aura-orb">Aura Orb Studio</option>
            <option value="clock-studio">Clock Studio</option>
            <option value="widget-center">Widget Center</option>
            <option value="wallpaper-studio">Wallpaper Studio</option>
            <option value="skin-gallery">Skin Gallery</option>
            <option value="settings">Settings</option>
          </select>
          <Button size="sm" variant="primary" type="submit">
            <Plus className="h-3.5 w-3.5" /> Add Shortcut
          </Button>
        </form>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {state.dock.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs">
              <div>
                <div className="font-medium text-[var(--sf-text)]">{item.label}</div>
                <div className="text-[var(--sf-text-muted)]">{item.target}</div>
              </div>
              <button
                type="button"
                onClick={() => updateDock({ items: state.dock.items.filter((i) => i.id !== item.id) })}
                className="p-1 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                aria-label={`Remove ${item.label}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export function MultiMonitorView() {
  const {
    state,
    refreshMonitors,
    addVirtualMonitor,
    toggleMonitorConnected,
    removeVirtualMonitor,
    updateSettings,
    setActiveWallpaper,
    updateOrb,
  } = useScreenForge();

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Multi-Monitor"
        description="Inspect connected displays, assign per-monitor wallpapers and Aura Orb targets, and safely recover layouts when displays disconnect."
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={refreshMonitors}>
              <RefreshCw className="h-3.5 w-3.5" /> Detect Displays
            </Button>
            <Button size="sm" variant="primary" onClick={addVirtualMonitor}>
              <Plus className="h-3.5 w-3.5" /> Add Layout Slot
            </Button>
          </>
        }
      />

      <NoticeBanner title="Multi-Monitor Detection">
        Windows Electron automatically detects every physical display using screen.getAllDisplays() with live DPI scale factors and hot-plug recovery. In this browser preview, your active screen is detected and you can add layout slots to test disconnect/reconnect fallback logic.
      </NoticeBanner>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {state.monitors.map((mon) => {
          const isActive = state.settings.activeMonitorId === mon.id;
          const assignedWp = state.wallpaperSettings.perMonitorWallpaper[mon.id] ?? state.wallpaperSettings.activeWallpaperId;
          return (
            <Panel key={mon.id} className={`space-y-3 ${isActive ? 'border-[var(--sf-accent)]' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Monitor className="h-5 w-5 text-[var(--sf-accent)]" />
                  <div>
                    <div className="font-display text-sm font-semibold text-[var(--sf-text)]">{mon.label}</div>
                    <div className="font-mono text-xs tabular-nums text-[var(--sf-text-muted)]">
                      {mon.width}×{mon.height} · Scale {mon.scaleFactor}× · {mon.primary ? 'Primary' : 'Secondary'} · {mon.connected ? 'Connected' : 'Disconnected'}
                    </div>
                  </div>
                </div>
                <Button size="sm" variant={isActive ? 'primary' : 'secondary'} disabled={!mon.connected} onClick={() => updateSettings({ activeMonitorId: mon.id })}>
                  {isActive ? 'Active Stage' : 'Preview'}
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectField
                  label="Assigned Wallpaper"
                  value={assignedWp}
                  options={state.wallpapers.map((w) => ({ value: w.id, label: w.name }))}
                  onChange={(wpId) => setActiveWallpaper(wpId, mon.id)}
                />
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!mon.connected}
                    onClick={() => updateOrb({ monitorId: mon.id }, `Moved Aura Orb target to ${mon.label}.`)}
                  >
                    {state.orb.monitorId === mon.id ? 'Orb Assigned Here' : 'Assign Aura Orb'}
                  </Button>
                </div>
              </div>

              {!mon.primary && (
                <div className="flex items-center justify-between border-t border-[var(--sf-border)] pt-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleMonitorConnected(mon.id)}
                    className="text-[var(--sf-accent)] hover:underline cursor-pointer"
                  >
                    {mon.connected ? 'Simulate Disconnect (Test Fallback)' : 'Reconnect Display'}
                  </button>
                  {mon.source === 'virtual-layout' && (
                    <button
                      type="button"
                      onClick={() => removeVirtualMonitor(mon.id)}
                      className="text-rose-400 hover:underline cursor-pointer"
                    >
                      Remove Slot
                    </button>
                  )}
                </div>
              )}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
