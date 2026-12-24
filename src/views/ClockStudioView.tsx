/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ClockRenderer } from '../components/ClockRenderer';
import { Button, Panel, SectionHeader, SelectField, SliderField, ToggleSwitch } from '../components/ui';
import { CLOCK_STYLE_LIBRARY, TIMEZONE_OPTIONS } from '../data/presets';
import { useScreenForge } from '../services/store';
import type { ClockConfig, ClockStyleId } from '../types/screenforge';

export function ClockStudioView() {
  const { state, addClock, updateClock, deleteClock } = useScreenForge();
  const [selectedId, setSelectedId] = useState<string>(state.clocks[0]?.id ?? '');
  const activeClock = state.clocks.find((c) => c.id === selectedId) ?? state.clocks[0];

  if (!activeClock) return null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Clock Studio"
        description="Design desktop clocks across 11 visual styles, configure multiple world clocks simultaneously, and fine-tune typography and glow."
        actions={
          <Button variant="primary" size="sm" onClick={() => addClock('floating-oval', 'Europe/London')}>
            <Plus className="h-3.5 w-3.5" /> Add World Clock
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Preview + Clock list */}
        <div className="space-y-4 xl:col-span-7">
          <Panel className="flex min-h-[280px] flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#141C2E_0%,#080B11_100%)]">
            <ClockRenderer clock={activeClock} />
          </Panel>

          <Panel>
            <h2 className="mb-3 font-display text-base font-semibold text-[var(--sf-text)]">
              Active Clocks ({state.clocks.length})
            </h2>
            <div className="space-y-2">
              {state.clocks.map((clock) => {
                const isSelected = clock.id === activeClock.id;
                return (
                  <div
                    key={clock.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 ${
                      isSelected
                        ? 'border-[var(--sf-accent)] bg-[var(--sf-accent-soft)]'
                        : 'border-[var(--sf-border)] bg-[var(--sf-surface-elevated)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(clock.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="font-medium text-sm text-[var(--sf-text)]">{clock.name}</div>
                      <div className="text-xs text-[var(--sf-text-muted)]">
                        {CLOCK_STYLE_LIBRARY.find((s) => s.id === clock.style)?.name} · {clock.timezone}
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={clock.enabled ? 'secondary' : 'ghost'}
                        onClick={() => updateClock(clock.id, { enabled: !clock.enabled })}
                      >
                        {clock.enabled ? 'Visible' : 'Hidden'}
                      </Button>
                      {state.clocks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteClock(clock.id)}
                          className="p-1.5 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                          aria-label={`Delete ${clock.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        {/* Dedicated Skin Editor */}
        <Panel className="space-y-3 xl:col-span-5">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Clock Skin Editor</h2>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[var(--sf-text-muted)]">Clock Label</span>
            <input
              value={activeClock.name}
              onChange={(e) => updateClock(activeClock.id, { name: e.target.value })}
              className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-sm text-[var(--sf-text)]"
            />
          </label>

          <SelectField
            label="Time Zone"
            value={activeClock.timezone}
            options={Array.from(new Set([activeClock.timezone, ...TIMEZONE_OPTIONS])).map((tz) => ({ value: tz, label: tz }))}
            onChange={(timezone) => updateClock(activeClock.id, { timezone })}
          />

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Font Family"
              value={activeClock.fontFamily}
              options={[
                { value: 'Outfit', label: 'Outfit' },
                { value: 'DM Sans', label: 'DM Sans' },
                { value: 'JetBrains Mono', label: 'JetBrains Mono' },
                { value: 'Georgia', label: 'Georgia Serif' },
                { value: 'System', label: 'System Sans' },
              ]}
              onChange={(fontFamily) => updateClock(activeClock.id, { fontFamily: fontFamily as ClockConfig['fontFamily'] })}
            />
            <SelectField
              label="Weight"
              value={String(activeClock.fontWeight)}
              options={[
                { value: '400', label: 'Regular (400)' },
                { value: '500', label: 'Medium (500)' },
                { value: '600', label: 'SemiBold (600)' },
                { value: '700', label: 'Bold (700)' },
              ]}
              onChange={(v) => updateClock(activeClock.id, { fontWeight: Number(v) as ClockConfig['fontWeight'] })}
            />
          </div>

          <div className="grid grid-cols-2 gap-x-4">
            <SliderField label="Font Size" value={activeClock.fontSize} min={18} max={96} unit=" px" onChange={(fontSize) => updateClock(activeClock.id, { fontSize })} />
            <SliderField label="Scale" value={activeClock.scale} min={0.6} max={1.6} step={0.05} formatValue={(v) => `${v.toFixed(2)}×`} onChange={(scale) => updateClock(activeClock.id, { scale })} />
            <SliderField label="Opacity" value={activeClock.opacity} min={0.2} max={1} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => updateClock(activeClock.id, { opacity })} />
            <SliderField label="Glow" value={activeClock.glowIntensity} min={0} max={1} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(glowIntensity) => updateClock(activeClock.id, { glowIntensity })} />
            <SliderField label="Position X" value={activeClock.x} min={0} max={82} unit="%" onChange={(x) => updateClock(activeClock.id, { x })} />
            <SliderField label="Position Y" value={activeClock.y} min={0} max={82} unit="%" onChange={(y) => updateClock(activeClock.id, { y })} />
          </div>

          <div className="flex flex-wrap items-center gap-4 py-1">
            <label className="flex items-center gap-2 text-xs text-[var(--sf-text-muted)]">
              <input type="color" value={activeClock.color} onChange={(e) => updateClock(activeClock.id, { color: e.target.value })} className="h-7 w-9 rounded bg-transparent cursor-pointer" />
              Primary Color
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--sf-text-muted)]">
              <input type="color" value={activeClock.gradientEnd} onChange={(e) => updateClock(activeClock.id, { gradientEnd: e.target.value })} className="h-7 w-9 rounded bg-transparent cursor-pointer" />
              Gradient End
            </label>
          </div>

          <div className="divide-y divide-[var(--sf-border)]">
            <ToggleSwitch label="24-Hour Format" checked={activeClock.format24h} onChange={(format24h) => updateClock(activeClock.id, { format24h })} />
            <ToggleSwitch label="Show Seconds" checked={activeClock.showSeconds} onChange={(showSeconds) => updateClock(activeClock.id, { showSeconds })} />
            <ToggleSwitch label="Gradient Numerals" checked={activeClock.gradientEnabled} onChange={(gradientEnabled) => updateClock(activeClock.id, { gradientEnabled })} />
            <ToggleSwitch label="Show Date" checked={activeClock.showDate} onChange={(showDate) => updateClock(activeClock.id, { showDate })} />
            <ToggleSwitch label="Day of Week" checked={activeClock.showDayOfWeek} onChange={(showDayOfWeek) => updateClock(activeClock.id, { showDayOfWeek })} />
            <ToggleSwitch label="Month & Year" checked={activeClock.showMonthYear} onChange={(showMonthYear) => updateClock(activeClock.id, { showMonthYear })} />
          </div>
        </Panel>
      </div>

      {/* Style Gallery */}
      <Panel>
        <h2 className="mb-4 font-display text-base font-semibold text-[var(--sf-text)]">Clock Styles (11 Designs)</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {CLOCK_STYLE_LIBRARY.map((style) => {
            const active = activeClock.style === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => updateClock(activeClock.id, { style: style.id as ClockStyleId })}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--sf-accent)] bg-[var(--sf-accent-soft)]'
                    : 'border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] hover:border-sky-400/35'
                }`}
              >
                <div className="font-display text-sm font-medium text-[var(--sf-text)]">{style.name}</div>
                <p className="mt-1 text-xs text-[var(--sf-text-muted)]">{style.description}</p>
              </button>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
