import { use } from 'react';
import type { Settings } from '@/types';
import { SettingsEditorContext } from '../contexts';
import { fetchSettings } from '../requests';
import { useRequest } from './useRequest';

export function useShellSettings(): { settings: Settings | null } {
  const editor = use(SettingsEditorContext);
  const request = useRequest(fetchSettings, 'settings', editor !== null ? editor.data : null);
  return { settings: editor !== null && editor.data !== null ? editor.data : request.data };
}
