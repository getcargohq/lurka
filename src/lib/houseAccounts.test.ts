import { describe, expect, it } from 'vitest';
import { getHouseHandles, isHouseAccount } from './houseAccounts';
import { buildUser } from './testFixtures';

const author = buildUser('sample_user', { bio: 'Building @Acme_HQ. Ex @OldCo, writes about GTM.' });

describe('getHouseHandles', () => {
  it('counts the author and every account their bio names, in any case', () => {
    const house = getHouseHandles(author);
    expect(isHouseAccount(house, 'SAMPLE_USER')).toBe(true);
    expect(isHouseAccount(house, 'acme_hq')).toBe(true);
    expect(isHouseAccount(house, 'oldco')).toBe(true);
  });

  it('leaves everyone else in the crowd', () => {
    expect(isHouseAccount(getHouseHandles(author), 'someone_else')).toBe(false);
  });
});
