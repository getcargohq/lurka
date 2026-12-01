import { describe, expect, it } from 'vitest';
import type { Engager } from '../types';
import { removeHouseAccounts } from './houseAccounts';
import { buildUser } from './testFixtures';

const author = buildUser('sample_user', { bio: 'Building @Acme_HQ. Ex @OldCo, writes about GTM.' });

function buildCrowd(handles: string[]): Engager[] {
  return handles.map((handle) => ({ user: buildUser(handle), engagements: [] }));
}

function getHandles(people: Engager[]): string[] {
  return people.map((engager) => engager.user.handle);
}

describe('removeHouseAccounts', () => {
  it('drops the author and every account their bio names, in any case', () => {
    const crowd = buildCrowd(['SAMPLE_USER', 'acme_hq', 'oldco', 'someone_else']);

    expect(getHandles(removeHouseAccounts(crowd, author))).toEqual(['someone_else']);
  });

  it('leaves everyone else in the crowd', () => {
    const crowd = buildCrowd(['someone_else', 'another_one']);

    expect(getHandles(removeHouseAccounts(crowd, author))).toEqual(['someone_else', 'another_one']);
  });
});
