import type { Alerts, DeliveryTrigger, LocalMoment, SlackChannel, SlackUser } from '../types';

const weekdayNumbers: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7
};

const slackIDPattern = /^[CGUW][A-Z0-9]{6,}$/;

export function readLocalMoment(now: Date, timeZone: string): LocalMoment {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone === '' ? 'UTC' : timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(now);
  const readPart = (type: string) => {
    const match = parts.find((part) => part.type === type);
    return match !== undefined ? match.value : '';
  };
  const weekday = weekdayNumbers[readPart('weekday')];
  return {
    day: `${readPart('year')}-${readPart('month')}-${readPart('day')}`,
    weekday: weekday !== undefined ? weekday : 0,
    minuteOfDay: Number(readPart('hour')) * 60 + Number(readPart('minute'))
  };
}

/** Whether alerts are on and have somewhere to go. */
export function hasAlertTarget(alerts: Alerts): boolean {
  return alerts.isEnabled === true && alerts.slackChannel.trim() !== '';
}

function normalizeSlackName(name: string): string {
  return name.trim().replace(/^[#@]/, '').toLowerCase().replace(/\s+/g, '-');
}

export function chooseSlackTarget(
  requested: string,
  channels: SlackChannel[],
  users: SlackUser[]
): string | null {
  const trimmed = requested.trim().replace(/^[#@]/, '');
  if (slackIDPattern.test(trimmed) === true) return trimmed;
  const wanted = normalizeSlackName(requested);
  if (wanted === '') return null;
  const channel = channels.find((candidate) => normalizeSlackName(candidate.name) === wanted);
  if (channel !== undefined) return channel.id;
  const user = users.find(
    (candidate) =>
      normalizeSlackName(candidate.name) === wanted ||
      normalizeSlackName(candidate.realName) === wanted
  );
  return user !== undefined ? user.id : null;
}

export function markSlackNotFound(destinations: string): string {
  return destinations
    .split(', ')
    .map((place) =>
      place.startsWith('slack:') === true ? `slack-not-found:${place.slice(6)}` : place
    )
    .join(', ');
}

export const alertsToolName = 'Tiltly: instant alerts';

const alertsTriggerName = 'Instant alerts';

const alertsCron = '*/15 * * * *';

export function chooseAlertTriggers(alerts: Alerts): DeliveryTrigger[] {
  if (hasAlertTarget(alerts) === false) return [];
  return [{ name: alertsTriggerName, cron: alertsCron, data: alerts }];
}
