import 'server-only';
import { z } from 'zod';
import { formatDailyListEmail, formatDailyListForSlack } from '../../../../lib/deliveryMessages';
import { isValidTimeZone } from '../../../../lib/timeZone';
import { buildCargoApi } from '../../../cargo/client';
import { createLiveCargoClient } from '../client';

type ComposeResult = {
  status: number;
  body:
    | { outcome: 'composed'; subject: string; html: string; text: string; markdown: string }
    | { outcome: 'nothingToSay' }
    | { error: string };
};

const requestSchema = z.object({
  subscriptionUuid: z.string().min(1),
  userUuid: z.string().min(1),
  workspaceUuid: z.string().min(1),
  stateUuid: z.string().min(1).nullable(),
  // Checked here, so a zone Node does not know is a 400 Cargo does not retry.
  timeZone: z.string().min(1).refine(isValidTimeZone),
  token: z.string().min(1).nullable()
});

function parseRequest(rawBody: string): z.infer<typeof requestSchema> | null {
  try {
    const parsed = requestSchema.safeParse(JSON.parse(rawBody));
    return parsed.success === true ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Answers Cargo's call for one person's daily list: their Today, read as them
 * with the short-lived token Cargo sends, written as an email and as Slack
 * markdown; Cargo uses whichever the person's destination takes. A quiet day
 * sends nothing.
 */
export async function composeDailyList(payload: {
  rawBody: string;
  isFromCargo: boolean;
  appURL: string;
}): Promise<ComposeResult> {
  if (payload.isFromCargo === false) return { status: 401, body: { error: 'invalidSignature' } };
  const parsed = parseRequest(payload.rawBody);
  if (parsed === null) return { status: 400, body: { error: 'invalidBody' } };
  if (parsed.token === null) return { status: 200, body: { outcome: 'nothingToSay' } };
  try {
    const client = createLiveCargoClient(buildCargoApi(parsed.token, parsed.workspaceUuid));
    const today = await client.getToday();
    if (today.items.length === 0) return { status: 200, body: { outcome: 'nothingToSay' } };
    const email = formatDailyListEmail(today, payload.appURL);
    return {
      status: 200,
      body: {
        outcome: 'composed',
        subject: email.subject,
        html: email.bodyHTML,
        text: email.bodyText,
        markdown: formatDailyListForSlack(today, payload.appURL)
      }
    };
  } catch {
    // A read failed: Cargo retries on a 502 within the morning window.
    return { status: 502, body: { error: 'readFailed' } };
  }
}
