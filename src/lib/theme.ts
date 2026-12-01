import type { AppliedTheme, ThemeMode } from '../types';

export const THEME_STORAGE_KEY = 'lurka-theme';

/** Light unless the user picks dark, as in Olna. */
export const DEFAULT_THEME_MODE: ThemeMode = 'light';

export function parseThemeMode(stored: string | null): ThemeMode {
  return stored === 'light' || stored === 'dark' || stored === 'system'
    ? stored
    : DEFAULT_THEME_MODE;
}

export function getAppliedTheme(mode: ThemeMode, prefersDark: boolean): AppliedTheme {
  if (mode === 'system') return prefersDark === true ? 'dark' : 'light';
  return mode;
}

/**
 * Runs in the head before the page paints, so a dark page never flashes light first. It repeats
 * `parseThemeMode` and `getAppliedTheme` because it ships as a string.
 */
export const THEME_SCRIPT = `(function(){try{var mode=localStorage.getItem('${THEME_STORAGE_KEY}');var isDark=mode==='dark'||(mode==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',isDark);}catch(error){}})();`;
