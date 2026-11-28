import { defineScript } from '@cargo-ai/cdk';
import { hasAlertTarget, readLocalMoment } from '../../../src/lib/delivery';
import type { AlertsInput } from '../../../src/types';

// An event carries the time its signal arrived, and reaches the feed only after Cargo unifies it:
// up to an hour for a known company, nearly two for a new one (accounts rebuild at :10, events at
// :00). Three hours covers that; the deliveries model keeps a company from being alerted twice a
// day, and from being alerted again after midnight for an event the window still holds.
const lookbackMinutes = 180;

export const planAlerts = defineScript(({ alerts }: AlertsInput) => {
  const now = new Date();
  const windowStart = new Date(now.getTime() - lookbackMinutes * 60_000);
  const slackChannel = alerts.slackChannel.trim();
  return {
    shouldSend: hasAlertTarget(alerts),
    slackChannel,
    destinations: `slack:${slackChannel}`,
    eventsSince: windowStart.toISOString(),
    day: readLocalMoment(now, alerts.timeZone).day,
    windowStartDay: readLocalMoment(windowStart, alerts.timeZone).day,
    sentAt: now.toISOString()
  };
});
