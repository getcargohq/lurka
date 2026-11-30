import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHttpMetaAdapter } from './cargoMetaAdapter';

function setUp(answers: { status: number; body: unknown }[]) {
  const requests: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body: unknown;
  }[] = [];
  const send = (async (url: string, init: RequestInit) => {
    requests.push({
      url,
      method: String(init.method),
      headers: init.headers as Record<string, string>,
      body: init.body !== undefined ? JSON.parse(String(init.body)) : undefined
    });
    const answer = answers.shift();
    if (answer === undefined) throw new Error('no answer left');
    return new Response(JSON.stringify(answer.body), { status: answer.status });
  }) as typeof fetch;
  const adapter = createHttpMetaAdapter({
    baseURL: 'https://api.example.test/',
    token: 'hosted-token',
    workspaceUuid: 'workspace-uuid',
    fetch: send
  });
  return { adapter, requests };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Cargo meta over HTTP', () => {
  it('reads a key with its version, and a missing key as null', async () => {
    const { adapter, requests } = setUp([
      { status: 200, body: { value: ['a'], version: 4 } },
      { status: 404, body: { reason: 'keyNotFound' } }
    ]);

    expect(await adapter.get('public-index')).toEqual({ value: ['a'], version: 4 });
    expect(await adapter.get('public.1')).toBeNull();
    expect(requests[0]).toEqual(
      expect.objectContaining({
        url: 'https://api.example.test/v1/workspaceManagement/meta/public-index',
        method: 'GET',
        headers: expect.objectContaining({
          authorization: 'Bearer hosted-token',
          'selected-workspace-uuid': 'workspace-uuid'
        })
      })
    );
  });

  it('writes over a version with an expiry, and reports a version that moved', async () => {
    const { adapter, requests } = setUp([
      { status: 200, body: { value: { used: 1 }, version: 2 } },
      { status: 409, body: { reason: 'versionMismatch' } }
    ]);

    expect(
      await adapter.set('claims.x', { used: 1 }, { ifVersion: 1, expiresInSeconds: 60 })
    ).toEqual({ outcome: 'written', version: 2 });
    expect(await adapter.set('claims.x', { used: 2 }, { ifVersion: 1 })).toEqual({
      outcome: 'versionMismatch'
    });
    expect(requests[0].body).toEqual({ value: { used: 1 }, ifVersion: 1, expiresInSeconds: 60 });
    expect(requests[1].body).toEqual({ value: { used: 2 }, ifVersion: 1 });
  });

  it('reads many keys in one request, keyed by name', async () => {
    const { adapter, requests } = setUp([
      { status: 200, body: { entries: [{ key: 'public.1', value: 1, version: 1 }] } }
    ]);

    const found = await adapter.getBulk(['public.1', 'public.2']);

    expect([...found.entries()]).toEqual([['public.1', { value: 1, version: 1 }]]);
    expect(requests[0]).toEqual(
      expect.objectContaining({
        url: 'https://api.example.test/v1/workspaceManagement/meta/getBulk',
        method: 'POST',
        body: { keys: ['public.1', 'public.2'] }
      })
    );
  });

  it('throws and logs a refused call instead of answering as if empty', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { adapter } = setUp([{ status: 500, body: { errorMessage: 'boom' } }]);

    await expect(adapter.get('public.1')).rejects.toThrow(
      'Cargo meta GET public.1 answered HTTP 500.'
    );
  });
});
