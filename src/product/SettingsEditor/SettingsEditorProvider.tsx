'use client';

import type { ReactNode } from 'react';
import { SettingsEditorContext } from '@/client/contexts';
import { useSettings } from '@/client/hooks';
import type { Settings } from '@/types';

type SettingsEditorProviderProps = {
  initialSettings: Settings;
  children: ReactNode;
};

export const SettingsEditorProvider = ({
  initialSettings,
  children
}: SettingsEditorProviderProps) => {
  const settingsEditor = useSettings(initialSettings);
  return <SettingsEditorContext value={settingsEditor}>{children}</SettingsEditorContext>;
};
