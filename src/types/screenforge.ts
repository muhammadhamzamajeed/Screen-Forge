/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type NavSectionId =
  | 'dashboard'
  | 'display-enhancer'
  | 'color-studio'
  | 'desktop-customizer'
  | 'aura-orb'
  | 'clock-studio'
  | 'widget-center'
  | 'wallpaper-studio'
  | 'live-wallpapers'
  | 'skin-gallery'
  | 'theme-editor'
  | 'animation-studio'
  | 'desktop-dock'
  | 'multi-monitor'
  | 'focus-mode'
  | 'screen-tools'
  | 'profiles'
  | 'automation'
  | 'settings'
  | 'about';

export type OrbAnimationId =
  | 'aurora-wave'
  | 'neon-pulse'
  | 'liquid-morph'
  | 'plasma-flow'
  | 'galaxy-orbit'
  | 'rainbow-spectrum'
  | 'breathing-glow'
  | 'electric-ring'
  | 'holographic-loop'
  | 'energy-field'
  | 'particle-orbit'
  | 'smooth-gradient-flow'
  | 'firefly'
  | 'ripple'
  | 'reactive-spectrum';

export interface AuraOrbConfig {
  enabled: boolean;
  visible: boolean;
  width: number;
  height: number;
  x: number;
  y: number;
  monitorId: string;
  opacity: number;
  glowIntensity: number;
  animationSpeed: number;
  borderThickness: number;
  colors: string[];
  animation: OrbAnimationId;
  secondaryAnimation: OrbAnimationId | 'none';
  gradientTransition: boolean;
  morphing: boolean;
  particles: boolean;
  rotatingRings: boolean;
  glowTrails: boolean;
  audioReactive: boolean;
  audioSource: 'none' | 'pulse-synth' | 'microphone';
  alwaysOnTop: boolean;
  clickThrough: boolean;
  startWithWindows: boolean;
  avoidFullscreen: boolean;
  lowPerformanceMode: boolean;
  shortcut: string;
  showCenterLabel: boolean;
  centerLabel: string;
}

export interface OrbPreset {
  id: string;
  name: string;
  description: string;
  config: Partial<AuraOrbConfig>;
}

export type ClockStyleId =
  | 'digital'
  | 'analog'
  | 'flip'
  | 'minimal'
  | 'neon'
  | 'glass'
  | 'holographic'
  | 'cyberpunk'
  | 'futuristic-circular'
  | 'large-typography'
  | 'floating-oval';

export interface ClockConfig {
  id: string;
  name: string;
  enabled: boolean;
  style: ClockStyleId;
  format24h: boolean;
  showSeconds: boolean;
  showDate: boolean;
  showDayOfWeek: boolean;
  showMonthYear: boolean;
  fontFamily: 'Outfit' | 'DM Sans' | 'JetBrains Mono' | 'Georgia' | 'System';
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  color: string;
  gradientEnabled: boolean;
  gradientEnd: string;
  glowIntensity: number;
  opacity: number;
  x: number;
  y: number;
  scale: number;
  timezone: string;
  monitorId: string;
}

export type WidgetType =
  | 'weather'
  | 'system-monitor'
  | 'calendar'
  | 'notes'
  | 'productivity'
  | 'timer'
  | 'music'
  | 'network'
  | 'battery'
  | 'world-clock';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  time: string;
}

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  title: string;
  enabled: boolean;
  pinned: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  fontFamily: 'Outfit' | 'DM Sans' | 'JetBrains Mono';
  borderRadius: number;
  blur: number;
  monitorId: string;
  settings: {
    city?: string;
    units?: 'C' | 'F';
    weatherEndpoint?: string;
    dailyGoal?: number;
    timezones?: string[];
    pomodoroMinutes?: number;
  };
}

export interface WidgetLayout {
  id: string;
  name: string;
  widgets: WidgetConfig[];
  createdAt: string;
}

export type WallpaperKind = 'image' | 'gif' | 'video' | 'live';

