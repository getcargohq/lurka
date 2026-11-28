import { createHmac, timingSafeEqual } from 'node:crypto';
import { emptyRecentWrites, pruneRecentWrites } from './recentWriteStore';
import type { RecentWrites } from './recentWrites.types';

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function encodeRecentWrites(writes: RecentWrites, secret: string): string {
  const payload = Buffer.from(JSON.stringify(writes)).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

export function decodeRecentWrites(
  value: string | undefined,
  secret: string,
  now: number
): RecentWrites {
  if (value === undefined) return emptyRecentWrites;
  const [payload, signature] = value.split('.');
  if (payload === undefined || signature === undefined) return emptyRecentWrites;
  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || timingSafeEqual(expected, received) === false) {
    return emptyRecentWrites;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString()
    ) as Partial<RecentWrites>;
    return pruneRecentWrites(
      {
        organizations: parsed.organizations !== undefined ? parsed.organizations : {},
        feedback: parsed.feedback !== undefined ? parsed.feedback : {},
        messages: parsed.messages !== undefined ? parsed.messages : {}
      },
      now
    );
  } catch {
    return emptyRecentWrites;
  }
}
