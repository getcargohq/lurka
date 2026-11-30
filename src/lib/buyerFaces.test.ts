import { describe, expect, it } from 'vitest';
import { getBuyerSeeds, getFaceSize } from './buyerFaces';

describe('buyer faces', () => {
  it('draws few buyers big and a crowd small', () => {
    expect(getFaceSize(2)).toBe('size-12');
    expect(getFaceSize(8)).toBe('size-9');
    expect(getFaceSize(17)).toBe('size-7');
  });

  it('gives a post the same faces every time, a different one each', () => {
    expect(getBuyerSeeds('1', 3)).toEqual(getBuyerSeeds('1', 3));
    expect(new Set(getBuyerSeeds('1', 3)).size).toBe(3);
  });
});
