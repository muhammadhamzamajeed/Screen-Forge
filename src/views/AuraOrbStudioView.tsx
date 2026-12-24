/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Plus, Trash2 } from 'lucide-react';
import { AuraOrbCanvas } from '../components/AuraOrbCanvas';
import { Button, NoticeBanner, Panel, SectionHeader, SelectField, SliderField, ToggleSwitch } from '../components/ui';
import { ORB_ANIMATION_LIBRARY } from '../data/presets';
import { createAudioSpectrumController, type AudioSpectrumController } from '../services/audioReactive';
import { useScreenForge } from '../services/store';
import type { OrbAnimationId } from '../types/screenforge';

export function AuraOrbStudioView() {
  const { state, updateOrb, saveOrbPreset, applyOrbPreset, deleteOrbPreset } = useScreenForge();
  const [presetName, setPresetName] = useState('');
  const [presetDesc, setPresetDesc] = useState('');
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const audioRef = useRef<AudioSpectrumController | null>(null);

  useEffect(() => {
    audioRef.current = createAudioSpectrumController();
    return () => {
      audioRef.current?.stop();
    };
  }, []);

  const toggleMic = async () => {
    const ctrl = audioRef.current;
    if (!ctrl) return;
    if (state.orb.audioSource === 'microphone' && ctrl.isMicActive()) {
      ctrl.stop();
      updateOrb({ audioSource: 'none', audioReactive: false }, 'Stopped microphone audio reactivity.');
      setMicStatus(null);
      return;
    }
    const res = await ctrl.startMicrophone();
    if (res.ok) {
      updateOrb({ audioReactive: true, audioSource: 'microphone', animation: 'reactive-spectrum' }, 'Enabled live microphone reactive mode.');
      setMicStatus('Microphone spectrum active locally (no audio is recorded or uploaded).');
    } else {
      setMicStatus(res.error ?? 'Unable to access microphone.');
    }
  };

  const setColor = (idx: number, val: string) => {
    const next = [...state.orb.colors];
    next[idx] = val;
    updateOrb({ colors: next });
  };

  const addColorStop = () => {
    if (state.orb.colors.length >= 5) return;
    updateOrb({ colors: [...state.orb.colors, '#818CF8'] });
  };

  const removeColorStop = (idx: number) => {
    if (state.orb.colors.length <= 2) return;
    updateOrb({ colors: state.orb.colors.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Aura Orb Studio"
        description="Configure the signature floating animated oval overlay, combine visual effects, adjust multi-gradient palettes, and manage reusable presets."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateOrb({ enabled: !state.orb.enabled, visible: !state.orb.enabled })}
            >
              {state.orb.enabled ? 'Disable Orb' : 'Enable Orb'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => updateOrb({ visible: !state.orb.visible })}
            >
              {state.orb.visible ? 'Hide Now' : 'Show Now'}
            </Button>
          </>
        }
      />

      <NoticeBanner title="Overlay Architecture Note">
        On Windows Desktop (Electron), Aura Orb renders in a separate transparent, frameless, always-on-top overlay window supporting click-through and multi-monitor bounds. It does not modify or pretend to be the native Windows desktop wallpaper layer. Drag the orb below or focus it and use arrow keys to nudge position.
      </NoticeBanner>

      {/* Live Preview Stage + Core Controls */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel className="flex flex-col xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sf-text-muted)]">
            <span className="font-medium text-[var(--sf-text)]">Live Animation Preview Stage</span>
            <span className="font-mono tabular-nums">
              {state.orb.width}×{state.orb.height}px · Pos {state.orb.x}%, {state.orb.y}%
            </span>
          </div>
          <div className="relative flex min-h-[360px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#141C2E_0%,#080B11_100%)]">
            <div
              className="absolute"
              style={{
                left: `${state.orb.x}%`,
                top: `${state.orb.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <AuraOrbCanvas
                config={state.orb}
                animation={state.animation}
                audioController={audioRef.current}
                interactive
                onPositionChange={(x, y) => updateOrb({ x, y })}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sf-text-muted)]">
            <span>
              Primary: {ORB_ANIMATION_LIBRARY.find((a) => a.id === state.orb.animation)?.name}
              {state.orb.secondaryAnimation !== 'none'
                ? ` + ${ORB_ANIMATION_LIBRARY.find((a) => a.id === state.orb.secondaryAnimation)?.name}`
                : ''}
            </span>
            <button
              type="button"
              onClick={() => updateOrb({ x: 50, y: 50 }, 'Centered Aura Orb on stage.')}
              className="text-[var(--sf-accent)] hover:underline cursor-pointer"
            >
              Center on stage
            </button>
          </div>
        </Panel>

        <Panel className="space-y-3 xl:col-span-5">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Geometry & Behavior</h2>
          <div className="grid grid-cols-2 gap-x-4">
            <SliderField label="Width" value={state.orb.width} min={96} max={420} unit=" px" onChange={(width) => updateOrb({ width })} />
            <SliderField label="Height" value={state.orb.height} min={64} max={280} unit=" px" onChange={(height) => updateOrb({ height })} />
            <SliderField label="Position X" value={state.orb.x} min={5} max={92} step={0.5} unit="%" onChange={(x) => updateOrb({ x })} />
            <SliderField label="Position Y" value={state.orb.y} min={8} max={88} step={0.5} unit="%" onChange={(y) => updateOrb({ y })} />
            <SliderField label="Opacity" value={state.orb.opacity} min={0.15} max={1} step={0.01} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => updateOrb({ opacity })} />
            <SliderField label="Glow Intensity" value={state.orb.glowIntensity} min={0} max={1} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(glowIntensity) => updateOrb({ glowIntensity })} />
            <SliderField label="Animation Speed" value={state.orb.animationSpeed} min={0.2} max={2.5} step={0.05} formatValue={(v) => `${v.toFixed(2)}×`} onChange={(animationSpeed) => updateOrb({ animationSpeed })} />
            <SliderField label="Border Thickness" value={state.orb.borderThickness} min={0} max={8} unit=" px" onChange={(borderThickness) => updateOrb({ borderThickness })} />
          </div>

          <SelectField
            label="Secondary Layered Effect"
            value={state.orb.secondaryAnimation}
            options={[
              { value: 'none', label: 'None (Single Effect)' },
              ...ORB_ANIMATION_LIBRARY.map((a) => ({ value: a.id, label: a.name })),
            ]}
            onChange={(val) => updateOrb({ secondaryAnimation: val as OrbAnimationId | 'none' })}
          />

          <SelectField
            label="Target Monitor"
            value={state.orb.monitorId}
            options={state.monitors.filter((m) => m.connected).map((m) => ({ value: m.id, label: m.label }))}
            onChange={(monitorId) => updateOrb({ monitorId })}
          />

          <div className="pt-1">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--sf-text-muted)]">Gradient Colors ({state.orb.colors.length}/5)</span>
              {state.orb.colors.length < 5 && (
                <button type="button" onClick={addColorStop} className="inline-flex items-center gap-1 text-[var(--sf-accent)] hover:underline cursor-pointer">
                  <Plus className="h-3 w-3" /> Add color
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {state.orb.colors.map((hex, i) => (
                <div key={i} className="flex items-center gap-1 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] p-1">
                  <input
                    type="color"
                    value={hex.startsWith('#') ? hex : '#38BDF8'}
                    onChange={(e) => setColor(i, e.target.value)}
                    aria-label={`Orb color ${i + 1}`}
                    className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <span className="font-mono text-[10px] text-[var(--sf-text-muted)]">{hex}</span>
                  {state.orb.colors.length > 2 && (
                    <button type="button" onClick={() => removeColorStop(i)} className="px-1 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer" aria-label="Remove color">
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      {/* All 15 Animations Grid */}
      <Panel>
        <h2 className="mb-4 font-display text-base font-semibold text-[var(--sf-text)]">
          Animation Library (15 Effects)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {ORB_ANIMATION_LIBRARY.map((anim) => {
            const active = state.orb.animation === anim.id;
            return (
              <button
                key={anim.id}
                type="button"
                onClick={() => updateOrb({ animation: anim.id, colors: [...anim.recommendedColors] }, `Switched orb animation to ${anim.name}.`)}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--sf-accent)] bg-[var(--sf-accent-soft)]'
                    : 'border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] hover:border-sky-400/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-medium text-[var(--sf-text)]">{anim.name}</span>
                  <span className="text-[11px] text-[var(--sf-text-muted)]">{anim.category}</span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--sf-text-muted)]">{anim.description}</p>
                <div className="mt-2.5 flex gap-1">
                  {anim.recommendedColors.map((c) => (
                    <span key={c} className="h-2 w-6 rounded-full" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Effects, Audio Reactivity, Desktop Window Options */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Layered Effects & Audio Reactivity</h2>
          <div className="mt-2 divide-y divide-[var(--sf-border)]">
            <ToggleSwitch label="Smooth Morphing Contour" checked={state.orb.morphing} onChange={(morphing) => updateOrb({ morphing })} />
            <ToggleSwitch label="Particle Effects" checked={state.orb.particles} onChange={(particles) => updateOrb({ particles })} />
            <ToggleSwitch label="Rotating Rings" checked={state.orb.rotatingRings} onChange={(rotatingRings) => updateOrb({ rotatingRings })} />
            <ToggleSwitch label="Glow Trails" checked={state.orb.glowTrails} onChange={(glowTrails) => updateOrb({ glowTrails })} />
            <ToggleSwitch label="Show Center Label" checked={state.orb.showCenterLabel} onChange={(showCenterLabel) => updateOrb({ showCenterLabel })} />
            {state.orb.showCenterLabel && (
              <div className="py-2">
                <input
                  value={state.orb.centerLabel}
                  onChange={(e) => updateOrb({ centerLabel: e.target.value })}
                  maxLength={24}
                  placeholder="Label text"
                  className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-1.5 text-sm text-[var(--sf-text)]"
                />
              </div>
            )}
            <ToggleSwitch
              label="Audio-Reactive Preview Synth"
              description="Simulate clean harmonic spectrum response without microphone access"
              checked={state.orb.audioReactive && state.orb.audioSource === 'pulse-synth'}
              onChange={(on) => updateOrb({ audioReactive: on, audioSource: on ? 'pulse-synth' : 'none' })}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button size="sm" variant={state.orb.audioSource === 'microphone' ? 'danger' : 'secondary'} onClick={toggleMic}>
              {state.orb.audioSource === 'microphone' ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {state.orb.audioSource === 'microphone' ? 'Stop Microphone' : 'Enable Live Microphone'}
            </Button>
            {micStatus && <span className="text-xs text-[var(--sf-text-muted)]">{micStatus}</span>}
          </div>
        </Panel>

        <Panel>
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Desktop Overlay Behavior</h2>
          <div className="mt-2 divide-y divide-[var(--sf-border)]">
            <ToggleSwitch label="Always On Top" description="Keep floating orb above regular app windows" checked={state.orb.alwaysOnTop} onChange={(alwaysOnTop) => updateOrb({ alwaysOnTop })} />
            <ToggleSwitch label="Click-Through Mode" description="Pass mouse clicks straight through to desktop apps" checked={state.orb.clickThrough} onChange={(clickThrough) => updateOrb({ clickThrough })} />
            <ToggleSwitch label="Avoid Full-Screen Apps" description="Pause/hide automatically during full-screen games or video" checked={state.orb.avoidFullscreen} onChange={(avoidFullscreen) => updateOrb({ avoidFullscreen })} />
            <ToggleSwitch label="Low-Performance Mode" description="Use 1× DPR and 20 FPS frame cap to reduce GPU usage" checked={state.orb.lowPerformanceMode} onChange={(lowPerformanceMode) => updateOrb({ lowPerformanceMode })} />
            <ToggleSwitch label="Start With Windows" description="Applies automatically in the Windows Electron build" checked={state.orb.startWithWindows} onChange={(startWithWindows) => updateOrb({ startWithWindows })} />
          </div>
          <div className="mt-3 text-xs text-[var(--sf-text-muted)]">
            Show/hide shortcut: <span className="font-mono text-[var(--sf-text)]">{state.orb.shortcut}</span>
          </div>
        </Panel>
      </div>

      {/* Presets */}
      <Panel>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Saved Orb Presets</h2>
            <p className="text-xs text-[var(--sf-text-muted)]">Save your current orb silhouette, colors, and animation pairing for instant reuse.</p>
          </div>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!presetName.trim()) return;
              saveOrbPreset(presetName, presetDesc);
              setPresetName('');
              setPresetDesc('');
            }}
          >
            <input
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset name"
              className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-1.5 text-xs text-[var(--sf-text)]"
            />
            <input
              value={presetDesc}
              onChange={(e) => setPresetDesc(e.target.value)}
              placeholder="Short note (optional)"
              className="rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-1.5 text-xs text-[var(--sf-text)]"
            />
            <Button size="sm" variant="primary" type="submit">Save Preset</Button>
          </form>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {state.orbPresets.map((preset) => (
            <div key={preset.id} className="flex flex-col justify-between rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] p-3.5">
              <div>
                <div className="font-display text-sm font-medium text-[var(--sf-text)]">{preset.name}</div>
                <p className="mt-1 text-xs text-[var(--sf-text-muted)]">{preset.description}</p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Button size="sm" variant="secondary" onClick={() => applyOrbPreset(preset)}>Apply</Button>
                <button
                  type="button"
                  onClick={() => deleteOrbPreset(preset.id)}
                  className="p-1 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                  aria-label={`Delete ${preset.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
