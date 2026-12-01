import { describe, expect, it } from 'vitest';
import { groupReadsForQueries } from './readGroups';

describe('groupReadsForQueries', () => {
  it('keeps reads in one query until their rows would pass the limit', () => {
    const reads = [
      { postID: '1', peopleCount: 400 },
      { postID: '2', peopleCount: 500 },
      { postID: '3', peopleCount: 300 },
      { postID: '4', peopleCount: 2000 }
    ];

    expect(
      groupReadsForQueries(reads, 1000).map((group) => group.map((read) => read.postID))
    ).toEqual([['1', '2'], ['3'], ['4']]);
  });
});
