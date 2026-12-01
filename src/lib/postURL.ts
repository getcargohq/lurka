const POST_ID_PATTERN = /^\d{5,25}$/;

const STATUS_PATTERN =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[^/]+|i(?:\/web)?)\/status(?:es)?\/(\d{5,25})(?:[/?#].*)?$/i;

/**
 * The post id in what someone pasted: an X or Twitter post link, or the bare id.
 * Null for anything else, so nothing that is not a post reaches Cargo.
 */
export function parsePostID(input: string): string | null {
  const trimmed = input.trim();
  if (POST_ID_PATTERN.test(trimmed) === true) return trimmed;
  const withScheme = /^https?:\/\//i.test(trimmed) === true ? trimmed : `https://${trimmed}`;
  const match = withScheme.match(STATUS_PATTERN);
  if (match === null || match[1] === undefined) return null;
  return match[1];
}

export function buildPostURL(handle: string, postID: string): string {
  return `https://x.com/${encodeURIComponent(handle !== '' ? handle : 'i')}/status/${postID}`;
}
