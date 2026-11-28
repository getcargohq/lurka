import 'server-only';
import { type Api, determineIfIsFetcherError } from '@cargo-ai/api';
import type { PersonalDailyList } from '../../../../types';
import { readAppURL } from '../../../cargo/settings';
import type { PersonalDailyListInput } from '../../client.types';
import { readConnectorInUse } from '../connectors/connectorPicks';
import { createSlackDestinations } from '../connectors/slackDestinations';
import { RequestProblemError } from '../errors';
import { readStateRecord } from '../state/stateRecord';

/**
 * A person's daily list is a Cargo notification subscription per person and
 * workspace state, as Olna's morning email is: Cargo's `http` template, pointed
 * at the app's compose route, at the person's hour in their time zone. Without
 * an action Cargo emails it to them; with Slack `postMessage` it is posted.
 */
const templateSlug = 'http';

export const dailyListPath = '/api/notification/daily-list';

export const defaultDailyListHour = 7;

// Cargo keeps only the Slack id: how Slack names it is kept beside it, to show.
const buildSlackLabelKey = (subscriptionUuid: string) =>
  `personalDailyList.${subscriptionUuid}.slackLabel`;

/**
 * How Slack names the channel. Kept in the app meta, which a new app address
 * starts empty: then it is read from Slack once and kept again.
 */
async function readSlackLabel(api: Api, subscriptionUuid: string, channelId: string) {
  const key = buildSlackLabelKey(subscriptionUuid);
  const stored = await api.oauth.meta.get(key);
  if (typeof stored === 'string') return stored;
  const destinations = await createSlackDestinations(api).listSlackDestinations();
  const found = destinations.find((destination) => destination.id === channelId);
  if (found === undefined) return channelId;
  await api.oauth.meta.set({ key, value: found.label });
  return found.label;
}

/** The person's daily list, or off at the default hour when they never had one. */
export async function readPersonalDailyList(
  api: Api,
  stateUuid: string
): Promise<PersonalDailyList> {
  try {
    const { subscription } = await api.notification.subscription.get({ templateSlug, stateUuid });
    const base = {
      isEnabled: subscription.isEnabled,
      hour: subscription.schedule.hour,
      timeZone: subscription.timeZone
    };
    const { action } = subscription;
    // The API leaves out an action that is null.
    if (action === undefined || action.kind !== 'connector') {
      return { ...base, destination: { kind: 'email' } };
    }
    const channelId = String(action.config.channelId);
    return {
      ...base,
      destination: {
        kind: 'slack',
        channelId,
        channelLabel: await readSlackLabel(api, subscription.uuid, channelId)
      }
    };
  } catch (error) {
    const isNeverSet =
      determineIfIsFetcherError(error) === true &&
      error.type !== 'NetworkError' &&
      error.status === 404;
    if (isNeverSet === true) {
      return {
        isEnabled: false,
        hour: defaultDailyListHour,
        timeZone: null,
        destination: { kind: 'email' }
      };
    }
    throw error;
  }
}

/** Writes the person's subscription; a Slack destination comes with the connector it runs on. */
async function writePersonalDailyList(
  api: Api,
  payload: {
    stateUuid: string;
    appURL: string;
    isEnabled: boolean;
    hour: number;
    timeZone: string;
    slack: { connectorUuid: string; channelId: string; channelLabel: string } | null;
  }
): Promise<void> {
  const { slack } = payload;
  const { subscription } = await api.notification.subscription.upsert({
    templateSlug,
    stateUuid: payload.stateUuid,
    config: { url: `${payload.appURL.replace(/\/+$/, '')}${dailyListPath}` },
    timeZone: payload.timeZone,
    schedule: { type: 'daily', hour: payload.hour },
    action:
      slack !== null
        ? {
            kind: 'connector',
            connectorUuid: slack.connectorUuid,
            actionSlug: 'postMessage',
            config: { channelId: slack.channelId }
          }
        : null,
    isEnabled: payload.isEnabled
  });
  if (slack !== null) {
    await api.oauth.meta.set({
      key: buildSlackLabelKey(subscription.uuid),
      value: slack.channelLabel
    });
  }
}

export function createPersonalDailyListWrites(api: Api) {
  return {
    /** Saves the signed-in person's daily list, posted through the Slack connector Tiltly uses. */
    savePersonalDailyList: async (list: PersonalDailyListInput): Promise<PersonalDailyList> => {
      const { isEnabled, hour, timeZone, destination } = list;
      const appURL = readAppURL();
      if (appURL === undefined) throw new Error('APP_BASE_URL is not set.');
      const record = await readStateRecord(api);
      if (record === null) {
        throw new RequestProblemError('Set up the workspace first, from onboarding.');
      }
      const slackConnector =
        destination.kind === 'slack' ? await readConnectorInUse(api, 'slack') : null;
      if (destination.kind === 'slack' && slackConnector === null) {
        throw new RequestProblemError('Slack is not connected in Cargo yet.');
      }
      await writePersonalDailyList(api, {
        stateUuid: record.stateUuid,
        appURL,
        isEnabled,
        hour,
        timeZone,
        slack:
          destination.kind === 'slack' && slackConnector !== null
            ? {
                connectorUuid: slackConnector.uuid,
                channelId: destination.channelId,
                channelLabel: destination.channelLabel
              }
            : null
      });
      return { isEnabled, hour, timeZone, destination };
    }
  };
}
