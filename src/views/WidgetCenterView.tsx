/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { DesktopStageOverlay } from '../components/DesktopStageOverlay';
import { Button, Panel, SectionHeader, SelectField, SliderField, ToggleSwitch } from '../components/ui';
import { WIDGET_CATALOG } from '../data/presets';
import { useScreenForge } from '../services/store';

export function WidgetCenterView() {
  const {
    state,
    addWidget,
    updateWidget,
    deleteWidget,
    saveWidgetLayout,
    applyWidgetLayout,
    deleteWidgetLayout,
    restoreDefaultWidgets,
  } = useScreenForge();

  const [selectedId, setSelectedId] = useState<string>(state.widgets[0]?.id ?? '');
  const [layoutName, setLayoutName] = useState('');

  const selected = state.widgets.find((w) => w.id === selectedId) ?? state.widgets[0];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Widget Center"
        description="Manage 10 interactive desktop widgets. Drag directly on the stage to reposition, pull the bottom-right corner to resize, and save named layouts."
        actions={
          <Button variant="secondary" size="sm" onClick={restoreDefaultWidgets}>
            <RotateCcw className="h-3.5 w-3.5" /> Restore Default Layout
          </Button>
        }
      />

      <DesktopStageOverlay heightClass="h-[440px]" />

      {/* Widget Library */}
      <Panel>
        <h2 className="mb-4 font-display text-base font-semibold text-[var(--sf-text)]">Widget Library (10 Modules)</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {WIDGET_CATALOG.map((meta) => {
            const existing = state.widgets.find((w) => w.type === meta.type);
            const active = Boolean(existing?.enabled);
            return (
              <div
                key={meta.type}
                className="flex flex-col justify-between rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-medium text-[var(--sf-text)]">{meta.name}</span>
                    <span className="text-[11px] text-[var(--sf-text-muted)]">{active ? 'On' : 'Off'}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--sf-text-muted)]">{meta.description}</p>
                  {meta.requiresNote && (
                    <p className="mt-1.5 text-[11px] text-amber-400/90">{meta.requiresNote}</p>
                  )}
                </div>
                <div className="mt-3 flex gap-1.5">
                  {existing ? (
                    <Button
                      size="sm"
                      variant={existing.enabled ? 'secondary' : 'primary'}
                      onClick={() => updateWidget(existing.id, { enabled: !existing.enabled })}
                    >
                      {existing.enabled ? 'Hide' : 'Show'}
                    </Button>
                  ) : (
                    <Button size="sm" variant="primary" onClick={() => addWidget(meta.type)}>
                      <Plus className="h-3 w-3" /> Add
                    </Button>
                  )}
                  {existing && (
                    <Button size="sm" variant="ghost" onClick={() => setSelectedId(existing.id)}>
                      Style
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Appearance Editor + Saved Layouts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {selected && (
          <Panel className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Appearance Editor</h2>
              <select
                value={selected.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-2.5 py-1 text-xs text-[var(--sf-text)]"
              >
                {state.widgets.map((w) => (
                  <option key={w.id} value={w.id}>{w.title}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-x-4">
              <SliderField label="Width" value={selected.width} min={210} max={440} unit=" px" onChange={(width) => updateWidget(selected.id, { width })} />
              <SliderField label="Height" value={selected.height} min={150} max={400} unit=" px" onChange={(height) => updateWidget(selected.id, { height })} />
              <SliderField label="Opacity" value={selected.opacity} min={0.25} max={1} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => updateWidget(selected.id, { opacity })} />
              <SliderField label="Backdrop Blur" value={selected.blur} min={0} max={32} unit=" px" onChange={(blur) => updateWidget(selected.id, { blur })} />
              <SliderField label="Corner Radius" value={selected.borderRadius} min={0} max={28} unit=" px" onChange={(borderRadius) => updateWidget(selected.id, { borderRadius })} />
              <SelectField
                label="Font Family"
                value={selected.fontFamily}
                options={[
                  { value: 'DM Sans', label: 'DM Sans' },
                  { value: 'Outfit', label: 'Outfit' },
                  { value: 'JetBrains Mono', label: 'JetBrains Mono' },
                ]}
                onChange={(fontFamily) => updateWidget(selected.id, { fontFamily: fontFamily as typeof selected.fontFamily })}
              />
            </div>

            <div className="flex flex-wrap gap-4 py-1 text-xs text-[var(--sf-text-muted)]">
              <label className="flex items-center gap-2">
                <input type="color" value={selected.backgroundColor} onChange={(e) => updateWidget(selected.id, { backgroundColor: e.target.value })} className="h-7 w-9 cursor-pointer bg-transparent" />
                Background
              </label>
              <label className="flex items-center gap-2">
                <input type="color" value={selected.textColor} onChange={(e) => updateWidget(selected.id, { textColor: e.target.value })} className="h-7 w-9 cursor-pointer bg-transparent" />
                Text
              </label>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--sf-border)] pt-3">
              <ToggleSwitch label="Pin to Desktop" checked={selected.pinned} onChange={(pinned) => updateWidget(selected.id, { pinned })} />
              <Button size="sm" variant="danger" onClick={() => deleteWidget(selected.id)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          </Panel>
        )}

        <Panel className="space-y-4">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Saved Widget Layouts</h2>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!layoutName.trim()) return;
              saveWidgetLayout(layoutName);
              setLayoutName('');
            }}
          >
            <input
              value={layoutName}
              onChange={(e) => setLayoutName(e.target.value)}
              placeholder="Layout name (e.g. Coding Desk)"
              className="flex-1 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs text-[var(--sf-text)]"
            />
            <Button size="sm" variant="primary" type="submit">Save Layout</Button>
          </form>

          <div className="space-y-2">
            {state.widgetLayouts.map((layout) => {
              const active = state.activeWidgetLayoutId === layout.id;
              const onCount = layout.widgets.filter((w) => w.enabled).length;
              return (
                <div
                  key={layout.id}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 ${
                    active ? 'border-[var(--sf-accent)] bg-[var(--sf-accent-soft)]' : 'border-[var(--sf-border)] bg-[var(--sf-surface-elevated)]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-[var(--sf-text)]">{layout.name}</div>
                    <div className="text-xs text-[var(--sf-text-muted)]">{onCount} visible widgets</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => applyWidgetLayout(layout.id)}>
                      Load
                    </Button>
                    {layout.id !== 'layout-default' && (
                      <button
                        type="button"
                        onClick={() => deleteWidgetLayout(layout.id)}
                        className="p-1.5 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                        aria-label={`Delete ${layout.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}
