import { useSyncExternalStore } from 'react';
import {
  DEFAULT_THEME_MODE,
  getAppliedTheme,
  parseThemeMode,
  THEME_STORAGE_KEY
} from '@/lib/theme';
import type { AppliedTheme, ThemeMode } from '@/types';

const DARK_QUERY = '(prefers-color-scheme: dark)';
const LISTENERS = new Set<() => void>();
const CHOICE: { mode: ThemeMode | undefined } = { mode: undefined };

// The module also runs while the server renders a page, where there is no document.
const isBrowser = (): boolean => 'document' in globalThis;

const getMode = (): ThemeMode => {
  if (CHOICE.mode === undefined) CHOICE.mode = getStoredMode();
  return CHOICE.mode;
};

const applyTheme = () => {
  document.documentElement.classList.toggle('dark', getTheme() === 'dark');
  for (const listener of LISTENERS) listener();
};

if (isBrowser() === true) {
  window.matchMedia(DARK_QUERY).addEventListener('change', () => {
    if (getMode() === 'system') applyTheme();
  });
}

export const setThemeMode = (mode: ThemeMode) => {
  CHOICE.mode = mode;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Storage is blocked: the choice lasts until the page reloads.
  }
  applyTheme();
};

/** The picked mode and the theme it resolves to; the class itself is set by the head script. */
export function useTheme(): { mode: ThemeMode; theme: AppliedTheme } {
  const mode = useSyncExternalStore(subscribe, getMode, getServerMode);
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  return { mode, theme };
}

const getStoredMode = (): ThemeMode => {
  try {
    return parseThemeMode(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_MODE;
  }
};

const getTheme = (): AppliedTheme =>
  getAppliedTheme(getMode(), window.matchMedia(DARK_QUERY).matches);

const subscribe = (listener: () => void) => {
  LISTENERS.add(listener);
  return () => {
    LISTENERS.delete(listener);
  };
};

const getServerMode = (): ThemeMode => DEFAULT_THEME_MODE;

const getServerTheme = (): AppliedTheme => 'light';
