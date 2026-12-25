/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { createDefaultState } from '../data/presets';
import { getElectronAPI } from '../services/desktopBridge';
import { ScreenForgeProvider } from '../services/store';
import type { AnimationConfig, AuraOrbConfig, ClockConfig, WidgetConfig } from '../types/screenforge';
import { AuraOrbCanvas } from './AuraOrbCanvas';
import { ClockRenderer } from './ClockRenderer';
import { WidgetRenderer } from './WidgetRenderer';

export type OverlayWindowMode = 'orb' | 'clocks' | 'widgets';

const DEFAULT_STATE = createDefaultState();

function useTransparentOverlayMode() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('sf-overlay-mode');
    root.style.background = 'transparent';
    document.body.style.background = 'transparent';
    return () => {
      root.classList.remove('sf-overlay-mode');
      root.style.background = '';
      document.body.style.background = '';
    };
  }, []);
}

function OrbOverlaySurface() {
  const [orb, setOrb] = useState<AuraOrbConfig>(DEFAULT_STATE.orb);
  const [animation, setAnimation] = useState<AnimationConfig>(DEFAULT_STATE.animation);

  useEffect(() => {
    const api = getElectronAPI();
    if (!api) return;
    const unsubOrb = api.onOrbState((next) => {
      if (next && typeof next === 'object') {
        setOrb((prev) => ({ ...prev, ...next }));
      }
    });
    const unsubAnim = api.onAnimationState((next) => {
      if (next && typeof next === 'object') {
        setAnimation((prev) => ({ ...prev, ...next }));
      }
    });
    return () => {
      unsubOrb();
      unsubAnim();
    };
  }, []);

  if (!orb.enabled || !orb.visible) {
    return <div className="h-screen w-screen bg-transparent" />;
  }

  return (
    <div className="flex h-screen w-screen items-center justify-center overflow-hidden bg-transparent">
      <AuraOrbCanvas config={orb} animation={animation} interactive={false} />
    </div>
  );
}

function ClocksOverlaySurface() {
  const [clocks, setClocks] = useState<ClockConfig[]>(
    DEFAULT_STATE.clocks.filter((c) => c.enabled)
  );

  useEffect(() => {
    const api = getElectronAPI();
    if (!api) return;
    return api.onClocksState((next) => {
      if (Array.isArray(next)) {
        setClocks(next.filter((c) => c.enabled));
      }
    });
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-transparent pointer-events-none select-none">
      {clocks.map((clock) => (
        <div
          key={clock.id}
          className="absolute"
          style={{ left: `${clock.x}%`, top: `${clock.y}%` }}
        >
          <ClockRenderer clock={clock} />
        </div>
      ))}
    </div>
  );
}

function WidgetsOverlaySurface() {
  const [widgets, setWidgets] = useState<WidgetConfig[]>(
    DEFAULT_STATE.widgets.filter((w) => w.enabled)
  );

  useEffect(() => {
    const api = getElectronAPI();
    if (!api) return;
    return api.onWidgetsState((next) => {
      if (Array.isArray(next)) {
        setWidgets(next.filter((w) => w.enabled));
      }
    });
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-transparent pointer-events-none select-none">
      {widgets.map((widget) => (
        <div
          key={widget.id}
          className="absolute"
          style={{
            left: `${widget.x}%`,
            top: `${widget.y}%`,
            width: `${widget.width}px`,
            height: `${widget.height}px`,
          }}
        >
          <WidgetRenderer widget={widget} />
        </div>
      ))}
    </div>
  );
}

/**
 * Lightweight transparent renderer mounted inside dedicated Electron overlay
 * windows (#overlay-orb, #overlay-clocks, #overlay-widgets).
 */
export function DesktopOverlayWindow({ mode }: { mode: OverlayWindowMode }) {
  useTransparentOverlayMode();

  if (mode === 'orb') {
    return <OrbOverlaySurface />;
  }
  if (mode === 'clocks') {
    return <ClocksOverlaySurface />;
  }
  return (
    <ScreenForgeProvider disableDesktopSync>
      <WidgetsOverlaySurface />
    </ScreenForgeProvider>
  );
}
