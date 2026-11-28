import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyCargoRequest } from './requestSignature';

const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
const jwk = publicKey.export({ format: 'jwk' }) as { x: string };
const publicKeys = [{ kty: 'OKP' as const, crv: 'Ed25519' as const, x: jwk.x, kid: 'key-1' }];
const nowSeconds = 1_800_000_000;
const rawBody = '{"subscriptionUuid":"s"}';

function sign(requestId: string, timestamp: number, body: string): string {
  const signature = crypto.sign(null, Buffer.from(`${requestId}.${timestamp}.${body}`), privateKey);
  return `ed25519=${signature.toString('base64')}`;
}

function buildHeaders(overrides: Partial<Record<string, string | null>> = {}) {
  return {
    requestId: 'req-1',
    timestamp: String(nowSeconds),
    keyId: 'key-1',
    signature: sign('req-1', nowSeconds, rawBody),
    ...overrides
  };
}

describe('checking a call came from Cargo', () => {
  it('accepts a fresh call signed with one of Cargo’s keys', () => {
    expect(verifyCargoRequest({ headers: buildHeaders(), rawBody, nowSeconds, publicKeys })).toBe(
      true
    );
  });

  it('refuses a changed body, an old timestamp, an unknown key or a missing signature', () => {
    expect(
      verifyCargoRequest({ headers: buildHeaders(), rawBody: '{}', nowSeconds, publicKeys })
    ).toBe(false);
    expect(
      verifyCargoRequest({
        headers: buildHeaders(),
        rawBody,
        nowSeconds: nowSeconds + 600,
        publicKeys
      })
    ).toBe(false);
    expect(
      verifyCargoRequest({
        headers: buildHeaders({ keyId: 'key-2' }),
        rawBody,
        nowSeconds,
        publicKeys
      })
    ).toBe(false);
    expect(
      verifyCargoRequest({
        headers: buildHeaders({ signature: null }),
        rawBody,
        nowSeconds,
        publicKeys
      })
    ).toBe(false);
  });
});
