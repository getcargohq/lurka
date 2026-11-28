'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { MoonIcon, SunIcon } from 'lucide-react';
import { setThemeMode, useTheme } from '@/client/useTheme';

/** Light or dark in one click on the public pages, the same choice as the app's user menu. */
export const ThemeToggle = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark === true ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={() => setThemeMode(isDark === true ? 'light' : 'dark')}
      aria-label={label}
      title={label}
    >
      {isDark === true ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
};
