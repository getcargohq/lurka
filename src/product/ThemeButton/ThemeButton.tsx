'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@cargo-ai/ui/primitives/dropdown-menu';
import { useTheme } from '@/client/useTheme';
import { ThemeMenuItems, themeIcons } from '@/product/ThemeMenu';

/** The public header's theme switch: an icon for the current mode, the three modes in a menu. */
export const ThemeButton = () => {
  const { mode } = useTheme();
  const Icon = themeIcons[mode];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Theme">
          <Icon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <ThemeMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
