import 'server-only';

/** X serves profile photos from this host only; nothing else is fetched into a card. */
const PHOTO_HOST = 'pbs.twimg.com';
const TIMEOUT_MILLISECONDS = 2500;
const MAX_BYTES = 512 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * The author's X photo as a data URI, so the card renderer never waits on the network itself.
 * Empty when there is none, it is not on X's photo host, or it is slow or too large: the card
 * shows the author's initial instead and still renders.
 */
export async function getAuthorPhoto(url: string): Promise<string> {
  if (URL.canParse(url) === false) return '';
  const parsed = new URL(getLargerPhotoURL(url));
  if (parsed.protocol !== 'https:' || parsed.hostname !== PHOTO_HOST) return '';
  try {
    const response = await fetch(parsed, { signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS) });
    const header = response.headers.get('content-type');
    const [type = ''] = (header !== null ? header : '').split(';');
    if (response.ok === false || ALLOWED_TYPES.includes(type) === false) return '';
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) return '';
    return `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
  } catch {
    return '';
  }
}

/** The 200 by 200 version of an X profile photo, sharp at the card's 48 pixels. */
function getLargerPhotoURL(url: string): string {
  return url.replace(/_normal(\.[a-z]+)$/i, '_200x200$1');
}
