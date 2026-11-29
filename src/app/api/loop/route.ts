import { loopClickBody } from '@/lib/validators';
import { recordLoopEvent } from '@/server/loopStats';

/** Counts a click that leaves the page, sent with `navigator.sendBeacon` so it survives the navigation. */
export async function POST(request: Request): Promise<Response> {
  const parsed = loopClickBody.safeParse(await request.json().catch(() => null));
  if (parsed.success === false) return new Response(null, { status: 400 });
  await recordLoopEvent(parsed.data.event);
  return new Response(null, { status: 204 });
}
