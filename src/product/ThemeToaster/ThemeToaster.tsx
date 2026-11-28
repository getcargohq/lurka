'use client';

import { Toaster } from '@cargo-ai/ui/primitives/sonner';
import { useTheme } from '@/client/useTheme';

export const ThemeToaster = () => {
  const { theme } = useTheme();
  return <Toaster position="bottom-right" theme={theme} />;
};
