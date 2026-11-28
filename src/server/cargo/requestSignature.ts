import 'server-only';
import crypto from 'node:crypto';
import { z } from 'zod';
import { readCargoApiURL } from './settings';

const toleranceSeconds = 5 * 60;

const keysLifetimeMs = 60 * 60 * 1000;

/**
 * The least time between two lookups for a key id not seen before. Anyone can
 * send any key id, and these routes run before any sign-in: without a gap,
 * made-up ids would have every request fetch Cargo's keys.
 */
const unknownKeyRefreshGapMs = 60 * 1000;

/** An Ed25519 signature is 64 bytes. */
const signatureBytesLength = 64;

const signaturePrefix = 'ed25519=';

const answeredLimit = 10_000;

const publicKeySchema = z.object({
  kty: z.literal('OKP'),
  crv: z.literal('Ed25519'),
  x: z.string().min(1),
  kid: z.string().min(1)
});

const keySetSchema = z.object({ keys: z.array(publicKeySchema) });

type CargoPublicKey = z.infer<typeof publicKeySchema>;

type CargoRequestHeaders = {
  requestId: string | null;
  timestamp: string | null;
  keyId: string | null;
  signature: string | null;
};

/** Request ids answered inside the window, with when each may be forgotten. */
const answered = new Map<string, number>();

let cachedKeys: { keys: CargoPublicKey[]; fetchedAt: number } | undefined;

let lastUnknownKeyRefreshAt = 0;

/**
 * Whether a call came from Cargo: a fresh `x-cargo-timestamp`, and an
 * `x-cargo-signature` (`ed25519=<base64>`) that verifies over
 * `${requestId}.${timestamp}.${body}` with the key `x-cargo-key-id` names.
 * The app holds no secret: the keys are public.
 */
export function verifyCargoRequest(payload: {
  headers: CargoRequestHeaders;
  rawBody: string;
  nowSeconds: number;
  publicKeys: CargoPublicKey[];
}): boolean {
  const { headers, rawBody, nowSeconds, publicKeys } = payload;
  const { requestId, timestamp, keyId, signature } = headers;
  if (
    requestId === null ||
    timestamp === null ||
    keyId === null ||
    signature === null ||
    signature.startsWith(signaturePrefix) === false
  ) {
    return false;
  }
  const sentAt = Number(timestamp);
  if (Number.isInteger(sentAt) === false || Math.abs(nowSeconds - sentAt) > toleranceSeconds) {
    return false;
  }
  const publicKey = publicKeys.find((candidate) => candidate.kid === keyId);
  if (publicKey === undefined) return false;
  const signatureBytes = Buffer.from(signature.slice(signaturePrefix.length), 'base64');
  if (signatureBytes.length !== signatureBytesLength) return false;
  // Node throws on a key or signature it cannot read: anything that does not
  // verify is refused, never a server error.
  try {
    return crypto.verify(
      null,
      Buffer.from(`${requestId}.${timestamp}.${rawBody}`),
      crypto.createPublicKey({ key: publicKey, format: 'jwk' }),
      signatureBytes
    );
  } catch {
    return false;
  }
}

async function readPublicKeys(isRefresh: boolean): Promise<CargoPublicKey[]> {
  if (
    isRefresh === false &&
    cachedKeys !== undefined &&
    Date.now() - cachedKeys.fetchedAt < keysLifetimeMs
  ) {
    return cachedKeys.keys;
  }
  try {
    const response = await fetch(`${readCargoApiURL()}/meta/public-keys/requests`, {
      cache: 'no-store'
    });
    const parsed = keySetSchema.safeParse(await response.json());
    if (parsed.success === false) return cachedKeys !== undefined ? cachedKeys.keys : [];
    cachedKeys = { keys: parsed.data.keys, fetchedAt: Date.now() };
    return parsed.data.keys;
  } catch {
    return cachedKeys !== undefined ? cachedKeys.keys : [];
  }
}

function isAnswered(requestId: string): boolean {
  const expiresAt = answered.get(requestId);
  return expiresAt !== undefined && expiresAt > Date.now();
}

/**
 * Checks a call against Cargo's public keys, kept for an hour. A key id not
 * seen before is looked up once more, at most once a minute, so a key Cargo
 * just rotated in is picked up without waiting. The body is passed as read,
 * since the request's own can be read only once.
 */
export async function checkCargoRequest(request: Request, rawBody: string): Promise<boolean> {
  const headers: CargoRequestHeaders = {
    requestId: request.headers.get('x-cargo-request-id'),
    timestamp: request.headers.get('x-cargo-timestamp'),
    keyId: request.headers.get('x-cargo-key-id'),
    signature: request.headers.get('x-cargo-signature')
  };
  if (headers.requestId !== null && isAnswered(headers.requestId) === true) return false;
  const kept = await readPublicKeys(false);
  const isKnown = kept.some((publicKey) => publicKey.kid === headers.keyId);
  const canRefresh = Date.now() - lastUnknownKeyRefreshAt >= unknownKeyRefreshGapMs;
  let publicKeys = kept;
  if (isKnown === false && canRefresh === true) {
    lastUnknownKeyRefreshAt = Date.now();
    publicKeys = await readPublicKeys(true);
  }
  return verifyCargoRequest({
    headers,
    rawBody,
    nowSeconds: Math.floor(Date.now() / 1000),
    publicKeys
  });
}

/**
 * Records that a signed call was answered, so the same body replayed inside
 * the timestamp window is refused. Only an answer Cargo will not retry counts:
 * Cargo resends a failed call (a 5xx) under the same request id, and that
 * retry must pass.
 */
export function rememberAnswered(
  request: Request,
  answer: { isFromCargo: boolean; status: number }
): void {
  const requestId = request.headers.get('x-cargo-request-id');
  if (requestId === null || answer.isFromCargo === false || answer.status >= 500) return;
  const now = Date.now();
  for (const [id, expiresAt] of answered) {
    if (expiresAt <= now || answered.size >= answeredLimit) answered.delete(id);
  }
  // Twice the tolerance: a timestamp can be that far ahead or behind.
  answered.set(requestId, now + 2 * toleranceSeconds * 1000);
}
