import { useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { describeRequestError } from '@/lib/errors';
import { readServerActionData } from '@/lib/serverActionResult';
import {
  applySettingsUpdate,
  buildCompleteUpdate,
  createSettingsSaveQueue
} from '@/lib/settingsSave';
import { errorToastDuration } from '@/lib/timing';
import { saveSettings as saveSettingsOnServer } from '@/server/actions/settings';
import { removeSignalAction, saveSignalAction } from '@/server/actions/signals';
import type {
  ServerActionResult,
  Settings,
  SettingsEditor,
  SettingsSaveQueue,
  SettingsUpdate,
  SignalDraft
} from '@/types';
import { fetchSettings } from '../requests';
import { useRequest } from './useRequest';
import { useRunAction } from './useRunAction';

export function useSettings(initialSettings: Settings | null = null): SettingsEditor {
  const request = useRequest(fetchSettings, 'settings', initialSettings);
  const { runAction } = useRunAction();

  const intendedRef = useRef<Settings | null>(null);
  const confirmedRef = useRef<Settings | null>(null);
  const queueRef = useRef<SettingsSaveQueue | null>(null);
  if (queueRef.current === null) {
    queueRef.current = createSettingsSaveQueue(async (update) =>
      readServerActionData(await saveSettingsOnServer(update))
    );
  }
  const queue = queueRef.current;

  const saveSettings = useCallback(
    async (update: SettingsUpdate) => {
      const base = intendedRef.current !== null ? intendedRef.current : request.data;
      if (base === null) return;
      const intended = applySettingsUpdate(base, update);
      intendedRef.current = intended;
      if (confirmedRef.current === null) confirmedRef.current = base;
      request.updateData(() => intended);
      const settle = (shown: Settings) => {
        if (queue.isBusy() === true) return false;
        request.updateData(() => shown);
        intendedRef.current = null;
        confirmedRef.current = null;
        return true;
      };
      try {
        const saved = await queue.save(buildCompleteUpdate(intended, update));
        confirmedRef.current = saved;
        if (settle(saved) === true) toast('Saved.', { id: 'settings-saved' });
      } catch (error) {
        settle(confirmedRef.current !== null ? confirmedRef.current : base);
        toast.error(describeRequestError(error, navigator.onLine), {
          duration: errorToastDuration
        });
      }
    },
    [queue, request.data, request.updateData]
  );

  const recheckSettings = useCallback(async () => {
    await runAction(async () => {
      const fresh = await fetchSettings();
      request.updateData(() => fresh);
      return 'Your tools are up to date.';
    });
  }, [request.updateData, runAction]);

  const applySignalChange = useCallback(
    async (change: () => Promise<ServerActionResult<Settings>>): Promise<boolean> => {
      try {
        const result = await change();
        if (result.isOk === false) {
          toast.error(result.message, { duration: errorToastDuration });
          return false;
        }
        request.updateData(() => result.data);
        toast(result.message, { id: 'settings-saved' });
        return true;
      } catch (error) {
        toast.error(describeRequestError(error, navigator.onLine), {
          duration: errorToastDuration
        });
        return false;
      }
    },
    [request.updateData]
  );

  const saveSignal = useCallback(
    (draft: SignalDraft, signalID: string | null) =>
      applySignalChange(() => saveSignalAction(draft, signalID)),
    [applySignalChange]
  );

  const removeSignal = useCallback(
    (signalID: string) => applySignalChange(() => removeSignalAction(signalID)),
    [applySignalChange]
  );

  return { ...request, saveSettings, recheckSettings, saveSignal, removeSignal };
}
