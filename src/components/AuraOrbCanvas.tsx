/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { createAudioSpectrumController, type AudioSpectrumController } from '../services/audioReactive';
import type { AnimationConfig, AuraOrbConfig, OrbAnimationId } from '../types/screenforge';

interface Particle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  colorIdx: number;
  phase: number;
}

function drawOrbEffect(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  effect: OrbAnimationId,
  colors: string[],
  glow: number,
  bands: number[],
  particles: Particle[],
  lowPerf: boolean
) {
  const cx = w / 2;
  const cy = h / 2;
  const rx = w * 0.41;
  const ry = h * 0.41;
  const c0 = colors[0] || '#38BDF8';
  const c1 = colors[1] || '#2DD4BF';
  const c2 = colors[2] || c0;

  const avgAudio = bands.length > 0 ? bands.reduce((s, b) => s + b, 0) / bands.length : 0;

  switch (effect) {
    case 'aurora-wave': {
      for (let i = 0; i < (lowPerf ? 2 : 4); i++) {
        const offset = Math.sin(t * 0.9 + i * 1.4) * (ry * 0.35);
        const grad = ctx.createLinearGradient(cx - rx, cy + offset, cx + rx, cy - offset);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.32, `${colors[i % colors.length]}88`);
        grad.addColorStop(0.68, `${colors[(i + 1) % colors.length]}99`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - rx, cy + offset);
        for (let x = -rx; x <= rx; x += 10) {
          const wave = Math.sin(x * 0.03 + t * 1.6 + i * 1.2) * (ry * 0.24 + avgAudio * 10);
          ctx.lineTo(cx + x, cy + offset * 0.6 + wave);
        }
        ctx.lineTo(cx + rx, cy + ry);
        ctx.lineTo(cx - rx, cy + ry);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'neon-pulse': {
      const pulse = 0.7 + 0.3 * Math.sin(t * 3.0) + avgAudio * 0.25;
      const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, Math.max(rx, ry) * (0.95 + pulse * 0.15));
      g.addColorStop(0, `${c1}CC`);
      g.addColorStop(0.55, `${c0}66`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * (0.85 + pulse * 0.12), ry * (0.85 + pulse * 0.12), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c2;
      ctx.lineWidth = 2 + pulse * 2.5;
      ctx.globalAlpha = 0.55 + glow * 0.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
    case 'liquid-morph': {
      for (let layer = 0; layer < 2; layer++) {
        const g = ctx.createRadialGradient(
          cx + Math.cos(t + layer) * rx * 0.25,
          cy + Math.sin(t * 1.2 + layer) * ry * 0.2,
          6,
          cx,
          cy,
          Math.max(rx, ry) * 1.05
        );
        g.addColorStop(0, `${colors[layer % colors.length]}DD`);
        g.addColorStop(0.65, `${colors[(layer + 1) % colors.length]}77`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        const pts = lowPerf ? 28 : 48;
        for (let i = 0; i <= pts; i++) {
          const a = (i / pts) * Math.PI * 2;
          const wobble = 1 + 0.12 * Math.sin(a * 3 + t * 2 + layer) + 0.06 * Math.cos(a * 5 - t * 1.4);
          const px = cx + Math.cos(a) * rx * wobble * 0.88;
          const py = cy + Math.sin(a) * ry * wobble * 0.88;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'plasma-flow': {
      for (let i = 0; i < 3; i++) {
        const px = cx + Math.cos(t * (0.9 + i * 0.35) + i * 2.1) * rx * 0.42;
        const py = cy + Math.sin(t * (1.1 + i * 0.25) + i * 1.7) * ry * 0.34;
        const g = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry) * 0.82);
        g.addColorStop(0, `${colors[i % colors.length]}CC`);
        g.addColorStop(0.5, `${colors[(i + 1) % colors.length]}44`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      break;
    }
    case 'galaxy-orbit': {
      ctx.strokeStyle = `${c0}55`;
      ctx.lineWidth = 1.2;
      for (let r = 0; r < 3; r++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((r * Math.PI) / 3 + t * 0.15 * (r % 2 === 0 ? 1 : -1));
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * (0.58 + r * 0.14), ry * (0.28 + r * 0.12), 0, 0, Math.PI * 2);
        ctx.stroke();
        const nodeA = t * (1.4 - r * 0.25) + r * 2.2;
        const nx = Math.cos(nodeA) * rx * (0.58 + r * 0.14);
        const ny = Math.sin(nodeA) * ry * (0.28 + r * 0.12);
        ctx.fillStyle = colors[r % colors.length];
        ctx.beginPath();
        ctx.arc(nx, ny, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'rainbow-spectrum': {
      const grad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const hue = (t * 58 + i * (360 / steps)) % 360;
        grad.addColorStop(i / steps, `hsla(${hue}, 82%, 62%, 0.85)`);
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'breathing-glow': {
      const breathe = 0.72 + 0.28 * Math.sin(t * 1.15);
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry) * (0.75 + breathe * 0.3));
      g.addColorStop(0, `${c1}DD`);
      g.addColorStop(0.5, `${c0}66`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * (0.75 + breathe * 0.2), ry * (0.75 + breathe * 0.2), 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'electric-ring': {
      const arcStart = t * 2.2;
      ctx.lineWidth = 3;
      ctx.strokeStyle = c0;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.9, ry * 0.9, 0, arcStart, arcStart + Math.PI * 0.85);
      ctx.stroke();
      ctx.strokeStyle = c2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.82, ry * 0.82, 0, -arcStart * 1.25, -arcStart * 1.25 + Math.PI * 0.68);
      ctx.stroke();
      break;
    }
    case 'holographic-loop': {
      const sweepX = cx + Math.sin(t * 1.1) * rx * 0.9;
      const g = ctx.createLinearGradient(sweepX - rx * 0.6, cy - ry, sweepX + rx * 0.6, cy + ry);
      g.addColorStop(0, `${c0}33`);
      g.addColorStop(0.35, `${c1}CC`);
      g.addColorStop(0.65, `${c2}BB`);
      g.addColorStop(1, `${c0}22`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'energy-field': {
      const rings = lowPerf ? 3 : 5;
      for (let i = 0; i < rings; i++) {
        const phase = ((t * 0.65 + i / rings) % 1);
        ctx.strokeStyle = colors[i % colors.length];
        ctx.globalAlpha = (1 - phase) * (0.6 + glow * 0.35);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * (0.2 + phase * 0.8), ry * (0.2 + phase * 0.8), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'particle-orbit': {
      const count = lowPerf ? Math.min(12, particles.length) : particles.length;
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        const a = p.angle + t * p.speed;
        const px = cx + Math.cos(a) * rx * p.radius;
        const py = cy + Math.sin(a) * ry * p.radius * (0.72 + 0.25 * Math.sin(t * 0.6 + p.phase));
        ctx.fillStyle = colors[p.colorIdx % colors.length];
        ctx.globalAlpha = 0.45 + 0.5 * Math.sin(t * 2 + p.phase);
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'smooth-gradient-flow': {
      const dx = Math.cos(t * 0.6) * rx;
      const dy = Math.sin(t * 0.6) * ry;
      const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      g.addColorStop(0, c0);
      g.addColorStop(0.5, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'firefly': {
      const count = lowPerf ? 10 : 20;
      for (let i = 0; i < count; i++) {
        const px = cx + Math.sin(t * (0.5 + (i % 4) * 0.14) + i * 2.3) * rx * 0.72;
        const py = cy + Math.cos(t * (0.4 + (i % 3) * 0.17) + i * 1.9) * ry * 0.68;
        const flicker = Math.max(0.1, 0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.7));
        const r = 3 + flicker * 8;
        const g = ctx.createRadialGradient(px, py, 0.5, px, py, r);
        g.addColorStop(0, colors[i % colors.length]);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.globalAlpha = flicker * 0.9;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'ripple': {
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.5 + i * 0.25) % 1;
        ctx.strokeStyle = colors[i % colors.length];
        ctx.globalAlpha = (1 - p) * 0.75;
        ctx.lineWidth = 2.2 - p * 1.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * p * 0.96, ry * p * 0.96, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'reactive-spectrum': {
      const barCount = bands.length || 24;
      for (let i = 0; i < barCount; i++) {
        const level = Math.max(0.08, bands[i] || (0.2 + 0.18 * Math.sin(t * 3 + i * 0.5)));
        const angle = (i / barCount) * Math.PI * 2;
        const x1 = cx + Math.cos(angle) * rx * 0.52;
        const y1 = cy + Math.sin(angle) * ry * 0.52;
        const x2 = cx + Math.cos(angle) * rx * (0.58 + level * 0.36);
        const y2 = cy + Math.sin(angle) * ry * (0.58 + level * 0.36);
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      break;
    }
  }
}

export function AuraOrbCanvas({
  config,
  animation,
  audioController,
  className = '',
  style,
  interactive = false,
  onPositionChange,
  tabIndex,
  ariaLabel = 'Aura Orb animated element',
}: {
  config: AuraOrbConfig;
  animation: AnimationConfig;
  audioController?: AudioSpectrumController | null;
  className?: string;
  style?: React.CSSProperties;
  interactive?: boolean;
  onPositionChange?: (xPct: number, yPct: number) => void;
  tabIndex?: number;
  ariaLabel?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const localAudioRef = useRef<AudioSpectrumController | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (particlesRef.current.length === 0) {
    particlesRef.current = Array.from({ length: 28 }, (_, i) => ({
      angle: (i / 28) * Math.PI * 2,
      radius: 0.35 + ((i * 37) % 58) / 100,
      speed: (i % 2 === 0 ? 1 : -1) * (0.55 + ((i * 19) % 60) / 100),
      size: 1.5 + (i % 3) * 1.0,
      colorIdx: i,
      phase: i * 0.7,
    }));
  }

  useEffect(() => {
    if (!audioController && !localAudioRef.current) {
      localAudioRef.current = createAudioSpectrumController();
    }
    const ctrl = audioController ?? localAudioRef.current;
    return () => {
      if (!audioController && localAudioRef.current) {
        localAudioRef.current.stop();
        localAudioRef.current = null;
      }
      void ctrl;
    };
  }, [audioController]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = config.lowPerformanceMode ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const pad = 28;
    const drawW = config.width + pad * 2;
    const drawH = config.height + pad * 2;
    canvas.width = Math.round(drawW * dpr);
    canvas.height = Math.round(drawH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastDraw = 0;
    const minFrameMs = config.lowPerformanceMode ? 50 : 16; // 20 fps low-perf, 60 fps normal
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      if (now - lastDraw >= minFrameMs) {
        lastDraw = now;
        const motionActive = animation.enabled && !animation.reducedMotion;
        const speed = config.animationSpeed * animation.globalSpeed;
        const t = motionActive ? ((now - startTime) / 1000) * speed : 0.6;
        const ctrl = audioController ?? localAudioRef.current;
        const audioMode =
          config.audioReactive && config.audioSource !== 'none'
            ? config.audioSource
            : config.animation === 'reactive-spectrum'
              ? 'pulse-synth'
              : 'none';
        const bands = ctrl ? ctrl.sampleBands(24, t, audioMode) : [];

        ctx.clearRect(0, 0, drawW, drawH);

        // Clip cleanly inside the oval silhouette
        const cx = drawW / 2;
        const cy = drawH / 2;
        const rx = config.width / 2;
        const ry = config.height / 2;

        // Soft outer ambient bloom
        const glowAmt = config.glowIntensity * animation.glowIntensity;
        if (glowAmt > 0.02) {
          const halo = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.45, cx, cy, Math.max(rx, ry) + 26);
          halo.addColorStop(0, `${config.colors[0] || '#38BDF8'}${Math.round(glowAmt * 95).toString(16).padStart(2, '0')}`);
          halo.addColorStop(0.55, `${config.colors[1] || '#2DD4BF'}${Math.round(glowAmt * 38).toString(16).padStart(2, '0')}`);
          halo.addColorStop(1, 'transparent');
          ctx.fillStyle = halo;
          ctx.fillRect(0, 0, drawW, drawH);
        }

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.clip();

        // Deep obsidian glass backing
        const bgGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
        bgGrad.addColorStop(0, 'rgba(11, 15, 24, 0.88)');
        bgGrad.addColorStop(1, 'rgba(18, 24, 38, 0.72)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

        // Primary effect
        drawOrbEffect(
          ctx, drawW, drawH, t,
          config.animation, config.colors, glowAmt, bands, particlesRef.current,
          config.lowPerformanceMode
        );

        // Combinable secondary effect
        if (config.secondaryAnimation !== 'none' && config.secondaryAnimation !== config.animation) {
          ctx.globalAlpha = 0.65;
          drawOrbEffect(
            ctx, drawW, drawH, t,
            config.secondaryAnimation, config.colors, glowAmt, bands, particlesRef.current,
            config.lowPerformanceMode
          );
          ctx.globalAlpha = 1;
        }

        // Optional particles overlay
        if (config.particles && config.animation !== 'particle-orbit' && config.secondaryAnimation !== 'particle-orbit') {
          ctx.globalAlpha = 0.7 * Math.max(0.25, animation.particleDensity);
          drawOrbEffect(
            ctx, drawW, drawH, t,
            'particle-orbit', config.colors, glowAmt, bands, particlesRef.current,
            config.lowPerformanceMode
          );
          ctx.globalAlpha = 1;
        }

        // Subtle specular top gloss
        const spec = ctx.createLinearGradient(cx, cy - ry, cx, cy);
        spec.addColorStop(0, 'rgba(255,255,255,0.22)');
        spec.addColorStop(0.55, 'rgba(255,255,255,0.03)');
        spec.addColorStop(1, 'transparent');
        ctx.fillStyle = spec;
        ctx.beginPath();
        ctx.ellipse(cx, cy - ry * 0.42, rx * 0.78, ry * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Optional rotating perimeter ring
        if (config.rotatingRings && animation.rotation) {
          ctx.save();
          ctx.strokeStyle = `${config.colors[1] || '#2DD4BF'}AA`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx + 5, ry + 5, 0, t * 0.9, t * 0.9 + Math.PI * 0.75);
          ctx.stroke();
          ctx.strokeStyle = `${config.colors[0] || '#38BDF8'}88`;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx + 9, ry + 9, 0, -t * 0.65, -t * 0.65 + Math.PI * 0.55);
          ctx.stroke();
          ctx.restore();
        }

        // Outer border thickness
        if (config.borderThickness > 0) {
          const borderGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
          borderGrad.addColorStop(0, config.colors[0] || '#38BDF8');
          borderGrad.addColorStop(0.5, config.colors[1] || '#2DD4BF');
          borderGrad.addColorStop(1, config.colors[2] || config.colors[0] || '#818CF8');
          ctx.strokeStyle = borderGrad;
          ctx.lineWidth = config.borderThickness;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (animation.enabled && !animation.reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [config, animation, audioController]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || config.clickThrough || !onPositionChange) return;
    const parent = e.currentTarget.offsetParent as HTMLElement | null;
    if (!parent) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: config.x,
      origY: config.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current?.active || !onPositionChange) return;
    const parent = e.currentTarget.offsetParent as HTMLElement | null;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dxPct = ((e.clientX - dragRef.current.startX) / Math.max(1, rect.width)) * 100;
    const dyPct = ((e.clientY - dragRef.current.startY) / Math.max(1, rect.height)) * 100;
    onPositionChange(
      Math.min(92, Math.max(0, Math.round((dragRef.current.origX + dxPct) * 10) / 10)),
      Math.min(88, Math.max(0, Math.round((dragRef.current.origY + dyPct) * 10) / 10))
    );
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || !onPositionChange) return;
    const step = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowLeft') { e.preventDefault(); onPositionChange(Math.max(0, config.x - step), config.y); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onPositionChange(Math.min(92, config.x + step), config.y); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); onPositionChange(config.x, Math.max(0, config.y - step)); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); onPositionChange(config.x, Math.min(88, config.y + step)); }
  };

  const pad = 28;
  const shouldMorph = config.morphing && animation.morphing && animation.enabled && !animation.reducedMotion;
  const speedSec = Math.max(1.8, 7 / Math.max(0.25, config.animationSpeed * animation.globalSpeed));

  return (
    <div
      role={interactive ? 'application' : 'img'}
      aria-label={ariaLabel}
      tabIndex={interactive && !config.clickThrough ? (tabIndex ?? 0) : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`relative select-none flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 ${
        config.clickThrough ? 'pointer-events-none' : interactive ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
      style={{
        width: config.width + pad * 2,
        height: config.height + pad * 2,
        opacity: config.opacity * animation.opacity,
        borderRadius: shouldMorph ? undefined : '9999px',
        animation: shouldMorph ? `sf-morph ${speedSec}s ease-in-out infinite` : undefined,
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{
          filter: config.glowTrails && config.glowIntensity > 0.1 ? `drop-shadow(0 0 ${Math.round(config.glowIntensity * 16)}px ${config.colors[0] || '#38BDF8'}66)` : undefined,
        }}
      />
      {config.showCenterLabel && config.centerLabel && (
        <span className="pointer-events-none absolute font-display text-sm font-semibold tracking-wide text-white/95 drop-shadow">
          {config.centerLabel}
        </span>
      )}
    </div>
  );
}
