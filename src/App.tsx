/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Activity,
  CalendarClock,
  Clock,
  Droplet,
  Eye,
  EyeOff,
  Film,
  Image,
  Info,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  Monitor,
  Moon,
  Orbit,
  Palette,
  PanelBottom,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { FloatingDesktopDock, FloatingQuickPanel } from './components/DesktopStageOverlay';
import { Button, NoticeBanner } from './components/ui';
import { ScreenForgeProvider, useScreenForge } from './services/store';
import type { NavSectionId } from './types/screenforge';
import { AuraOrbStudioView } from './views/AuraOrbStudioView';
import { ClockStudioView } from './views/ClockStudioView';
import { DashboardView } from './views/DashboardView';
import {
  AboutView,
  AutomationView,
  FocusModeView,
  ProfilesView,
  ScreenToolsView,
  SettingsView,
} from './views/SystemViews';
import {
  AnimationStudioView,
  LiveWallpapersView,
  SkinGalleryView,
  ThemeEditorView,
  WallpaperStudioView,
} from './views/VisualStudiosViews';
import { WidgetCenterView } from './views/WidgetCenterView';
import {
  ColorStudioView,
  DesktopCustomizerView,
  DesktopDockView,
  DisplayEnhancerView,
  MultiMonitorView,
} from './views/WorkspaceViews';

interface NavEntry {
  id: NavSectionId;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard },
  { id: 'display-enhancer', label: 'Display Enhancer', group: 'Overview', icon: Sun },
  { id: 'color-studio', label: 'Color Studio', group: 'Overview', icon: Droplet },
  { id: 'desktop-customizer', label: 'Desktop Customizer', group: 'Overview', icon: Layers },

  { id: 'aura-orb', label: 'Aura Orb Studio', group: 'Overlays', icon: Orbit },
  { id: 'clock-studio', label: 'Clock Studio', group: 'Overlays', icon: Clock },
  { id: 'widget-center', label: 'Widget Center', group: 'Overlays', icon: LayoutGrid },

  { id: 'wallpaper-studio', label: 'Wallpaper Studio', group: 'Visuals', icon: Image },
  { id: 'live-wallpapers', label: 'Live Wallpapers', group: 'Visuals', icon: Film },
  { id: 'skin-gallery', label: 'Skin Gallery', group: 'Visuals', icon: Palette },
  { id: 'theme-editor', label: 'Theme Editor', group: 'Visuals', icon: Sparkles },
  { id: 'animation-studio', label: 'Animation Studio', group: 'Visuals', icon: Activity },

  { id: 'desktop-dock', label: 'Desktop Dock', group: 'Workspace', icon: PanelBottom },
  { id: 'multi-monitor', label: 'Multi-Monitor', group: 'Workspace', icon: Monitor },
  { id: 'focus-mode', label: 'Focus Mode', group: 'Workspace', icon: Moon },
  { id: 'screen-tools', label: 'Screen Tools', group: 'Workspace', icon: Wrench },

  { id: 'profiles', label: 'Profiles', group: 'System', icon: UserCheck },
  { id: 'automation', label: 'Automation', group: 'System', icon: CalendarClock },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
  { id: 'about', label: 'About', group: 'System', icon: Info },
];

const GROUPS = ['Overview', 'Overlays', 'Visuals', 'Workspace', 'System'];

function renderActiveSection(section: NavSectionId) {
  switch (section) {
    case 'dashboard': return <DashboardView />;
    case 'display-enhancer': return <DisplayEnhancerView />;
    case 'color-studio': return <ColorStudioView />;
    case 'desktop-customizer': return <DesktopCustomizerView />;
    case 'aura-orb': return <AuraOrbStudioView />;
    case 'clock-studio': return <ClockStudioView />;
    case 'widget-center': return <WidgetCenterView />;
    case 'wallpaper-studio': return <WallpaperStudioView />;
    case 'live-wallpapers': return <LiveWallpapersView />;
    case 'skin-gallery': return <SkinGalleryView />;
    case 'theme-editor': return <ThemeEditorView />;
    case 'animation-studio': return <AnimationStudioView />;
    case 'desktop-dock': return <DesktopDockView />;
    case 'multi-monitor': return <MultiMonitorView />;
    case 'focus-mode': return <FocusModeView />;
    case 'screen-tools': return <ScreenToolsView />;
    case 'profiles': return <ProfilesView />;
    case 'automation': return <AutomationView />;
    case 'settings': return <SettingsView />;
    case 'about': return <AboutView />;
  }
}

