/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ScreenForgeTheme } from '../types/screenforge';
import { sanitizeThemePayload } from './schemaValidation';

export function exportThemeJson(theme: ScreenForgeTheme): string {
  const clean: ScreenForgeTheme = {
    format: 'screenforge-theme',
    schemaVersion: 1,
    id: theme.id,
    name: theme.name,
    author: theme.author,
    category: theme.category,
    description: theme.description,
    builtIn: false,
    mode: theme.mode,
    colors: { ...theme.colors },
    fontDisplay: theme.fontDisplay,
    borderRadius: theme.borderRadius,
    wallpaperId: theme.wallpaperId,
    orb: { ...theme.orb, colors: [...theme.orb.colors] },
    clock: { ...theme.clock },
    animationPreset: theme.animationPreset,
    createdAt: theme.createdAt,
  };
  return JSON.stringify(clean, null, 2);
}

export function importThemeJson(jsonText: string): {
  ok: true;
  theme: ScreenForgeTheme;
  warnings: string[];
} | {
  ok: false;
  error: string;
} {
  if (jsonText.length > 64_000) {
    return { ok: false, error: 'Theme file exceeds the 64 KB safety limit.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please check the theme file.' };
  }
  return sanitizeThemePayload(parsed);
}

export function duplicateTheme(source: ScreenForgeTheme): ScreenForgeTheme {
  return {
    ...source,
    id: `theme-custom-${Date.now().toString(36)}`,
    name: `${source.name} Copy`,
    builtIn: false,
    author: 'Local User',
    createdAt: new Date().toISOString(),
    colors: { ...source.colors },
    orb: { ...source.orb, colors: [...source.orb.colors] },
    clock: { ...source.clock },
  };
}

export function downloadTextFile(filename: string, contents: string, mime = 'application/json'): void {
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
