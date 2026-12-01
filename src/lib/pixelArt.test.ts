import { describe, expect, it } from 'vitest';
import { getSeededRandom, getStringSeed, paintFace, paintSky, parseHexColor } from './pixelArt';
import { getAt } from './testFixtures';

const SKY_OPTIONS = {
  pixelSize: 3,
  fadeFrom: 2,
  fadeTo: 3,
  isFlipped: false,
  edgeClouds: 0.8,
  paper: [5, 5, 6] as [number, number, number]
};

describe('pixel art', () => {
  it('draws the same thing for the same seed', () => {
    expect(paintFace(42, 'color')).toEqual(paintFace(42, 'color'));
    expect(paintSky(20, 10, 7, SKY_OPTIONS)).toEqual(paintSky(20, 10, 7, SKY_OPTIONS));
    expect(getStringSeed('post:1')).toBe(getStringSeed('post:1'));
    expect(getSeededRandom(1)()).toBe(getSeededRandom(1)());
  });

  it('draws different faces for different seeds', () => {
    expect(paintFace(1, 'color')).not.toEqual(paintFace(2, 'color'));
  });

  it('paints an opaque 8 by 8 face, grey when asked', () => {
    const face = Array.from(paintFace(9, 'grey'));
    expect(face).toHaveLength(8 * 8 * 4);
    Array.from({ length: 64 }).forEach((_, index) => {
      expect(face[index * 4 + 3]).toBe(255);
      expect(Math.abs(getAt(face, index * 4) - getAt(face, index * 4 + 1))).toBeLessThanOrEqual(1);
    });
  });

  it('fades the sky into the page color where the options ask', () => {
    const sky = paintSky(40, 20, 3, { ...SKY_OPTIONS, fadeFrom: -1, fadeTo: -0.5 });
    Array.from({ length: 40 * 20 }).forEach((_, index) => {
      expect(Array.from(sky.slice(index * 4, index * 4 + 4))).toEqual([5, 5, 6, 255]);
    });
  });

  it('reads the page color from a hex value, white otherwise', () => {
    expect(parseHexColor('#050506')).toEqual([5, 5, 6]);
    expect(parseHexColor(' #F6F5F1')).toEqual([246, 245, 241]);
    expect(parseHexColor('oklch(0.1 0 0)')).toEqual([255, 255, 255]);
  });
});