export type LiveWallpaperId =
  | 'aurora-drift'
  | 'plasma-silk'
  | 'cosmic-starfield'
  | 'midnight-ripples'
  | 'sunset-haze'
  | 'minimal-grid';

export interface WallpaperItem {
  id: string;
  name: string;
  kind: WallpaperKind;
  src: string;
  liveId?: LiveWallpaperId;
  mimeType: string;
  collection: string;
  favorite: boolean;
  addedAt: string;
  cropX: number; // 0..100
  cropY: number; // 0..100
  zoom: number; // 1..2
  sourceLabel: string;
}

export interface WallpaperSettings {
  activeWallpaperId: string;
  livePlaying: boolean;
  playbackRate: number;
  muted: boolean;
  blur: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hueRotate: number;
  overlayTint: string;
  overlayOpacity: number;
  slideshowEnabled: boolean;
  slideshowIntervalSec: number;
  slideshowOrder: 'sequential' | 'random';
  playlistIds: string[];
  pauseOnFullscreen: boolean;
  pauseOnBattery: boolean;
  reduceFpsInactive: boolean;
  perMonitorWallpaper: Record<string, string>;
  historyIds: string[];
}

export type AnimationPresetId =
  | 'calm'
  | 'smooth'
  | 'dynamic'
  | 'energetic'
  | 'futuristic'
  | 'minimal';

export interface AnimationConfig {
  enabled: boolean;
  reducedMotion: boolean;
  preset: AnimationPresetId;
  globalSpeed: number;
  transitionDurationMs: number;
  easing: 'ease' | 'ease-out' | 'cubic-bezier(0.16, 1, 0.3, 1)' | 'cubic-bezier(0.34, 1.56, 0.64, 1)' | 'linear';
  glowIntensity: number;
  particleDensity: number;
  colorCycling: boolean;
  gradientMovement: boolean;
  blurIntensity: number;
  opacity: number;
  scaleAnimation: boolean;
  rotation: boolean;
  morphing: boolean;
}

export interface ScreenForgeTheme {
  format: 'screenforge-theme';
  schemaVersion: 1;
  id: string;
  name: string;
  author: string;
  category: string;
  description: string;
  builtIn: boolean;
  mode: 'dark' | 'light';
  colors: {
    canvas: string;
    surface: string;
    elevated: string;
    border: string;
    text: string;
    muted: string;
    accent: string;
  };
  fontDisplay: 'Outfit' | 'DM Sans' | 'JetBrains Mono';
  borderRadius: number;
  wallpaperId: string;
  orb: {
    animation: OrbAnimationId;
    colors: string[];
    glowIntensity: number;
    borderThickness: number;
  };
  clock: {
    style: ClockStyleId;
    color: string;
    gradientEnd: string;
    glowIntensity: number;
  };
  animationPreset: AnimationPresetId;
  createdAt: string;
}

export interface DockItem {
  id: string;
  label: string;
  kind: 'app' | 'folder' | 'action' | 'section';
  target: string;
  icon: string;
  favorite: boolean;
}

export interface DockConfig {
  enabled: boolean;
  position: 'bottom' | 'left' | 'right';
  size: 'compact' | 'medium' | 'large';
  hoverZoom: boolean;
  opacity: number;
  autoHide: boolean;
  skin: 'glass' | 'solid' | 'minimal' | 'accent';
  items: DockItem[];
}

export interface QuickPanelConfig {
  open: boolean;
  position: 'right' | 'top-right' | 'bottom-right';
  showClock: boolean;
  showBrightness: boolean;
  showNightMode: boolean;
  showFocusMode: boolean;
  showWallpaperSwitch: boolean;
  showOrbControls: boolean;
  showWidgetToggle: boolean;
  showProfileSwitch: boolean;
}

export interface MonitorInfo {
  id: string;
  label: string;
  width: number;
  height: number;
  scaleFactor: number;
  x: number;
  y: number;
  primary: boolean;
  connected: boolean;
  source: 'electron' | 'browser-screen' | 'virtual-layout';
}

