/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useScreenForge } from '../services/store';
import { fetchWeatherForCity, type WeatherData } from '../services/weatherService';
import type { WidgetConfig } from '../types/screenforge';

function WeatherWidgetBody({ widget }: { widget: WidgetConfig }) {
  const { updateWidget } = useScreenForge();
  const [cityInput, setCityInput] = useState(widget.settings.city ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<WeatherData | null>(null);

  const loadWeather = async (targetCity: string, units: 'C' | 'F') => {
    const clean = targetCity.trim();
    if (!clean) {
      setError('Enter a city name to fetch live conditions.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWeatherForCity(clean, units);
      setData(res);
      updateWidget(widget.id, { settings: { city: clean, units } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch weather.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (widget.settings.city && !data && !loading) {
      loadWeather(widget.settings.city, widget.settings.units ?? 'C');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const units = widget.settings.units ?? 'C';

  return (
    <div className="flex h-full flex-col gap-2 text-xs">
      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          loadWeather(cityInput, units);
        }}
      >
        <input
          value={cityInput}
          onChange={(e) => setCityInput(e.target.value)}
          placeholder="City (e.g. Tokyo)"
          className="min-w-0 flex-1 rounded-md border border-white/15 bg-black/25 px-2 py-1 text-xs text-inherit placeholder:text-white/40 focus:border-sky-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => {
            const next = units === 'C' ? 'F' : 'C';
            updateWidget(widget.id, { settings: { units: next } });
            if (cityInput.trim()) loadWeather(cityInput, next);
          }}
          className="rounded-md border border-white/15 px-2 py-1 font-mono text-[11px] hover:bg-white/10 cursor-pointer"
        >
          °{units}
        </button>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-sky-400 px-2 py-1 text-slate-950 hover:opacity-90 disabled:opacity-50 cursor-pointer"
          title="Load live weather"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </form>

      {error && <p className="text-[11px] text-amber-300">{error}</p>}

      {!data && !loading && !error && (
        <p className="mt-2 text-[11px] opacity-70">
          Powered by Open-Meteo when you enter a location. No fake weather data is shown.
        </p>
      )}

      {data && (
        <div className="flex flex-1 flex-col justify-between gap-2">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-display text-3xl font-semibold tabular-nums leading-none">
                {data.temperature}°{data.units}
              </div>
              <div className="mt-1 text-[11px] opacity-80">
                {data.location} · {data.condition}
              </div>
            </div>
            <div className="text-right font-mono text-[11px] opacity-75 tabular-nums">
              <div>Humidity {data.humidity}%</div>
              <div>Wind {data.windSpeedKmh} km/h</div>
            </div>
          </div>
          {data.forecast.length > 0 && (
            <div className="grid grid-cols-3 gap-1 border-t border-white/10 pt-2 text-center font-mono text-[10px] tabular-nums">
              {data.forecast.map((d) => (
                <div key={d.date}>
                  <div className="opacity-65">{d.date.slice(5)}</div>
                  <div className="mt-0.5 font-medium">
                    {d.tempMax}° / {d.tempMin}°
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SystemMonitorWidgetBody() {
  const { systemMetrics, refreshMetrics } = useScreenForge();
  const isElectron = systemMetrics?.source === 'electron';

  const rows: { label: string; value: string }[] = [
    { label: 'CPU Threads', value: systemMetrics?.cpuCores ? `${systemMetrics.cpuCores}` : 'Unavailable' },
    { label: 'CPU Usage', value: systemMetrics?.cpuUsagePct !== null && systemMetrics?.cpuUsagePct !== undefined ? `${systemMetrics.cpuUsagePct}%` : 'Desktop App' },
    { label: 'RAM Total', value: systemMetrics?.memoryTotalGb ? `${systemMetrics.memoryTotalGb} GB` : 'Unavailable' },
    { label: 'RAM Used', value: systemMetrics?.memoryUsedPct !== null && systemMetrics?.memoryUsedPct !== undefined ? `${systemMetrics.memoryUsedPct}%` : 'Desktop App' },
    { label: 'GPU / Disk', value: systemMetrics?.gpuUsagePct !== null && systemMetrics?.gpuUsagePct !== undefined ? `${systemMetrics.gpuUsagePct}%` : 'Desktop App' },
    { label: 'Display', value: systemMetrics ? `${systemMetrics.screenResolution} @${systemMetrics.devicePixelRatio}x` : 'Loading...' },
  ];

  return (
    <div className="flex h-full flex-col justify-between text-xs">
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between border-b border-white/8 pb-1">
            <span className="opacity-70">{r.label}</span>
            <span className="font-mono tabular-nums font-medium">{r.value}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[10px] opacity-65">
        <span>{isElectron ? 'Native OS telemetry' : 'Browser preview (no mock stats)'}</span>
        <button
          type="button"
          onClick={refreshMetrics}
          className="inline-flex items-center gap-1 rounded border border-white/15 px-1.5 py-0.5 hover:bg-white/10 cursor-pointer"
        >
          <RefreshCw className="h-2.5 w-2.5" /> Refresh
        </button>
      </div>
    </div>
  );
}

function CalendarWidgetBody() {
  const { state, addCalendarEvent, deleteCalendarEvent } = useScreenForge();
  const today = new Date();
  const [selectedDay, setSelectedDay] = useState(today.toISOString().slice(0, 10));
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('14:00');

  const year = today.getFullYear();
  const month = today.getMonth();
  const monthName = today.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = today.toISOString().slice(0, 10);

  const dayEvents = state.calendarEvents.filter((e) => e.date === selectedDay);

  return (
    <div className="flex h-full flex-col gap-2 text-xs">
      <div className="flex items-center justify-between font-medium">
        <span>{monthName}</span>
        <span className="font-mono text-[10px] opacity-70">{selectedDay}</span>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] opacity-60">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center font-mono text-[10px] tabular-nums">
        {Array.from({ length: firstDow }).map((_, i) => (
          <div key={`b-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const hasEvt = state.calendarEvents.some((e) => e.date === iso);
          const isToday = iso === todayIso;
          const isSel = iso === selectedDay;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => setSelectedDay(iso)}
              className={`rounded py-0.5 transition-colors cursor-pointer ${
                isSel
                  ? 'bg-sky-400 text-slate-950 font-semibold'
                  : isToday
                    ? 'border border-sky-400/60 font-semibold'
                    : hasEvt
                      ? 'bg-white/12'
                      : 'hover:bg-white/10'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="mt-1 max-h-16 space-y-1 overflow-y-auto border-t border-white/10 pt-1.5">
        {dayEvents.length === 0 ? (
          <div className="text-[10px] opacity-60">No events on {selectedDay}.</div>
        ) : (
          dayEvents.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate">
                <span className="font-mono opacity-65">{e.time}</span> {e.title}
              </span>
              <button type="button" onClick={() => deleteCalendarEvent(e.id)} className="opacity-50 hover:opacity-100 cursor-pointer">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))
        )}
      </div>

      <form
        className="mt-auto flex gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          addCalendarEvent(selectedDay, title, time);
          setTitle('');
        }}
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add reminder"
          className="min-w-0 flex-1 rounded border border-white/15 bg-black/25 px-2 py-1 text-[11px] focus:border-sky-400 focus:outline-none"
        />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="w-20 rounded border border-white/15 bg-black/25 px-1 py-1 font-mono text-[10px]"
        />
        <button type="submit" className="rounded bg-sky-400 px-1.5 text-slate-950 cursor-pointer" title="Add event">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}

function NotesWidgetBody() {
  const { state, addNote, updateNote, deleteNote } = useScreenForge();
  const [draft, setDraft] = useState('');
  const sorted = useMemo(
    () => [...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    [state.notes]
  );

  return (
    <div className="flex h-full flex-col gap-2 text-xs">
      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          addNote(draft.slice(0, 28), draft);
          setDraft('');
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="New quick note..."
          className="min-w-0 flex-1 rounded border border-white/15 bg-black/25 px-2 py-1 text-xs focus:border-sky-400 focus:outline-none"
        />
        <button type="submit" className="rounded bg-sky-400 px-2 text-slate-950 cursor-pointer" title="Add note">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </form>
      <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        {sorted.map((note) => (
          <div key={note.id} className="rounded-md border border-white/10 bg-black/20 p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{note.title}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateNote(note.id, { pinned: !note.pinned })}
                  className={`cursor-pointer ${note.pinned ? 'text-sky-400' : 'opacity-50 hover:opacity-100'}`}
                  title="Pin note"
                >
                  <Pin className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteNote(note.id)}
                  className="opacity-50 hover:text-rose-400 hover:opacity-100 cursor-pointer"
                  title="Delete note"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] opacity-75">{note.content}</p>
          </div>
        ))}
        {sorted.length === 0 && <div className="text-[11px] opacity-60">No notes saved yet.</div>}
      </div>
    </div>
  );
}

function ProductivityWidgetBody({ widget }: { widget: WidgetConfig }) {
  const { state, addTodo, toggleTodo, deleteTodo } = useScreenForge();
  const [text, setText] = useState('');
  const doneCount = state.todos.filter((t) => t.done).length;
  const goal = widget.settings.dailyGoal ?? 4;
  const pct = Math.min(100, Math.round((doneCount / Math.max(1, goal)) * 100));

  return (
    <div className="flex h-full flex-col gap-2 text-xs">
      <div>
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="opacity-70">Daily goal</span>
          <span className="font-mono tabular-nums">{doneCount}/{goal} tasks</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-sky-400 transition-all duration-200" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          addTodo(text);
          setText('');
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add task..."
          className="min-w-0 flex-1 rounded border border-white/15 bg-black/25 px-2 py-1 text-xs focus:border-sky-400 focus:outline-none"
        />
        <button type="submit" className="rounded bg-sky-400 px-2 text-slate-950 cursor-pointer">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </form>

      <div className="flex-1 space-y-1 overflow-y-auto">
        {state.todos.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-2 py-0.5">
            <button
              type="button"
              onClick={() => toggleTodo(t.id)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
            >
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${t.done ? 'border-sky-400 bg-sky-400 text-slate-950' : 'border-white/25'}`}>
                {t.done && <Check className="h-2.5 w-2.5" />}
              </span>
              <span className={`truncate text-[11px] ${t.done ? 'line-through opacity-50' : ''}`}>{t.text}</span>
            </button>
            <button type="button" onClick={() => deleteTodo(t.id)} className="opacity-40 hover:opacity-100 cursor-pointer">
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimerWidgetBody({ widget }: { widget: WidgetConfig }) {
  const [mode, setMode] = useState<'pomodoro' | 'countdown' | 'stopwatch'>('pomodoro');
  const [running, setRunning] = useState(false);
  const initialSec = mode === 'pomodoro' ? (widget.settings.pomodoroMinutes ?? 25) * 60 : mode === 'countdown' ? 300 : 0;
  const [seconds, setSeconds] = useState(initialSec);

  useEffect(() => {
    setRunning(false);
    setSeconds(mode === 'pomodoro' ? (widget.settings.pomodoroMinutes ?? 25) * 60 : mode === 'countdown' ? 300 : 0);
  }, [mode, widget.settings.pomodoroMinutes]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeconds((s) => {
        if (mode === 'stopwatch') return s + 1;
        if (s <= 1) {
          setRunning(false);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('ScreenForge Timer', { body: `${mode === 'pomodoro' ? 'Pomodoro' : 'Countdown'} session complete.` });
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, running]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="flex h-full flex-col justify-between gap-2 text-xs">
      <div className="flex gap-1 rounded-md bg-black/25 p-0.5 text-[10px]">
        {(['pomodoro', 'countdown', 'stopwatch'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 rounded px-1.5 py-1 capitalize cursor-pointer ${mode === m ? 'bg-white/15 font-medium' : 'opacity-65 hover:opacity-100'}`}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="my-2 text-center font-mono text-4xl font-semibold tabular-nums tracking-tight">
        {mins}:{secs}
      </div>
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1 rounded-md bg-sky-400 px-3 py-1.5 text-xs font-medium text-slate-950 cursor-pointer"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSeconds(initialSec);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 text-xs hover:bg-white/10 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
    </div>
  );
}

function MusicWidgetBody() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [trackName, setTrackName] = useState<string | null>(null);
  const [trackUrl, setTrackUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (trackUrl) URL.revokeObjectURL(trackUrl);
    };
  }, [trackUrl]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (trackUrl) URL.revokeObjectURL(trackUrl);
    const nextUrl = URL.createObjectURL(file);
    setTrackUrl(nextUrl);
    setTrackName(file.name.replace(/\.[^.]+$/, ''));
    setPlaying(false);
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !trackUrl) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().then(() => setPlaying(true)).catch(() => undefined);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between gap-2 text-xs">
      <div className="truncate font-medium">
        {trackName ?? 'No local track loaded'}
      </div>
      <p className="text-[10px] opacity-65">
        Global Spotify/Windows media session control requires the Windows Electron integration. Load a local audio file below to play directly.
      </p>
      {trackUrl && (
        <audio
          ref={audioRef}
          src={trackUrl}
          onEnded={() => setPlaying(false)}
          className="hidden"
        />
      )}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          disabled={!trackUrl}
          className="inline-flex items-center gap-1 rounded-md bg-sky-400 px-3 py-1.5 text-slate-950 font-medium disabled:opacity-40 cursor-pointer"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <label className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 hover:bg-white/10 cursor-pointer">
          <Upload className="h-3 w-3" /> Load audio
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>
      </div>
    </div>
  );
}

function NetworkWidgetBody() {
  const { systemMetrics, refreshMetrics } = useScreenForge();
  return (
    <div className="flex h-full flex-col justify-between text-xs">
      <div className="space-y-1.5">
        <div className="flex justify-between border-b border-white/8 pb-1">
          <span className="opacity-70">Connection</span>
          <span className="font-medium">{systemMetrics?.online ? 'Connected' : 'Offline'}</span>
        </div>
        <div className="flex justify-between border-b border-white/8 pb-1">
          <span className="opacity-70">Link Type</span>
          <span className="font-mono uppercase">{systemMetrics?.effectiveConnection ?? 'Unavailable'}</span>
        </div>
        <div className="flex justify-between border-b border-white/8 pb-1">
          <span className="opacity-70">Downlink Est.</span>
          <span className="font-mono tabular-nums">{systemMetrics?.downlinkMbps !== null && systemMetrics?.downlinkMbps !== undefined ? `${systemMetrics.downlinkMbps} Mbps` : 'Unavailable'}</span>
        </div>
        <div className="flex justify-between">
          <span className="opacity-70">Latency (RTT)</span>
          <span className="font-mono tabular-nums">{systemMetrics?.rttMs !== null && systemMetrics?.rttMs !== undefined ? `${systemMetrics.rttMs} ms` : 'Unavailable'}</span>
        </div>
      </div>
      <button type="button" onClick={refreshMetrics} className="mt-2 self-end rounded border border-white/15 px-2 py-0.5 text-[10px] hover:bg-white/10 cursor-pointer">
        Re-check
      </button>
    </div>
  );
}

function BatteryWidgetBody() {
  const { systemMetrics } = useScreenForge();
  const lvl = systemMetrics?.batteryLevelPct;
  return (
    <div className="flex h-full flex-col justify-between text-xs">
      {lvl !== null && lvl !== undefined ? (
        <>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-3xl font-semibold tabular-nums">{lvl}%</span>
            <span className="opacity-75">{systemMetrics?.batteryCharging ? 'Charging' : 'On battery'}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div className={`h-full transition-all ${lvl <= 20 && !systemMetrics?.batteryCharging ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${lvl}%` }} />
          </div>
          <div className="text-[11px] opacity-70">
            {lvl <= 25 && !systemMetrics?.batteryCharging
              ? 'Power-saving reminder: pause live wallpapers to extend battery.'
              : 'Battery level looks healthy.'}
          </div>
        </>
      ) : (
        <div className="space-y-1.5">
          <div className="font-medium">Battery status unavailable</div>
          <p className="text-[11px] opacity-70">
            This browser or desktop workstation did not expose a battery sensor. Desktop Electron reports live charge levels on Windows laptops.
          </p>
        </div>
      )}
    </div>
  );
}

function WorldClockWidgetBody({ widget }: { widget: WidgetConfig }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  const zones = widget.settings.timezones ?? ['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'];

  return (
    <div className="space-y-1.5 text-xs">
      {zones.map((tz) => {
        let formatted = '--:--';
        try {
          formatted = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }).format(now);
        } catch {
          formatted = 'Invalid TZ';
        }
        return (
          <div key={tz} className="flex items-center justify-between border-b border-white/8 pb-1">
            <span className="truncate opacity-75">{tz.split('/').pop()?.replace('_', ' ')}</span>
            <span className="font-mono text-sm font-medium tabular-nums">{formatted}</span>
          </div>
        );
      })}
    </div>
  );
}

export function WidgetRenderer({ widget }: { widget: WidgetConfig }) {
  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden border p-3.5 shadow-lg"
      style={{
        backgroundColor: `${widget.backgroundColor}${Math.round(widget.opacity * 255).toString(16).padStart(2, '0')}`,
        borderColor: widget.borderColor,
        color: widget.textColor,
        borderRadius: `${widget.borderRadius}px`,
        backdropFilter: widget.blur > 0 ? `blur(${widget.blur}px)` : undefined,
        fontFamily: `'${widget.fontFamily}', system-ui, sans-serif`,
      }}
    >
      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
        <span className="text-[11px] font-semibold tracking-wide opacity-90">{widget.title}</span>
        {widget.pinned && <Pin className="h-3 w-3 opacity-50" />}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {widget.type === 'weather' && <WeatherWidgetBody widget={widget} />}
        {widget.type === 'system-monitor' && <SystemMonitorWidgetBody />}
        {widget.type === 'calendar' && <CalendarWidgetBody />}
        {widget.type === 'notes' && <NotesWidgetBody />}
        {widget.type === 'productivity' && <ProductivityWidgetBody widget={widget} />}
        {widget.type === 'timer' && <TimerWidgetBody widget={widget} />}
        {widget.type === 'music' && <MusicWidgetBody />}
        {widget.type === 'network' && <NetworkWidgetBody />}
        {widget.type === 'battery' && <BatteryWidgetBody />}
        {widget.type === 'world-clock' && <WorldClockWidgetBody widget={widget} />}
      </div>
    </div>
  );
}
