import { describe, expect, it } from 'vitest';
import { getSeededRandom, getStringSeed, paintFace, paintSky, parseHexColour } from './pixelArt';

const skyOptions = {
  pixelSize: 3,
  fadeFrom: 2,
  fadeTo: 3,
  isFlipped: false,
  edgeClouds: 0.8,
  paper: [5, 5, 6] as [number, number, number]
};

describe('pixel art', () => {
  it('draws the same thing for the same seed', () => {
    expect(paintFace(42, 'colour')).toEqual(paintFace(42, 'colour'));
    expect(paintSky(20, 10, 7, skyOptions)).toEqual(paintSky(20, 10, 7, skyOptions));
    expect(getStringSeed('post:1')).toBe(getStringSeed('post:1'));
    expect(getSeededRandom(1)()).toBe(getSeededRandom(1)());
  });

  it('draws different faces for different seeds', () => {
    expect(paintFace(1, 'colour')).not.toEqual(paintFace(2, 'colour'));
  });

  it('paints an opaque 8 by 8 face, grey when asked', () => {
    const face = paintFace(9, 'grey');
    expect(face).toHaveLength(8 * 8 * 4);
    Array.from({ length: 64 }).forEach((_, index) => {
      expect(face[index * 4 + 3]).toBe(255);
      expect(Math.abs(face[index * 4] - face[index * 4 + 1])).toBeLessThanOrEqual(1);
    });
  });

  it('fades the sky into the page colour where the options ask', () => {
    const sky = paintSky(40, 20, 3, { ...skyOptions, fadeFrom: -1, fadeTo: -0.5 });
    Array.from({ length: 40 * 20 }).forEach((_, index) => {
      expect(Array.from(sky.slice(index * 4, index * 4 + 4))).toEqual([5, 5, 6, 255]);
    });
  });

  it('reads the page colour from a hex value, white otherwise', () => {
    expect(parseHexColour('#050506')).toEqual([5, 5, 6]);
    expect(parseHexColour(' #F6F5F1')).toEqual([246, 245, 241]);
    expect(parseHexColour('oklch(0.1 0 0)')).toEqual([255, 255, 255]);
  });
});
