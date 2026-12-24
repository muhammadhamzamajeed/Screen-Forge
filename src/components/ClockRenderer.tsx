/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import type { ClockConfig } from '../types/screenforge';

function getTimeParts(now: Date, timezone: string, format24h: boolean) {
  let validTz = timezone || 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: validTz });
  } catch {
    validTz = 'UTC';
  }
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: validTz,
    hour12: !format24h,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now);

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '12';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const second = parts.find((p) => p.type === 'second')?.value ?? '00';
  const dayPeriod = parts.find((p) => p.type === 'dayPeriod')?.value ?? '';

  const parts24 = new Intl.DateTimeFormat('en-US', {
    timeZone: validTz,
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now);
  const h24 = Number(parts24.find((p) => p.type === 'hour')?.value ?? 0) % 24;
  const mNum = Number(parts24.find((p) => p.type === 'minute')?.value ?? 0);
  const sNum = Number(parts24.find((p) => p.type === 'second')?.value ?? 0);

  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: validTz, weekday: 'long' }).format(now);
  const monthYear = new Intl.DateTimeFormat('en-US', { timeZone: validTz, month: 'long', day: 'numeric', year: 'numeric' }).format(now);
  const shortDate = new Intl.DateTimeFormat('en-US', { timeZone: validTz, month: 'short', day: 'numeric' }).format(now);

  return { hour, minute, second, dayPeriod, h24, mNum, sNum, weekday, monthYear, shortDate, tzLabel: validTz.split('/').pop()?.replace('_', ' ') ?? validTz };
}

function getFontCss(family: ClockConfig['fontFamily']): string {
  if (family === 'System') return 'system-ui, sans-serif';
  if (family === 'Georgia') return 'Georgia, serif';
  return `'${family}', system-ui, sans-serif`;
}