function ScreenForgeShell() {
  const {
    state,
    recoveredNotice,
    dismissRecoveredNotice,
    setSection,
    updateQuickPanel,
    toggleEmergencyHide,
  } = useScreenForge();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentMeta = NAV_ITEMS.find((n) => n.id === state.activeSection) ?? NAV_ITEMS[0];

  const handleSelect = (id: NavSectionId) => {
    setSection(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="flex min-h-screen bg-[var(--sf-canvas)] text-[var(--sf-text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--sf-border)] bg-[var(--sf-surface)] lg:flex">
        <div className="flex h-14 items-center px-5 border-b border-[var(--sf-border)]">
          <span className="font-display text-lg font-semibold tracking-tight text-[var(--sf-text)] whitespace-nowrap">
            ScreenForge
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {GROUPS.map((group) => (
            <div key={group}>
              <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[var(--sf-text-muted)]">
                {group}
              </div>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = state.activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--sf-accent-soft)] font-medium text-[var(--sf-accent)]'
                          : 'text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)] hover:text-[var(--sf-text)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--sf-border)] px-4 py-3 text-[11px] text-[var(--sf-text-muted)]">
          Emergency Hide: <span className="font-mono text-[var(--sf-text)]">Ctrl+Shift+H</span>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-[var(--sf-border)] bg-[var(--sf-surface)]">
            <div className="flex h-14 items-center justify-between border-b border-[var(--sf-border)] px-4">
              <span className="font-display text-lg font-semibold text-[var(--sf-text)]">ScreenForge</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)]"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {GROUPS.map((group) => (
                <div key={group}>
                  <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[var(--sf-text-muted)]">{group}</div>
                  <div className="space-y-0.5">
                    {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                      const Icon = item.icon;
                      const active = state.activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm cursor-pointer ${
                            active
                              ? 'bg-[var(--sf-accent-soft)] font-medium text-[var(--sf-accent)]'
                              : 'text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)] hover:text-[var(--sf-text)]'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[var(--sf-border)] bg-[var(--sf-surface)]/92 px-4 backdrop-blur-md lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)] lg:hidden cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="truncate text-sm">
              <span className="hidden text-[var(--sf-text-muted)] sm:inline">ScreenForge / </span>
              <span className="font-medium text-[var(--sf-text)]">{currentMeta.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => updateQuickPanel({ open: !state.quickPanel.open })}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Panel</span>
            </Button>
            <Button
              size="sm"
              variant={state.emergencyHidden ? 'primary' : 'ghost'}
              onClick={() => toggleEmergencyHide()}
              title="Toggle all overlays (Ctrl+Shift+H)"
            >
              {state.emergencyHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{state.emergencyHidden ? 'Restore' : 'Hide Overlays'}</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-24 pt-6 lg:px-8">
          {recoveredNotice && (
            <div className="mb-5">
              <NoticeBanner
                tone="warning"
                title="Configuration Recovered"
                action={
                  <Button size="sm" variant="secondary" onClick={dismissRecoveredNotice}>
                    Dismiss
                  </Button>
                }
              >
                Your saved settings could not be parsed, so ScreenForge safely recovered from the latest backup or defaults.
              </NoticeBanner>
            </div>
          )}
          {renderActiveSection(state.activeSection)}
        </main>
      </div>

      <FloatingDesktopDock />
      <FloatingQuickPanel />
    </div>
  );
}

export default function App() {
  return (
    <ScreenForgeProvider>
      <ScreenForgeShell />
    </ScreenForgeProvider>
  );
}