export interface DisplayEnhancerConfig {
  brightness: number; // 40..150
  contrast: number; // 50..150
  sharpness: number; // 0..100 (overlay preview)
  gamma: number; // 0.6..1.8
  blueLightFilter: number; // 0..80
  nightMode: boolean;
  nightModeWarmth: number; // 10..80
  vignette: number; // 0..60
  readingTint: boolean;
}

export interface ColorStudioConfig {
  saturation: number; // 0..200
  temperature: number; // -100..100
  tint: number; // -100..100
  hueShift: number; // -180..180
  grayscale: boolean;
  colorBlindSimulation: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
  savedPalettes: { id: string; name: string; colors: string[] }[];
}

export interface FocusModeConfig {
  active: boolean;
  hideOrb: boolean;
  hideWidgets: boolean;
  hideDock: boolean;
  dimDesktop: number; // 0..60
  pauseLiveWallpaper: boolean;
  sessionMinutes: number;
}

export interface Profile {
  id: string;
  name: string;
  description: string;
  themeId: string;
  wallpaperId: string;
  orbEnabled: boolean;
  orbAnimation: OrbAnimationId;
  clockStyle: ClockStyleId;
  widgetLayoutId: string;
  focusMode: boolean;
  updatedAt: string;
}

export type AutomationActionType =
  | 'switch-theme'
  | 'switch-wallpaper'
  | 'toggle-orb'
  | 'switch-clock-style'
  | 'activate-layout'
  | 'toggle-focus-mode'
  | 'switch-profile';

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  time: string; // HH:MM (24h)
  days: number[]; // 0=Sun..6=Sat
  action: AutomationActionType;
  targetValue: string;
  lastTriggeredKey?: string;
}

export interface AppSettings {
  safeMode: boolean;
  startWithWindows: boolean;
  minimizeToTray: boolean;
  emergencyHideShortcut: string;
  orbToggleShortcut: string;
  quickPanelShortcut: string;
  desktopStageVisible: boolean;
  activeMonitorId: string;
  hardwareAcceleration: boolean;
  autoPauseOnBattery: boolean;
  telemetryOptIn: false; // strictly disabled
  desktopOverlayHintDismissed: boolean;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  area: string;
  message: string;
}

export interface SystemMetricsSnapshot {
  source: 'electron' | 'browser';
  cpuCores: number | null;
  cpuUsagePct: number | null;
  memoryTotalGb: number | null;
  memoryUsedPct: number | null;
  gpuName: string | null;
  gpuUsagePct: number | null;
  diskUsagePct: number | null;
  batteryLevelPct: number | null;
  batteryCharging: boolean | null;
  online: boolean;
  effectiveConnection: string | null;
  downlinkMbps: number | null;
  rttMs: number | null;
  platform: string;
  screenResolution: string;
  devicePixelRatio: number;
  notes: string[];
}

export interface ScreenForgeState {
  version: 1;
  activeSection: NavSectionId;
  activeThemeId: string;
  customThemes: ScreenForgeTheme[];
  orb: AuraOrbConfig;
  orbPresets: OrbPreset[];
  clocks: ClockConfig[];
  widgets: WidgetConfig[];
  widgetLayouts: WidgetLayout[];
  activeWidgetLayoutId: string;
  notes: NoteItem[];
  todos: TodoItem[];
  calendarEvents: CalendarEvent[];
  wallpapers: WallpaperItem[];
  wallpaperSettings: WallpaperSettings;
  animation: AnimationConfig;
  dock: DockConfig;
  quickPanel: QuickPanelConfig;
  monitors: MonitorInfo[];
  displayEnhancer: DisplayEnhancerConfig;
  colorStudio: ColorStudioConfig;
  focusMode: FocusModeConfig;
  profiles: Profile[];
  activeProfileId: string;
  automationRules: AutomationRule[];
  settings: AppSettings;
  activityLog: ActivityEntry[];
  emergencyHidden: boolean;
}
