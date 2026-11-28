import { defineScript } from '@cargo-ai/cdk';
import { formatAlertForSlack } from '../../../src/lib/deliveryMessages';
import { findAlertItem } from '../../../src/server/data/live/delivery/deliveryRecords';
import type { AlertMessagesInput } from '../../../src/types';

export const buildAlertMessages = defineScript(({ appURL, ...records }: AlertMessagesInput) => {
  const item = findAlertItem({ ...records, now: new Date() });
  if (item === null) {
    return { isReady: false, slackBody: '' };
  }
  return { isReady: true, slackBody: formatAlertForSlack(item, appURL) };
});
