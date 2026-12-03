import type { Api } from '@cargo-ai/api';
import { describe, expect, it, vi } from 'vitest';
import { getMintedBuyCreditsURL } from './credits';

const WORKSPACE_UUID = '11111111-1111-4111-8111-111111111111';
const BUY_PAGE = `https://app.getcargo.io/workspaces/${WORKSPACE_UUID}/_handoff/credits/buy?returnTo=`;

function buildApi(createTemporary: ReturnType<typeof vi.fn>): Api {
  return { workspaceManagement: { token: { createTemporary } } } as unknown as Api;
}

describe('getMintedBuyCreditsURL', () => {
  it('puts a token that can only buy credits and save a card in the fragment', async () => {
    const createTemporary = vi.fn().mockResolvedValue({ token: 'tmp_abc' });

    const url = await getMintedBuyCreditsURL(buildApi(createTemporary), WORKSPACE_UUID);

    expect(createTemporary).toHaveBeenCalledWith({
      permissions: ['billing:credits:write', 'billing:paymentMethod:write'],
      ttlSeconds: 900
    });
    expect(url.startsWith(BUY_PAGE)).toBe(true);
    expect(url.endsWith('#token=tmp_abc')).toBe(true);
  });

  it('opens the plain page when Cargo refuses the token', async () => {
    const createTemporary = vi.fn().mockRejectedValue(new Error('permissionsNotGranted'));

    const url = await getMintedBuyCreditsURL(buildApi(createTemporary), WORKSPACE_UUID);

    expect(url.startsWith(BUY_PAGE)).toBe(true);
    expect(url.includes('#token=')).toBe(false);
  });
});
