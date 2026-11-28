import { z } from 'zod';

export const appURL = process.env.TILTLY_APP_URL !== undefined ? process.env.TILTLY_APP_URL : '';
export const recordLimit = 500;

// The app writes the alert choices into the alerts tool's trigger, and the trigger hands them to
// the workflow as its input.
export const alertsInput = z.object({
  isEnabled: z.boolean(),
  slackChannel: z.string(),
  slackChannelLabel: z.string(),
  timeZone: z.string()
});
