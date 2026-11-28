'use client';

import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem
} from '@cargo-ai/ui/primitives/dropdown-menu';
import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { setThemeMode, useTheme } from '@/client/useTheme';
import { parseThemeMode, themeModes } from '@/lib/theme';

const themeLabels = { system: 'System', light: 'Light', dark: 'Dark' } as const;

export const themeIcons = { system: MonitorIcon, light: SunIcon, dark: MoonIcon } as const;

/** System, light or dark, as radio items for any dropdown menu. */
export const ThemeMenuItems = () => {
  const { mode } = useTheme();
  return (
    <>
      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
        Theme
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={mode}
        onValueChange={(value) => setThemeMode(parseThemeMode(value))}
      >
        {themeModes.map((themeMode) => {
          const Icon = themeIcons[themeMode];
          return (
            <DropdownMenuRadioItem key={themeMode} value={themeMode}>
              <Icon />
              {themeLabels[themeMode]}
            </DropdownMenuRadioItem>
          );
        })}
      </DropdownMenuRadioGroup>
    </>
  );
};
