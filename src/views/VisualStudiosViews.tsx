/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import {
  Copy,
  Download,
  Heart,
  Monitor,
  Pause,
  Play,
  Plus,
  Shuffle,
  Trash2,
  Upload,
} from 'lucide-react';
import { LiveWallpaperCanvas } from '../components/LiveWallpaperCanvas';
import { Button, NoticeBanner, Panel, SectionHeader, SelectField, SliderField, ToggleSwitch } from '../components/ui';
import { ANIMATION_PRESETS, CLOCK_STYLE_LIBRARY, LIVE_WALLPAPER_CATALOG, ORB_ANIMATION_LIBRARY } from '../data/presets';
import { isSafeMediaUrl } from '../services/schemaValidation';
import { useScreenForge } from '../services/store';
import { downloadTextFile, duplicateTheme, exportThemeJson, importThemeJson } from '../services/themeEngine';
import type { AnimationPresetId, ClockStyleId, OrbAnimationId, ScreenForgeTheme, WallpaperItem } from '../types/screenforge';

export function WallpaperStudioView() {
  const {
    state,
    activeWallpaper,
    addWallpaper,
    updateWallpaper,
    deleteWallpaper,
    setActiveWallpaper,
    applyWallpaperToWindowsDesktop,
    updateWallpaperSettings,
  } = useScreenForge();

  const [collectionFilter, setCollectionFilter] = useState<string>('All');
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [desktopStatus, setDesktopStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [applyingDesktop, setApplyingDesktop] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleApplyToWindowsDesktop = async () => {
    setApplyingDesktop(true);
    try {
      const res = await applyWallpaperToWindowsDesktop(activeWallpaper);
      setDesktopStatus(res);
    } finally {
      setApplyingDesktop(false);
    }
  };

  const collections = ['All', 'Favorites', ...Array.from(new Set(state.wallpapers.map((w) => w.collection)))];
  const filtered = state.wallpapers.filter((w) => {
    if (collectionFilter === 'All') return true;
    if (collectionFilter === 'Favorites') return w.favorite;
    return w.collection === collectionFilter;
  });

  const handleLocalImport = (file: File | undefined) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(file.name);
    const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name);
    const allowed = /\.(jpg|jpeg|png|webp|bmp|gif|mp4|webm)$/i.test(file.name);
    if (!allowed) {
      setUrlError('Supported formats: JPG, JPEG, PNG, WEBP, BMP, GIF, MP4, WebM.');
      return;
    }
    setUrlError(null);
    const objectUrl = URL.createObjectURL(file);
    const item: WallpaperItem = {
      id: `wp-local-${Date.now().toString(36)}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      kind: isVideo ? 'video' : isGif ? 'gif' : 'image',
      src: objectUrl,
      mimeType: file.type || (isVideo ? 'video/mp4' : 'image/png'),
      collection: 'Imported',
      favorite: false,
      addedAt: new Date().toISOString(),
      cropX: 50,
      cropY: 50,
      zoom: 1,
      sourceLabel: 'Local file (session only)',
    };
    addWallpaper(item);
  };

  const handleUrlImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeMediaUrl(urlInput)) {
      setUrlError('Only HTTPS image/video URLs are accepted for safety.');
      return;
    }
    setUrlError(null);
    const clean = urlInput.trim();
    const isVideo = /\.(mp4|webm)(\?|$)/i.test(clean);
    const isGif = /\.gif(\?|$)/i.test(clean);
    addWallpaper({
      id: `wp-url-${Date.now().toString(36)}`,
      name: 'Configured Remote Wallpaper',
      kind: isVideo ? 'video' : isGif ? 'gif' : 'image',
      src: clean,
      mimeType: isVideo ? 'video/mp4' : 'image/jpeg',
      collection: 'Custom Sources',
      favorite: false,
      addedAt: new Date().toISOString(),
      cropX: 50,
      cropY: 50,
      zoom: 1,
      sourceLabel: 'User-configured URL',
    });
    setUrlInput('');
  };

  const pickRandom = () => {
    const others = state.wallpapers.filter((w) => w.id !== activeWallpaper.id);
    const next = others[Math.floor(Math.random() * others.length)] ?? activeWallpaper;
    setActiveWallpaper(next.id);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Wallpaper Studio"
        description="Import local images, GIFs, or videos, build slideshows and playlists, adjust crop and color grading, and assign per-monitor backdrops."
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={pickRandom}>
              <Shuffle className="h-3.5 w-3.5" /> Random
            </Button>
            <Button size="sm" variant="primary" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Import File
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.bmp,.gif,.mp4,.webm"
              className="hidden"
              onChange={(e) => handleLocalImport(e.target.files?.[0])}
            />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel className="space-y-4 xl:col-span-7">
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10">
            <LiveWallpaperCanvas
              wallpaper={activeWallpaper}
              settings={state.wallpaperSettings}
              paused={!state.wallpaperSettings.livePlaying}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sf-text-muted)]">
            <div>
              <span className="font-medium text-[var(--sf-text)]">{activeWallpaper.name}</span>
              <span className="mx-1.5">·</span>
              <span>{activeWallpaper.kind.toUpperCase()} · {activeWallpaper.sourceLabel}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="primary"
                disabled={applyingDesktop}
                onClick={handleApplyToWindowsDesktop}
              >
                <Monitor className="h-3.5 w-3.5" />
                {applyingDesktop ? 'Applying...' : 'Apply to Windows Desktop'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => updateWallpaperSettings({ livePlaying: !state.wallpaperSettings.livePlaying })}
              >
                {state.wallpaperSettings.livePlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {state.wallpaperSettings.livePlaying ? 'Pause' : 'Play'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => updateWallpaper(activeWallpaper.id, { favorite: !activeWallpaper.favorite })}
              >
                <Heart className={`h-3.5 w-3.5 ${activeWallpaper.favorite ? 'fill-rose-400 text-rose-400' : ''}`} />
                Favorite
              </Button>
            </div>
          </div>

          {desktopStatus && (
            <NoticeBanner
              tone={desktopStatus.ok ? 'info' : 'warning'}
              title={desktopStatus.ok ? 'Windows Desktop Updated' : 'Desktop Wallpaper Note'}
            >
              {desktopStatus.message}
            </NoticeBanner>
          )}

          <form onSubmit={handleUrlImport} className="flex flex-wrap gap-2 border-t border-[var(--sf-border)] pt-3">
            <input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Optional HTTPS wallpaper URL (user-provided only)"
              className="min-w-0 flex-1 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-1.5 text-xs text-[var(--sf-text)]"
            />
            <Button size="sm" variant="secondary" type="submit">Add URL</Button>
          </form>
          {urlError && <p className="text-xs text-amber-400">{urlError}</p>}
        </Panel>

        <Panel className="space-y-3 xl:col-span-5">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Crop, Effects & Performance</h2>
          <div className="grid grid-cols-2 gap-x-4">
            <SliderField label="Crop X" value={activeWallpaper.cropX} min={0} max={100} unit="%" onChange={(cropX) => updateWallpaper(activeWallpaper.id, { cropX })} />
            <SliderField label="Crop Y" value={activeWallpaper.cropY} min={0} max={100} unit="%" onChange={(cropY) => updateWallpaper(activeWallpaper.id, { cropY })} />
            <SliderField label="Zoom" value={activeWallpaper.zoom} min={1} max={1.8} step={0.02} formatValue={(v) => `${v.toFixed(2)}×`} onChange={(zoom) => updateWallpaper(activeWallpaper.id, { zoom })} />
            <SliderField label="Blur" value={state.wallpaperSettings.blur} min={0} max={24} unit=" px" onChange={(blur) => updateWallpaperSettings({ blur })} />
            <SliderField label="Brightness" value={state.wallpaperSettings.brightness} min={40} max={150} unit="%" onChange={(brightness) => updateWallpaperSettings({ brightness })} />
            <SliderField label="Contrast" value={state.wallpaperSettings.contrast} min={50} max={160} unit="%" onChange={(contrast) => updateWallpaperSettings({ contrast })} />
            <SliderField label="Saturation" value={state.wallpaperSettings.saturation} min={0} max={200} unit="%" onChange={(saturation) => updateWallpaperSettings({ saturation })} />
            <SliderField label="Tint Opacity" value={state.wallpaperSettings.overlayOpacity} min={0} max={0.7} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(overlayOpacity) => updateWallpaperSettings({ overlayOpacity })} />
          </div>

          <div className="divide-y divide-[var(--sf-border)] border-t border-[var(--sf-border)] pt-2">
            <ToggleSwitch label="Slideshow Playback" description={`Rotate playlist every ${state.wallpaperSettings.slideshowIntervalSec}s`} checked={state.wallpaperSettings.slideshowEnabled} onChange={(slideshowEnabled) => updateWallpaperSettings({ slideshowEnabled })} />
            <ToggleSwitch label="Pause on Full-Screen Gaming" checked={state.wallpaperSettings.pauseOnFullscreen} onChange={(pauseOnFullscreen) => updateWallpaperSettings({ pauseOnFullscreen })} />
            <ToggleSwitch label="Pause Live Effects on Battery" checked={state.wallpaperSettings.pauseOnBattery} onChange={(pauseOnBattery) => updateWallpaperSettings({ pauseOnBattery })} />
            <ToggleSwitch label="Reduce Frame Rate When Inactive" checked={state.wallpaperSettings.reduceFpsInactive} onChange={(reduceFpsInactive) => updateWallpaperSettings({ reduceFpsInactive })} />
          </div>
          <SelectField
            label="Slideshow Order"
            value={state.wallpaperSettings.slideshowOrder}
            options={[
              { value: 'sequential', label: 'Sequential' },
              { value: 'random', label: 'Random' },
            ]}
            onChange={(slideshowOrder) => updateWallpaperSettings({ slideshowOrder })}
          />
        </Panel>
      </div>

      {/* Collection Filters & Grid */}
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Library ({filtered.length})</h2>
          <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--sf-surface-elevated)] p-1">
            {collections.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCollectionFilter(c)}
                className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                  collectionFilter === c
                    ? 'bg-[var(--sf-surface)] text-[var(--sf-text)] shadow-sm'
                    : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((wp) => {
            const isActive = wp.id === activeWallpaper.id;
            const inPlaylist = state.wallpaperSettings.playlistIds.includes(wp.id);
            return (
              <div
                key={wp.id}
                className={`overflow-hidden rounded-xl border bg-[var(--sf-surface-elevated)] ${
                  isActive ? 'border-[var(--sf-accent)]' : 'border-[var(--sf-border)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveWallpaper(wp.id)}
                  className="block aspect-video w-full overflow-hidden cursor-pointer"
                >
                  <LiveWallpaperCanvas
                    wallpaper={wp}
                    settings={{ ...state.wallpaperSettings, blur: 0, brightness: 100, contrast: 100, overlayOpacity: 0 }}
                    paused={!isActive}
                  />
                </button>
                <div className="p-3">
                  <div className="truncate text-sm font-medium text-[var(--sf-text)]">{wp.name}</div>
                  <div className="mt-0.5 text-xs text-[var(--sf-text-muted)]">
                    {wp.collection} · {wp.kind.toUpperCase()}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        const next = inPlaylist
                          ? state.wallpaperSettings.playlistIds.filter((id) => id !== wp.id)
                          : [...state.wallpaperSettings.playlistIds, wp.id];
                        updateWallpaperSettings({ playlistIds: next });
                      }}
                      className="text-[var(--sf-accent)] hover:underline cursor-pointer"
                    >
                      {inPlaylist ? 'In playlist' : 'Add to playlist'}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateWallpaper(wp.id, { favorite: !wp.favorite })}
                        className="p-1 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                        aria-label="Toggle favorite"
                      >
                        <Heart className={`h-3.5 w-3.5 ${wp.favorite ? 'fill-rose-400 text-rose-400' : ''}`} />
                      </button>
                      {state.wallpapers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteWallpaper(wp.id)}
                          className="p-1 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                          aria-label="Delete wallpaper"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

