import type {
  Alerts,
  QueuedSettingsSave,
  Settings,
  SettingsSaveQueue,
  SettingsUpdate
} from '../types';
import { isValidTimeZone } from './timeZone';

export function applySettingsUpdate(settings: Settings, update: SettingsUpdate): Settings {
  return {
    ...settings,
    connections: { ...settings.connections, ...update.connections },
    alerts: { ...settings.alerts, ...update.alerts },
    sellerDescription:
      update.sellerDescription !== undefined
        ? update.sellerDescription
        : settings.sellerDescription,
    scores: { ...settings.scores, ...update.scores }
  };
}

function keepSavableAlerts(alerts: Alerts): Partial<Alerts> {
  return {
    isEnabled: alerts.isEnabled,
    ...(isValidTimeZone(alerts.timeZone) === true ? { timeZone: alerts.timeZone } : {}),
    ...(alerts.slackChannel !== ''
      ? { slackChannel: alerts.slackChannel, slackChannelLabel: alerts.slackChannelLabel }
      : {})
  };
}

export function buildCompleteUpdate(intended: Settings, update: SettingsUpdate): SettingsUpdate {
  return {
    connections: intended.connections,
    alerts: keepSavableAlerts(intended.alerts),
    ...(update.sellerDescription === undefined
      ? {}
      : { sellerDescription: intended.sellerDescription }),
    ...(update.scores !== undefined ? { scores: intended.scores } : {})
  };
}

function combineParts<Part extends object>(earlier?: Part, later?: Part): Part | undefined {
  return earlier !== undefined || later !== undefined
    ? ({ ...earlier, ...later } as Part)
    : undefined;
}

function combineSettingsUpdates(earlier: SettingsUpdate, later: SettingsUpdate): SettingsUpdate {
  const connections = combineParts(earlier.connections, later.connections);
  const alerts = combineParts(earlier.alerts, later.alerts);
  const sellerDescription =
    later.sellerDescription !== undefined ? later.sellerDescription : earlier.sellerDescription;
  const scores = combineParts(earlier.scores, later.scores);
  return {
    ...(connections !== undefined ? { connections } : {}),
    ...(alerts !== undefined ? { alerts } : {}),
    ...(sellerDescription === undefined ? {} : { sellerDescription }),
    ...(scores !== undefined ? { scores } : {})
  };
}

export function createSettingsSaveQueue(
  send: (update: SettingsUpdate) => Promise<Settings>
): SettingsSaveQueue {
  let isSending = false;
  let waiting: QueuedSettingsSave | null = null;

  async function sendNow(queued: QueuedSettingsSave): Promise<void> {
    isSending = true;
    try {
      const saved = await send(queued.update);
      for (const waiter of queued.waiters) waiter.resolve(saved);
    } catch (error) {
      for (const waiter of queued.waiters) waiter.reject(error);
    } finally {
      const next = waiting;
      waiting = null;
      if (next !== null) void sendNow(next);
      else isSending = false;
    }
  }

  return {
    save: (update) =>
      new Promise<Settings>((resolve, reject) => {
        const waiter = { resolve, reject };
        if (isSending === false) {
          void sendNow({ update, waiters: [waiter] });
          return;
        }
        waiting =
          waiting !== null
            ? {
                update: combineSettingsUpdates(waiting.update, update),
                waiters: [...waiting.waiters, waiter]
              }
            : { update, waiters: [waiter] };
      }),
    isBusy: () => isSending
  };
}
