/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Eye,
  EyeOff,
  Image,
  LayoutDashboard,
  LayoutGrid,
  Moon,
  Orbit,
  Palette,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useScreenForge } from '../services/store';
import type { NavSectionId, WidgetConfig } from '../types/screenforge';
import { AuraOrbCanvas } from './AuraOrbCanvas';
import { ClockRenderer } from './ClockRenderer';
import { LiveWallpaperCanvas } from './LiveWallpaperCanvas';
import { WidgetRenderer } from './WidgetRenderer';

const DOCK_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Orbit,
  Clock,
  LayoutGrid,
  Image,
  Palette,
  Moon,
  SlidersHorizontal,
};

function DraggableWidget({
  widget,
  onMove,
  onResize,
}: {
  widget: WidgetConfig;
  onMove: (xPct: number, yPct: number) => void;
  onResize: (w: number, h: number) => void;
}) {
  const dragRef = useRef<{ mode: 'move' | 'resize'; startX: number; startY: number; ox: number; oy: number } | null>(null);

  const onDown = (e: React.PointerEvent<HTMLDivElement>, mode: 'move' | 'resize') => {
    const tag = (e.target as HTMLElement).tagName;
    if (mode === 'move' && ['INPUT', 'BUTTON', 'TEXTAREA', 'SELECT', 'LABEL'].includes(tag)) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      ox: mode === 'move' ? widget.x : widget.width,
      oy: mode === 'move' ? widget.y : widget.height,
    };
  };

  const onMovePtr = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const parent = e.currentTarget.closest('[data-sf-stage="true"]') as HTMLElement | null;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (dragRef.current.mode === 'move') {
      const nx = Math.min(82, Math.max(0, dragRef.current.ox + (dx / Math.max(1, rect.width)) * 100));
      const ny = Math.min(78, Math.max(0, dragRef.current.oy + (dy / Math.max(1, rect.height)) * 100));
      onMove(Math.round(nx * 10) / 10, Math.round(ny * 10) / 10);
    } else {
      onResize(
        Math.min(460, Math.max(210, Math.round(dragRef.current.ox + dx))),
        Math.min(420, Math.max(150, Math.round(dragRef.current.oy + dy)))
      );
    }
  };

  return (
    <div
      className="absolute z-10 cursor-move"
      style={{
        left: `${widget.x}%`,
        top: `${widget.y}%`,
        width: widget.width,
        height: widget.height,
      }}
      onPointerDown={(e) => onDown(e, 'move')}
      onPointerMove={onMovePtr}
      onPointerUp={() => { dragRef.current = null; }}
    >
      <WidgetRenderer widget={widget} />
      <div
        title="Resize widget"
        onPointerDown={(e) => onDown(e, 'resize')}
        onPointerMove={onMovePtr}
        onPointerUp={() => { dragRef.current = null; }}
        className="absolute bottom-1.5 right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-br border-b-2 border-r-2 border-white/35 hover:border-sky-400"
      />
    </div>
  );
}

