/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import type { LiveWallpaperId, WallpaperItem, WallpaperSettings } from '../types/screenforge';

function ProceduralLiveCanvas({
  liveId,
  playing,
  speed,
  className,
}: {
  liveId: LiveWallpaperId;
  playing: boolean;
  speed: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 640;
    const h = 360;
    canvas.width = w;
    canvas.height = h;

    const stars = Array.from({ length: 90 }, (_, i) => ({
      x: ((i * 97) % 100) / 100 * w,
      y: ((i * 53) % 100) / 100 * h,
      r: 0.6 + (i % 3) * 0.65,
      s: 4 + (i % 7) * 2.5,
      p: i * 0.8,
    }));

    let rafId = 0;
    const start = performance.now();
    let last = 0;

    const draw = (now: number) => {
      if (now - last >= 33) {
        last = now;
        const t = playing ? ((now - start) / 1000) * speed : 1.2;

        if (liveId === 'aurora-drift') {
          ctx.fillStyle = '#070B14';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 4; i++) {
            const xBase = w * (0.2 + i * 0.22) + Math.sin(t * 0.25 + i) * 60;
            const g = ctx.createLinearGradient(xBase - 120, 0, xBase + 120, h);
            g.addColorStop(0, 'transparent');
            g.addColorStop(0.45, i % 2 === 0 ? 'rgba(20,184,166,0.28)' : 'rgba(99,102,241,0.24)');
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(xBase - 140, 0);
            ctx.quadraticCurveTo(xBase + Math.sin(t * 0.4 + i) * 90, h * 0.5, xBase - 80, h);
            ctx.lineTo(xBase + 140, h);
            ctx.quadraticCurveTo(xBase + 220, h * 0.5, xBase + 100, 0);
            ctx.closePath();
            ctx.fill();
          }
        } else if (liveId === 'plasma-silk') {
          ctx.fillStyle = '#090C14';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 3; i++) {
            const px = w * 0.5 + Math.cos(t * 0.25 + i * 2.1) * 180;
            const py = h * 0.5 + Math.sin(t * 0.3 + i * 1.4) * 90;
            const g = ctx.createRadialGradient(px, py, 20, px, py, 290);
            g.addColorStop(0, i === 0 ? 'rgba(56,189,248,0.34)' : i === 1 ? 'rgba(168,85,247,0.26)' : 'rgba(45,212,191,0.22)');
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
          }
        } else if (liveId === 'cosmic-starfield') {
          ctx.fillStyle = '#06080E';
          ctx.fillRect(0, 0, w, h);
          const neb = ctx.createRadialGradient(w * 0.65, h * 0.35, 10, w * 0.65, h * 0.35, 280);
          neb.addColorStop(0, 'rgba(99,102,241,0.16)');
          neb.addColorStop(1, 'transparent');
          ctx.fillStyle = neb;
          ctx.fillRect(0, 0, w, h);
          for (const st of stars) {
            const sx = (st.x + t * st.s) % w;
            ctx.fillStyle = `rgba(226,232,240,${0.35 + 0.55 * Math.sin(t * 1.2 + st.p)})`;
            ctx.beginPath();
            ctx.arc(sx, st.y, st.r, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (liveId === 'midnight-ripples') {
          ctx.fillStyle = '#070E1A';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 6; i++) {
            const p = (t * 0.14 + i / 6) % 1;
            ctx.strokeStyle = `rgba(56,189,248,${(1 - p) * 0.25})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(w * 0.5, h * 0.55, p * 360, p * 170, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (liveId === 'sunset-haze') {
          const sky = ctx.createLinearGradient(0, 0, 0, h);
          sky.addColorStop(0, '#0F172A');
          sky.addColorStop(0.55, '#1E293B');
          sky.addColorStop(0.82, '#7C2D12');
          sky.addColorStop(1, '#1C1917');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, h);
          const glow = ctx.createRadialGradient(w * (0.5 + Math.sin(t * 0.18) * 0.18), h * 0.78, 12, w * 0.5, h * 0.78, 280);
          glow.addColorStop(0, 'rgba(251,146,60,0.42)');
          glow.addColorStop(1, 'transparent');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, w, h);
        } else {
          ctx.fillStyle = '#0B0E14';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(148,163,184,0.08)';
          ctx.lineWidth = 1;
          const step = 32;
          const offset = (t * 10) % step;
          for (let x = -step + offset; x < w; x += step) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
          }
          for (let y = 0; y < h; y += step) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          }
          const spot = ctx.createRadialGradient(w * (0.5 + Math.sin(t * 0.25) * 0.2), h * 0.45, 20, w * 0.5, h * 0.45, 260);
          spot.addColorStop(0, 'rgba(56,189,248,0.16)');
          spot.addColorStop(1, 'transparent');
          ctx.fillStyle = spot;
          ctx.fillRect(0, 0, w, h);
        }
      }
      if (playing) rafId = window.requestAnimationFrame(draw);
    };

    draw(performance.now());
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [liveId, playing, speed]);

  return <canvas ref={ref} className={`block h-full w-full object-cover ${className ?? ''}`} />;
}

export function LiveWallpaperCanvas({
  wallpaper,
  settings,
  paused = false,
  className = '',
}: {
  wallpaper: WallpaperItem;
  settings: WallpaperSettings;
  paused?: boolean;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [wallpaper.src]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = settings.playbackRate;
    v.muted = settings.muted;
    if (settings.livePlaying && !paused) v.play().catch(() => undefined);
    else v.pause();
  }, [paused, settings.livePlaying, settings.muted, settings.playbackRate]);

  const filterCss = `blur(${settings.blur}px) brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%) hue-rotate(${settings.hueRotate}deg)`;
  const objPos = `${wallpaper.cropX}% ${wallpaper.cropY}%`;

  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#0B0E14] ${className}`}>
      {wallpaper.kind === 'live' && wallpaper.liveId ? (
        <div className="h-full w-full" style={{ filter: filterCss }}>
          <ProceduralLiveCanvas
            liveId={wallpaper.liveId}
            playing={settings.livePlaying && !paused}
            speed={settings.playbackRate}
          />
        </div>
      ) : wallpaper.kind === 'video' ? (
        <video
          ref={videoRef}
          src={wallpaper.src}
          loop
          playsInline
          muted={settings.muted}
          autoPlay={settings.livePlaying && !paused}
          className="h-full w-full object-cover"
          style={{ filter: filterCss, objectPosition: objPos, transform: `scale(${wallpaper.zoom})` }}
        />
      ) : imgFailed ? (
        <div
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950"
          style={{ filter: filterCss }}
        >
          <span className="font-display text-sm text-slate-400">{wallpaper.name}</span>
        </div>
      ) : (
        <img
          src={wallpaper.src}
          alt={wallpaper.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
          style={{
            filter: filterCss,
            objectPosition: objPos,
            transform: wallpaper.zoom > 1 ? `scale(${wallpaper.zoom})` : undefined,
          }}
        />
      )}

      {settings.overlayOpacity > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: settings.overlayTint, opacity: settings.overlayOpacity }}
        />
      )}
    </div>
  );
}
