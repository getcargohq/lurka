import { use } from 'react';
import type { SettingsEditor } from '@/types';
import { SettingsEditorContext } from '../contexts';

export function useSettingsEditor(): SettingsEditor {
  const editor = use(SettingsEditorContext);
  if (editor === null) throw new Error('useSettingsEditor needs a SettingsEditorProvider.');
  return editor;
}
