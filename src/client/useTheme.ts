import { useSyncExternalStore } from 'react';
import { defaultThemeMode, getResolvedTheme, parseThemeMode, themeStorageKey } from '@/lib/theme';
import type { ResolvedTheme, ThemeMode } from '@/types';

const darkQuery = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();
const choice: { mode: ThemeMode | undefined } = { mode: undefined };

// The module also runs while the server renders a page, where there is no document.
const isBrowser = (): boolean => 'document' in globalThis;

const getStoredMode = (): ThemeMode => {
  try {
    return parseThemeMode(localStorage.getItem(themeStorageKey));
  } catch {
    return defaultThemeMode;
  }
};

const getMode = (): ThemeMode => {
  if (choice.mode === undefined) choice.mode = getStoredMode();
  return choice.mode;
};

const getTheme = (): ResolvedTheme =>
  getResolvedTheme(getMode(), window.matchMedia(darkQuery).matches);

const applyTheme = () => {
  document.documentElement.classList.toggle('dark', getTheme() === 'dark');
  for (const listener of listeners) listener();
};

if (isBrowser() === true) {
  window.matchMedia(darkQuery).addEventListener('change', () => {
    if (getMode() === 'system') applyTheme();
  });
}

export const setThemeMode = (mode: ThemeMode) => {
  choice.mode = mode;
  try {
    localStorage.setItem(themeStorageKey, mode);
  } catch {
    // Storage is blocked: the choice lasts until the page reloads.
  }
  applyTheme();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getServerMode = (): ThemeMode => defaultThemeMode;

const getServerTheme = (): ResolvedTheme => 'light';

/** The picked mode and the theme it resolves to; the class itself is set by the head script. */
export function useTheme(): { mode: ThemeMode; theme: ResolvedTheme } {
  const mode = useSyncExternalStore(subscribe, getMode, getServerMode);
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  return { mode, theme };
}