export function ClockRenderer({
  clock,
  className = '',
  previewCompact = false,
}: {
  clock: ClockConfig;
  className?: string;
  previewCompact?: boolean;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const ms = clock.showSeconds ? 1000 : 15_000;
    const id = window.setInterval(() => setNow(new Date()), ms);
    return () => window.clearInterval(id);
  }, [clock.showSeconds]);

  const parts = getTimeParts(now, clock.timezone, clock.format24h);
  const scaleSize = previewCompact ? Math.min(clock.fontSize, 36) : clock.fontSize;
  const textStyle: React.CSSProperties = {
    fontFamily: getFontCss(clock.fontFamily),
    fontWeight: clock.fontWeight,
    fontSize: `${scaleSize}px`,
    lineHeight: 1.05,
    color: clock.gradientEnabled ? 'transparent' : clock.color,
    backgroundImage: clock.gradientEnabled
      ? `linear-gradient(125deg, ${clock.color}, ${clock.gradientEnd})`
      : undefined,
    backgroundClip: clock.gradientEnabled ? 'text' : undefined,
    WebkitBackgroundClip: clock.gradientEnabled ? 'text' : undefined,
    filter: clock.glowIntensity > 0 ? `drop-shadow(0 0 ${Math.round(clock.glowIntensity * 18)}px ${clock.gradientEnabled ? clock.gradientEnd : clock.color}88)` : undefined,
  };

  const dateLine = (() => {
    if (!clock.showDate) return null;
    const segments: string[] = [];
    if (clock.showDayOfWeek) segments.push(parts.weekday);
    if (clock.showMonthYear) segments.push(parts.monthYear);
    else segments.push(parts.shortDate);
    return segments.join(' · ');
  })();

  const wrapperStyle: React.CSSProperties = {
    opacity: clock.opacity,
    transform: `scale(${clock.scale})`,
    transformOrigin: 'top left',
  };

  if (clock.style === 'analog') {
    const size = previewCompact ? 116 : Math.max(120, scaleSize * 2.8);
    const hAngle = ((parts.h24 % 12) + parts.mNum / 60) * 30;
    const mAngle = (parts.mNum + parts.sNum / 60) * 6;
    const sAngle = parts.sNum * 6;
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`} style={wrapperStyle}>
        <svg width={size} height={size} viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="rgba(11,15,24,0.68)" stroke={clock.color} strokeOpacity="0.4" strokeWidth="2" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6;
            return (
              <line
                key={i}
                x1={60 + Math.sin(a) * 44}
                y1={60 - Math.cos(a) * 44}
                x2={60 + Math.sin(a) * 49}
                y2={60 - Math.cos(a) * 49}
                stroke={clock.color}
                strokeOpacity={i % 3 === 0 ? 0.9 : 0.4}
                strokeWidth={i % 3 === 0 ? 2 : 1}
              />
            );
          })}
          <line x1="60" y1="60" x2="60" y2="32" stroke={clock.color} strokeWidth="3.2" strokeLinecap="round" transform={`rotate(${hAngle} 60 60)`} />
          <line x1="60" y1="60" x2="60" y2="21" stroke={clock.color} strokeWidth="2" strokeLinecap="round" transform={`rotate(${mAngle} 60 60)`} />
          {clock.showSeconds && (
            <line x1="60" y1="66" x2="60" y2="16" stroke={clock.gradientEnd} strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${sAngle} 60 60)`} />
          )}
          <circle cx="60" cy="60" r="3" fill={clock.gradientEnd} />
        </svg>
        {dateLine && <div className="text-xs text-white/80 drop-shadow">{dateLine}</div>}
      </div>
    );
  }

  if (clock.style === 'futuristic-circular') {
    const size = previewCompact ? 124 : Math.max(132, scaleSize * 2.9);
    const rH = 34;
    const rM = 43;
    const rS = 52;
    const cH = 2 * Math.PI * rH;
    const cM = 2 * Math.PI * rM;
    const cS = 2 * Math.PI * rS;
    return (
      <div className={`relative inline-flex items-center justify-center ${className}`} style={wrapperStyle}>
        <svg width={size} height={size} viewBox="0 0 120 120" className="-rotate-90">
          <circle cx="60" cy="60" r={rS} fill="rgba(9,13,22,0.55)" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
          <circle cx="60" cy="60" r={rM} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
          <circle cx="60" cy="60" r={rH} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
          <circle cx="60" cy="60" r={rH} fill="none" stroke={clock.color} strokeWidth="3" strokeDasharray={cH} strokeDashoffset={cH * (1 - (parts.h24 % 12) / 12)} strokeLinecap="round" />
          <circle cx="60" cy="60" r={rM} fill="none" stroke={clock.gradientEnd} strokeWidth="3" strokeDasharray={cM} strokeDashoffset={cM * (1 - parts.mNum / 60)} strokeLinecap="round" />
          {clock.showSeconds && (
            <circle cx="60" cy="60" r={rS} fill="none" stroke={clock.color} strokeOpacity="0.65" strokeWidth="2" strokeDasharray={cS} strokeDashoffset={cS * (1 - parts.sNum / 60)} strokeLinecap="round" />
          )}
        </svg>
        <div className="absolute flex flex-col items-center text-center">
          <span className="font-mono text-lg font-semibold tabular-nums" style={{ color: clock.color }}>
            {parts.hour}:{parts.minute}
          </span>
          <span className="text-[10px] text-white/70">{parts.tzLabel}</span>
        </div>
      </div>
    );
  }

  if (clock.style === 'flip') {
    return (
      <div className={`inline-flex flex-col gap-2 ${className}`} style={wrapperStyle}>
        <div className="flex items-center gap-1.5 font-mono tabular-nums">
          {[parts.hour, parts.minute, ...(clock.showSeconds ? [parts.second] : [])].map((seg, idx) => (
            <div
              key={`${idx}-${seg}`}
              className="sf-flip-tick relative flex min-w-[1.85em] items-center justify-center rounded-lg border border-white/15 bg-slate-950/90 px-2.5 py-2 shadow-lg"
              style={{ fontSize: `${Math.max(20, scaleSize * 0.72)}px`, color: clock.color }}
            >
              <span>{seg}</span>
              <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/70" />
            </div>
          ))}
          {!clock.format24h && parts.dayPeriod && (
            <span className="ml-1 text-xs font-medium text-white/75">{parts.dayPeriod}</span>
          )}
        </div>
        {dateLine && <div className="text-xs text-white/80 drop-shadow">{dateLine}</div>}
      </div>
    );
  }

  if (clock.style === 'floating-oval') {
    return (
      <div
        className={`inline-flex flex-col items-center justify-center rounded-full border border-white/20 bg-slate-950/65 px-7 py-3.5 backdrop-blur-md ${className}`}
        style={{
          ...wrapperStyle,
          boxShadow: clock.glowIntensity > 0 ? `0 0 ${Math.round(clock.glowIntensity * 28)}px ${clock.gradientEnd}44` : undefined,
        }}
      >
        <div className="tabular-nums tracking-tight" style={{ ...textStyle, fontSize: `${Math.max(20, scaleSize * 0.62)}px` }}>
          {parts.hour}:{parts.minute}
          {clock.showSeconds && <span className="opacity-75">:{parts.second}</span>}
          {!clock.format24h && <span className="ml-1.5 text-[0.42em] opacity-80">{parts.dayPeriod}</span>}
        </div>
        <div className="mt-0.5 text-[11px] text-white/70">
          {parts.tzLabel}{dateLine ? ` · ${parts.shortDate}` : ''}
        </div>
      </div>
    );
  }

  const housingClass =
    clock.style === 'glass'
      ? 'rounded-2xl border border-white/20 bg-white/10 px-5 py-3.5 backdrop-blur-md'
      : clock.style === 'cyberpunk'
        ? 'rounded-md border border-cyan-400/50 bg-slate-950/80 px-5 py-3 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
        : clock.style === 'holographic'
          ? 'rounded-xl border border-violet-200/25 bg-slate-950/45 px-5 py-3 backdrop-blur-sm'
          : '';

  return (
    <div className={`inline-flex flex-col ${housingClass} ${className}`} style={wrapperStyle}>
      <div
        className={`flex items-baseline tabular-nums leading-none ${
          clock.style === 'large-typography' ? 'tracking-tighter font-bold' : 'tracking-tight'
        }`}
        style={{
          ...textStyle,
          fontSize: clock.style === 'large-typography' ? `${Math.round(scaleSize * 1.25)}px` : `${scaleSize}px`,
          filter:
            clock.style === 'neon'
              ? `drop-shadow(0 0 12px ${clock.gradientEnd}) drop-shadow(0 0 28px ${clock.color}88)`
              : textStyle.filter,
        }}
      >
        <span>{parts.hour}</span>
        <span className="mx-0.5 opacity-80">:</span>
        <span>{parts.minute}</span>
        {clock.showSeconds && (
          <>
            <span className="mx-0.5 text-[0.55em] opacity-65">:</span>
            <span className="text-[0.55em] opacity-80">{parts.second}</span>
          </>
        )}
        {!clock.format24h && parts.dayPeriod && (
          <span className="ml-2 text-[0.3em] font-medium tracking-wider opacity-75">
            {parts.dayPeriod}
          </span>
        )}
      </div>
      {dateLine && (
        <div className="mt-1.5 text-xs font-medium tracking-wide text-white/80 drop-shadow">
          {dateLine}
          <span className="mx-1.5 opacity-50">·</span>
          <span>{parts.tzLabel}</span>
        </div>
      )}
    </div>
  );
}