export function DesktopStageOverlay({
  heightClass = 'h-[480px]',
  showControlsBar = true,
}: {
  heightClass?: string;
  showControlsBar?: boolean;
}) {
  const {
    state,
    activeWallpaper,
    updateOrb,
    updateWidget,
    updateClock,
    updateWallpaperSettings,
  } = useScreenForge();

  const [batterySaverActive, setBatterySaverActive] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ charging: boolean; level: number }> };
    if (!state.wallpaperSettings.pauseOnBattery || !nav.getBattery) return;
    nav.getBattery()
      .then((bm) => setBatterySaverActive(!bm.charging && bm.level <= 0.3))
      .catch(() => undefined);
  }, [state.wallpaperSettings.pauseOnBattery]);

  const hidden = state.settings.safeMode || state.emergencyHidden;
  const focusActive = state.focusMode.active;
  const activeMonitor = state.monitors.find((m) => m.id === state.settings.activeMonitorId) ?? state.monitors[0];
  const assignedWpId = state.wallpaperSettings.perMonitorWallpaper[activeMonitor?.id ?? 'monitor-primary'];
  const stageWallpaper = state.wallpapers.find((w) => w.id === assignedWpId) ?? activeWallpaper;

  const displayFilter = [
    `brightness(${state.displayEnhancer.brightness}%)`,
    `contrast(${state.displayEnhancer.contrast}%)`,
    `saturate(${state.colorStudio.saturation}%)`,
    `hue-rotate(${state.colorStudio.hueShift}deg)`,
    state.colorStudio.grayscale ? 'grayscale(100%)' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const livePaused =
    hidden ||
    batterySaverActive ||
    (focusActive && state.focusMode.pauseLiveWallpaper) ||
    !state.wallpaperSettings.livePlaying;

  const visibleWidgets = hidden || (focusActive && state.focusMode.hideWidgets)
    ? []
    : state.widgets.filter((w) => w.enabled);
  const visibleClocks = hidden ? [] : state.clocks.filter((c) => c.enabled);
  const showOrb = !hidden && state.orb.enabled && state.orb.visible && !(focusActive && state.focusMode.hideOrb);

  return (
    <div className="overflow-hidden rounded-[var(--sf-radius)] border border-[var(--sf-border)] bg-[#090C12]">
      {showControlsBar && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0D111A] px-4 py-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span className="font-medium text-white">Interactive Desktop Preview</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-400">
              {activeMonitor?.label ?? 'Primary Display'} ({activeMonitor?.width}×{activeMonitor?.height})
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => updateOrb({ clickThrough: !state.orb.clickThrough })}
              className="text-slate-300 hover:text-white cursor-pointer"
            >
              Orb: {state.orb.clickThrough ? 'Click-through' : 'Interactive drag'}
            </button>
            <button
              type="button"
              onClick={() => updateWallpaperSettings({ livePlaying: !state.wallpaperSettings.livePlaying })}
              className="text-slate-300 hover:text-white cursor-pointer"
            >
              {state.wallpaperSettings.livePlaying ? 'Pause backdrop' : 'Play backdrop'}
            </button>
          </div>
        </div>
      )}

      <div
        data-sf-stage="true"
        className={`relative w-full overflow-hidden select-none ${heightClass}`}
        style={{ filter: displayFilter }}
      >
        <LiveWallpaperCanvas
          wallpaper={stageWallpaper}
          settings={state.wallpaperSettings}
          paused={livePaused}
        />

        {/* Display Enhancer night / blue-light / reading overlays */}
        {(state.displayEnhancer.nightMode || state.displayEnhancer.blueLightFilter > 0 || state.displayEnhancer.readingTint) && (
          <div
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              backgroundColor: 'rgba(255, 145, 50, 1)',
              opacity:
                Math.min(
                  0.45,
                  (state.displayEnhancer.nightMode ? state.displayEnhancer.nightModeWarmth * 0.004 : 0) +
                    state.displayEnhancer.blueLightFilter * 0.003 +
                    (state.displayEnhancer.readingTint ? 0.08 : 0)
                ),
              mixBlendMode: 'multiply',
            }}
          />
        )}

        {focusActive && state.focusMode.dimDesktop > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-20 bg-black"
            style={{ opacity: state.focusMode.dimDesktop / 100 }}
          />
        )}

        {state.displayEnhancer.vignette > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background: `radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,${state.displayEnhancer.vignette / 100}) 100%)`,
            }}
          />
        )}

        {/* Desktop Clocks */}
        {visibleClocks.map((clock) => (
          <div
            key={clock.id}
            className="absolute z-10 cursor-move"
            style={{ left: `${clock.x}%`, top: `${clock.y}%` }}
            onPointerDown={(e) => {
              const parent = e.currentTarget.closest('[data-sf-stage="true"]') as HTMLElement | null;
              if (!parent) return;
              const startX = e.clientX;
              const startY = e.clientY;
              const ox = clock.x;
              const oy = clock.y;
              const rect = parent.getBoundingClientRect();
              const onMove = (ev: PointerEvent) => {
                const nx = Math.min(82, Math.max(0, ox + ((ev.clientX - startX) / Math.max(1, rect.width)) * 100));
                const ny = Math.min(82, Math.max(0, oy + ((ev.clientY - startY) / Math.max(1, rect.height)) * 100));
                updateClock(clock.id, { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 });
              };
              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
              };
              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
            }}
          >
            <ClockRenderer clock={clock} previewCompact />
          </div>
        ))}

        {/* Desktop Widgets */}
        {visibleWidgets.map((w) => (
          <DraggableWidget
            key={w.id}
            widget={w}
            onMove={(x, y) => updateWidget(w.id, { x, y })}
            onResize={(width, height) => updateWidget(w.id, { width, height })}
          />
        ))}

        {/* Signature Aura Orb */}
        {showOrb && (
          <div
            className="absolute z-30"
            style={{
              left: `${state.orb.x}%`,
              top: `${state.orb.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <AuraOrbCanvas
              config={state.orb}
              animation={state.animation}
              interactive
              onPositionChange={(x, y) => updateOrb({ x, y })}
            />
          </div>
        )}

        {hidden && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-sm">
            <div className="rounded-xl border border-white/15 bg-slate-950/90 px-5 py-3 text-center text-sm text-white">
              <div className="font-display font-medium">
                {state.settings.safeMode ? 'Safe Mode Active' : 'Overlays Hidden'}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                {state.settings.safeMode
                  ? 'Disable Safe Mode in Settings to resume Aura Orb and desktop widgets.'
                  : 'Press Ctrl+Shift+H or click Restore Overlays in the top bar.'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function FloatingDesktopDock() {
  const { state, setSection, updateFocusMode, updateQuickPanel } = useScreenForge();
  if (!state.dock.enabled || state.settings.safeMode || state.emergencyHidden) return null;
  if (state.focusMode.active && state.focusMode.hideDock) return null;

  const sizeClass =
    state.dock.size === 'compact' ? 'h-9 w-9' : state.dock.size === 'large' ? 'h-12 w-12' : 'h-10 w-10';
  const skinClass =
    state.dock.skin === 'solid'
      ? 'bg-[#121620] border-white/12'
      : state.dock.skin === 'minimal'
        ? 'bg-black/45 border-white/10'
        : state.dock.skin === 'accent'
          ? 'bg-sky-950/75 border-sky-400/35'
          : 'bg-[#0F1420]/75 border-white/15 backdrop-blur-xl';

  const posClass =
    state.dock.position === 'left'
      ? 'left-3 top-1/2 -translate-y-1/2 flex-col'
      : state.dock.position === 'right'
        ? 'right-3 top-1/2 -translate-y-1/2 flex-col'
        : 'bottom-4 left-1/2 -translate-x-1/2 flex-row';

  const handleItem = (kind: string, target: string) => {
    if (kind === 'section') {
      setSection(target as NavSectionId);
    } else if (target === 'toggle-focus') {
      updateFocusMode({ active: !state.focusMode.active });
    } else if (target === 'toggle-quick-panel') {
      updateQuickPanel({ open: !state.quickPanel.open });
    }
  };

  return (
    <div
      className={`fixed z-40 flex items-center gap-1.5 rounded-2xl border p-1.5 shadow-2xl transition-opacity duration-200 ${
        state.dock.autoHide ? 'opacity-25 hover:opacity-100' : ''
      } ${skinClass} ${posClass}`}
      style={{ opacity: state.dock.autoHide ? undefined : state.dock.opacity }}
      aria-label="ScreenForge floating dock"
    >
      {state.dock.items.map((item) => {
        const Icon = DOCK_ICONS[item.icon] ?? LayoutGrid;
        const active = item.kind === 'section' && state.activeSection === item.target;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleItem(item.kind, item.target)}
            title={item.label}
            aria-label={item.label}
            className={`${sizeClass} flex items-center justify-center rounded-xl transition-transform duration-150 cursor-pointer ${
              state.dock.hoverZoom ? 'hover:-translate-y-0.5 hover:scale-110' : ''
            } ${
              active
                ? 'bg-[var(--sf-accent)] text-slate-950'
                : 'text-slate-200 hover:bg-white/12'
            }`}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}

export function FloatingQuickPanel() {
  const {
    state,
    activeWallpaper,
    updateQuickPanel,
    updateDisplayEnhancer,
    updateFocusMode,
    updateOrb,
    updateWidget,
    applyProfile,
    setActiveWallpaper,
    toggleEmergencyHide,
  } = useScreenForge();

  const [clockText, setClockText] = useState(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  useEffect(() => {
    if (!state.quickPanel.open) return;
    const id = window.setInterval(() => {
      setClockText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 10_000);
    return () => window.clearInterval(id);
  }, [state.quickPanel.open]);

  if (!state.quickPanel.open) return null;

  const anyWidgetOn = state.widgets.some((w) => w.enabled);

  return (
    <aside className="fixed right-4 top-16 z-50 w-72 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)]/95 p-4 shadow-2xl backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between border-b border-[var(--sf-border)] pb-2">
        <div>
          <div className="font-display text-sm font-semibold text-[var(--sf-text)]">Quick Panel</div>
          {state.quickPanel.showClock && (
            <div className="font-mono text-xs tabular-nums text-[var(--sf-text-muted)]">{clockText}</div>
          )}
        </div>
        <button
          type="button"
          onClick={() => updateQuickPanel({ open: false })}
          className="rounded-lg p-1 text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)] hover:text-[var(--sf-text)] cursor-pointer"
          aria-label="Close Quick Panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3 text-xs">
        {state.quickPanel.showBrightness && (
          <label className="block">
            <div className="mb-1 flex justify-between text-[var(--sf-text-muted)]">
              <span>Stage Brightness</span>
              <span className="font-mono tabular-nums">{state.displayEnhancer.brightness}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={135}
              value={state.displayEnhancer.brightness}
              onChange={(e) => updateDisplayEnhancer({ brightness: Number(e.target.value) })}
              className="sf-slider w-full"
            />
          </label>
        )}

        <div className="grid grid-cols-2 gap-2">
          {state.quickPanel.showNightMode && (
            <button
              type="button"
              onClick={() => updateDisplayEnhancer({ nightMode: !state.displayEnhancer.nightMode })}
              className={`rounded-lg border px-2.5 py-2 text-left font-medium cursor-pointer ${
                state.displayEnhancer.nightMode
                  ? 'border-sky-400/50 bg-sky-400/15 text-[var(--sf-text)]'
                  : 'border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] text-[var(--sf-text-muted)]'
              }`}
            >
              Night Mode: {state.displayEnhancer.nightMode ? 'On' : 'Off'}
            </button>
          )}
          {state.quickPanel.showFocusMode && (
            <button
              type="button"
              onClick={() => updateFocusMode({ active: !state.focusMode.active })}
              className={`rounded-lg border px-2.5 py-2 text-left font-medium cursor-pointer ${
                state.focusMode.active
                  ? 'border-sky-400/50 bg-sky-400/15 text-[var(--sf-text)]'
                  : 'border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] text-[var(--sf-text-muted)]'
              }`}
            >
              Focus: {state.focusMode.active ? 'On' : 'Off'}
            </button>
          )}
          {state.quickPanel.showOrbControls && (
            <button
              type="button"
              onClick={() => updateOrb({ visible: !state.orb.visible })}
              className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-2.5 py-2 text-left font-medium text-[var(--sf-text)] cursor-pointer"
            >
              Orb: {state.orb.visible ? 'Shown' : 'Hidden'}
            </button>
          )}
          {state.quickPanel.showWidgetToggle && (
            <button
              type="button"
              onClick={() => state.widgets.slice(0, 3).forEach((w) => updateWidget(w.id, { enabled: !anyWidgetOn }))}
              className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-2.5 py-2 text-left font-medium text-[var(--sf-text)] cursor-pointer"
            >
              Widgets: {anyWidgetOn ? 'Hide' : 'Show'}
            </button>
          )}
        </div>

        {state.quickPanel.showWallpaperSwitch && (
          <div>
            <div className="mb-1 text-[var(--sf-text-muted)]">Backdrop</div>
            <select
              value={activeWallpaper.id}
              onChange={(e) => setActiveWallpaper(e.target.value)}
              className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--sf-text)]"
            >
              {state.wallpapers.map((wp) => (
                <option key={wp.id} value={wp.id}>{wp.name}</option>
              ))}
            </select>
          </div>
        )}

        {state.quickPanel.showProfileSwitch && (
          <div>
            <div className="mb-1 text-[var(--sf-text-muted)]">Profile</div>
            <div className="flex flex-wrap gap-1.5">
              {state.profiles.slice(0, 3).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyProfile(p.id)}
                  className={`rounded-md border px-2 py-1 text-[11px] cursor-pointer ${
                    state.activeProfileId === p.id
                      ? 'border-sky-400 bg-sky-400/15 text-[var(--sf-text)]'
                      : 'border-[var(--sf-border)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => toggleEmergencyHide()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 py-2 font-medium text-rose-400 hover:bg-rose-500/20 cursor-pointer"
        >
          {state.emergencyHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {state.emergencyHidden ? 'Restore All Overlays' : 'Emergency Hide Overlays'}
        </button>
      </div>
    </aside>
  );
}
