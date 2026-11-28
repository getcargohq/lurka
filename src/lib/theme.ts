import type { ResolvedTheme, ThemeMode } from '../types';

export const themeStorageKey = 'realreach-theme';

export const defaultThemeMode: ThemeMode = 'system';

export const themeModes: ThemeMode[] = ['system', 'light', 'dark'];

export function parseThemeMode(stored: string | null): ThemeMode {
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : defaultThemeMode;
}

export function getResolvedTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (mode === 'system') return prefersDark === true ? 'dark' : 'light';
  return mode;
}

/**
 * Runs in the head before the page paints, so a dark page never flashes light first. It repeats
 * `parseThemeMode` and `getResolvedTheme` because it ships as a string.
 */
export const themeScript = `(function(){try{var mode=localStorage.getItem('${themeStorageKey}');var isDark=mode==='dark'||(mode!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',isDark);}catch(error){}})();`;