export function LiveWallpapersView() {
  const { state, activeWallpaper, setActiveWallpaper, updateWallpaperSettings } = useScreenForge();
  const liveItems = state.wallpapers.filter((w) => w.kind === 'live' || w.kind === 'video' || w.kind === 'gif');

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Live Wallpapers"
        description="Lightweight procedural canvas shaders and video loop backdrops with automatic battery and inactive-state throttling."
        actions={
          <Button
            size="sm"
            variant="primary"
            onClick={() => updateWallpaperSettings({ livePlaying: !state.wallpaperSettings.livePlaying })}
          >
            {state.wallpaperSettings.livePlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {state.wallpaperSettings.livePlaying ? 'Pause Live Motion' : 'Resume Live Motion'}
          </Button>
        }
      />

      <Panel className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label="Playback Speed"
          value={state.wallpaperSettings.playbackRate}
          min={0.25}
          max={2}
          step={0.05}
          formatValue={(v) => `${v.toFixed(2)}×`}
          onChange={(playbackRate) => updateWallpaperSettings({ playbackRate })}
        />
        <ToggleSwitch
          label="Mute Video Audio"
          checked={state.wallpaperSettings.muted}
          onChange={(muted) => updateWallpaperSettings({ muted })}
        />
        <ToggleSwitch
          label="Pause on Battery Power"
          checked={state.wallpaperSettings.pauseOnBattery}
          onChange={(pauseOnBattery) => updateWallpaperSettings({ pauseOnBattery })}
        />
      </Panel>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {liveItems.map((wp) => {
          const meta = LIVE_WALLPAPER_CATALOG.find((c) => c.id === wp.liveId);
          const active = activeWallpaper.id === wp.id;
          return (
            <Panel key={wp.id} className={`flex flex-col gap-3 p-4 ${active ? 'border-[var(--sf-accent)]' : ''}`}>
              <div className="aspect-video overflow-hidden rounded-lg border border-white/10">
                <LiveWallpaperCanvas
                  wallpaper={wp}
                  settings={{ ...state.wallpaperSettings, blur: 0, overlayOpacity: 0.08 }}
                  paused={!state.wallpaperSettings.livePlaying}
                />
              </div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[var(--sf-text)]">{wp.name}</h3>
                  <p className="mt-0.5 text-xs text-[var(--sf-text-muted)]">
                    {meta?.description ?? wp.sourceLabel}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={active ? 'primary' : 'secondary'}
                  onClick={() => setActiveWallpaper(wp.id)}
                >
                  {active ? 'Active' : 'Apply'}
                </Button>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

export function SkinGalleryView() {
  const { state, allThemes, applyTheme, saveCustomTheme, deleteCustomTheme, setSection } = useScreenForge();
  const [category, setCategory] = useState('All');

  const categories = ['All', 'Signature', 'Vibrant', 'Minimal', 'Organic', 'Custom'];
  const list = allThemes.filter((t) => category === 'All' || t.category === category);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Skin Gallery"
        description="Apply any of the 15 built-in ScreenForge skins or your custom JSON themes across the orb, clock, widgets, wallpaper, and UI."
        actions={
          <Button size="sm" variant="primary" onClick={() => setSection('theme-editor')}>
            Open Theme Editor
          </Button>
        }
      />

      <NoticeBanner title="Local Theme Library">
        ScreenForge ships with 15 curated built-in themes and supports safe JSON import/export. An online community marketplace is not connected in this local build — no external theme server is simulated.
      </NoticeBanner>

      <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--sf-surface-elevated)] p-1 w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              category === cat ? 'bg-[var(--sf-surface)] text-[var(--sf-text)] shadow-sm' : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((theme) => {
          const active = state.activeThemeId === theme.id;
          return (
            <Panel key={theme.id} className={`flex flex-col justify-between gap-4 p-4 ${active ? 'border-[var(--sf-accent)]' : ''}`}>
              <div>
                {/* Palette swatch preview */}
                <div
                  className="mb-3 flex h-20 items-end justify-between rounded-lg border border-white/10 p-3"
                  style={{
                    background: `linear-gradient(135deg, ${theme.colors.canvas} 0%, ${theme.colors.elevated} 100%)`,
                  }}
                >
                  <div className="h-7 w-14 rounded-full border border-white/25" style={{ background: `linear-gradient(90deg, ${theme.orb.colors[0]}, ${theme.orb.colors[1] ?? theme.orb.colors[0]})` }} />
                  <span className="font-mono text-xs tabular-nums" style={{ color: theme.clock.color }}>
                    09:41
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[var(--sf-text)]">{theme.name}</h3>
                  <span className="text-xs text-[var(--sf-text-muted)]">
                    {theme.mode === 'dark' ? 'Dark' : 'Light'} · {theme.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--sf-text-muted)]">{theme.description}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sf-border)] pt-3">
                <Button size="sm" variant={active ? 'primary' : 'secondary'} onClick={() => applyTheme(theme.id)}>
                  {active ? 'Active' : 'Apply Theme'}
                </Button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Duplicate & customize"
                    onClick={() => saveCustomTheme(duplicateTheme(theme))}
                    className="rounded p-1.5 text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)] hover:text-[var(--sf-text)] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Export JSON"
                    onClick={() => downloadTextFile(`${theme.id}.screenforge.json`, exportThemeJson(theme))}
                    className="rounded p-1.5 text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)] hover:text-[var(--sf-text)] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  {!theme.builtIn && (
                    <button
                      type="button"
                      title="Delete custom theme"
                      onClick={() => deleteCustomTheme(theme.id)}
                      className="rounded p-1.5 text-[var(--sf-text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

export function ThemeEditorView() {
  const { activeTheme, saveCustomTheme, applyTheme, deleteCustomTheme, state } = useScreenForge();
  const [draft, setDraft] = useState<ScreenForgeTheme>(() => duplicateTheme(activeTheme));
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveAndApply = () => {
    const clean: ScreenForgeTheme = {
      ...draft,
      builtIn: false,
      category: 'Custom',
      createdAt: new Date().toISOString(),
    };
    saveCustomTheme(clean);
    applyTheme(clean.id);
    setStatus(`Saved and applied "${clean.name}".`);
    setError(null);
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const res = importThemeJson(text);
    if (!res.ok) {
      setError(res.error);
      setStatus(null);
      return;
    }
    setDraft(res.theme);
    saveCustomTheme(res.theme);
    setError(null);
    setStatus(
      res.warnings.length > 0
        ? `Imported "${res.theme.name}" with safety notes: ${res.warnings.join(' ')}`
        : `Imported "${res.theme.name}" successfully.`
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Theme Editor"
        description="Build custom JSON themes, duplicate or rename palettes, and import/export safely (scripts inside imported files are never executed)."
        actions={
          <>
            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--sf-text)] hover:border-sky-400/40 cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Import JSON
              <input type="file" accept=".json" className="hidden" onChange={(e) => handleImport(e.target.files?.[0])} />
            </label>
            <Button size="sm" variant="secondary" onClick={() => downloadTextFile(`${draft.id}.screenforge.json`, exportThemeJson(draft))}>
              <Download className="h-3.5 w-3.5" /> Export JSON
            </Button>
            <Button size="sm" variant="primary" onClick={handleSaveAndApply}>
              <Plus className="h-3.5 w-3.5" /> Save & Apply
            </Button>
          </>
        }
      />

      {status && <NoticeBanner title="Theme Update">{status}</NoticeBanner>}
      {error && <NoticeBanner tone="warning" title="Import Rejected">{error}</NoticeBanner>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel className="space-y-4 xl:col-span-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block text-[var(--sf-text-muted)]">Theme Name</span>
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-sm text-[var(--sf-text)]"
              />
            </label>
            <SelectField
              label="Appearance Mode"
              value={draft.mode}
              options={[
                { value: 'dark', label: 'Dark Mode' },
                { value: 'light', label: 'Light Mode' },
              ]}
              onChange={(mode) => setDraft({ ...draft, mode })}
            />
          </div>

          <label className="block text-xs">
            <span className="mb-1 block text-[var(--sf-text-muted)]">Description</span>
            <input
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-sm text-[var(--sf-text)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(['canvas', 'surface', 'elevated', 'text', 'muted', 'accent'] as const).map((key) => (
              <label key={key} className="flex items-center gap-2 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] p-2 text-xs">
                <input
                  type="color"
                  value={draft.colors[key]}
                  onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors, [key]: e.target.value } })}
                  className="h-6 w-8 bg-transparent cursor-pointer"
                />
                <span className="capitalize text-[var(--sf-text-muted)]">{key}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Orb Animation"
              value={draft.orb.animation}
              options={ORB_ANIMATION_LIBRARY.map((a) => ({ value: a.id, label: a.name }))}
              onChange={(animation) => setDraft({ ...draft, orb: { ...draft.orb, animation: animation as OrbAnimationId } })}
            />
            <SelectField
              label="Clock Style"
              value={draft.clock.style}
              options={CLOCK_STYLE_LIBRARY.map((c) => ({ value: c.id, label: c.name }))}
              onChange={(style) => setDraft({ ...draft, clock: { ...draft.clock, style: style as ClockStyleId } })}
            />
            <SelectField
              label="Animation Preset"
              value={draft.animationPreset}
              options={(Object.keys(ANIMATION_PRESETS) as AnimationPresetId[]).map((id) => ({ value: id, label: ANIMATION_PRESETS[id].label }))}
              onChange={(animationPreset) => setDraft({ ...draft, animationPreset })}
            />
            <SliderField
              label="Corner Radius"
              value={draft.borderRadius}
              min={0}
              max={24}
              unit=" px"
              onChange={(borderRadius) => setDraft({ ...draft, borderRadius })}
            />
          </div>

          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDraft(duplicateTheme(activeTheme))}>
              Reset to Active Theme
            </Button>
          </div>
        </Panel>

        <Panel className="flex flex-col gap-4 xl:col-span-6">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Documented JSON Format (schema v1)</h2>
          <pre className="max-h-[340px] flex-1 overflow-auto rounded-lg border border-[var(--sf-border)] bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-sky-200">
            {exportThemeJson(draft)}
          </pre>

          {state.customThemes.length > 0 && (
            <div className="border-t border-[var(--sf-border)] pt-3">
              <div className="mb-2 text-xs font-medium text-[var(--sf-text-muted)]">Your Saved Themes</div>
              <div className="space-y-1.5">
                {state.customThemes.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-lg bg-[var(--sf-surface-elevated)] px-3 py-2 text-xs">
                    <button type="button" onClick={() => setDraft(t)} className="font-medium text-[var(--sf-text)] hover:underline cursor-pointer">
                      {t.name}
                    </button>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => applyTheme(t.id)} className="text-[var(--sf-accent)] hover:underline cursor-pointer">Apply</button>
                      <button type="button" onClick={() => deleteCustomTheme(t.id)} className="text-rose-400 hover:underline cursor-pointer">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function AnimationStudioView() {
  const { state, updateAnimation, applyAnimationPreset } = useScreenForge();
  const a = state.animation;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Animation Studio"
        description="Control global motion speed, easing curves, particle density, and accessibility preferences across ScreenForge."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(ANIMATION_PRESETS) as AnimationPresetId[]).map((presetId) => {
          const meta = ANIMATION_PRESETS[presetId];
          const active = a.preset === presetId;
          return (
            <button
              key={presetId}
              type="button"
              onClick={() => applyAnimationPreset(presetId)}
              className={`rounded-[var(--sf-radius)] border p-4 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--sf-accent)] bg-[var(--sf-accent-soft)]'
                  : 'border-[var(--sf-border)] bg-[var(--sf-surface)] hover:border-sky-400/35'
              }`}
            >
              <div className="font-display text-sm font-semibold text-[var(--sf-text)]">{meta.label}</div>
              <p className="mt-1 text-xs text-[var(--sf-text-muted)]">{meta.description}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Timing & Visual Parameters</h2>
          <SliderField label="Global Animation Speed" value={a.globalSpeed} min={0.2} max={2.5} step={0.05} formatValue={(v) => `${v.toFixed(2)}×`} onChange={(globalSpeed) => updateAnimation({ globalSpeed })} />
          <SliderField label="Transition Duration" value={a.transitionDurationMs} min={80} max={600} step={10} unit=" ms" onChange={(transitionDurationMs) => updateAnimation({ transitionDurationMs })} />
          <SliderField label="Glow Intensity" value={a.glowIntensity} min={0} max={1} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(glowIntensity) => updateAnimation({ glowIntensity })} />
          <SliderField label="Particle Density" value={a.particleDensity} min={0} max={1} step={0.05} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(particleDensity) => updateAnimation({ particleDensity })} />
          <SliderField label="Blur Intensity" value={a.blurIntensity} min={0} max={32} unit=" px" onChange={(blurIntensity) => updateAnimation({ blurIntensity })} />
          <SliderField label="Global Opacity" value={a.opacity} min={0.3} max={1} step={0.02} formatValue={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => updateAnimation({ opacity })} />
          <SelectField
            label="Easing Curve"
            value={a.easing}
            options={[
              { value: 'cubic-bezier(0.16, 1, 0.3, 1)', label: 'Smooth Deceleration' },
              { value: 'ease-out', label: 'Ease Out' },
              { value: 'ease', label: 'Ease' },
              { value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', label: 'Spring Overshoot' },
              { value: 'linear', label: 'Linear' },
            ]}
            onChange={(easing) => updateAnimation({ easing })}
          />
        </Panel>

        <Panel>
          <h2 className="font-display text-base font-semibold text-[var(--sf-text)]">Motion Flags & Accessibility</h2>
          <div className="mt-2 divide-y divide-[var(--sf-border)]">
            <ToggleSwitch label="Enable Global Animations" description="Master switch to pause all canvas and CSS animations" checked={a.enabled} onChange={(enabled) => updateAnimation({ enabled })} />
            <ToggleSwitch label="Reduced Motion Mode" description="Respect motion sensitivity across all studios" checked={a.reducedMotion} onChange={(reducedMotion) => updateAnimation({ reducedMotion })} />
            <ToggleSwitch label="Color Cycling" checked={a.colorCycling} onChange={(colorCycling) => updateAnimation({ colorCycling })} />
            <ToggleSwitch label="Gradient Movement" checked={a.gradientMovement} onChange={(gradientMovement) => updateAnimation({ gradientMovement })} />
            <ToggleSwitch label="Scale Animation" checked={a.scaleAnimation} onChange={(scaleAnimation) => updateAnimation({ scaleAnimation })} />
            <ToggleSwitch label="Rotation" checked={a.rotation} onChange={(rotation) => updateAnimation({ rotation })} />
            <ToggleSwitch label="Morphing" checked={a.morphing} onChange={(morphing) => updateAnimation({ morphing })} />
          </div>
        </Panel>
      </div>
    </div>
  );
}
