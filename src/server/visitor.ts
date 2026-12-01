import 'server-only';
import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { getSessionSecret } from './cargo/settings';

/**
 * Who is asking for a public read, as a hash that changes every UTC day: enough to cap one
 * visitor's reads, and nothing to identify them by.
 */
export async function getVisitorKey(day: string): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get('x-forwarded-for');
  const [firstForwarded = ''] = forwarded !== null ? forwarded.split(',') : [];
  const address = forwarded !== null ? firstForwarded.trim() : requestHeaders.get('x-real-ip');
  const secret = getSessionSecret();
  return createHash('sha256')
    .update(
      `${address !== null ? address : 'unknown'}:${day}:${secret !== undefined ? secret : ''}`
    )
    .digest('hex')
    .slice(0, 24);
}
