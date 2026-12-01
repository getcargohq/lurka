import type { FaceTone, RGB, SkyOptions } from '../types';

/**
 * The window look's two drawings, painted pixel by pixel and the same for the same seed: the
 * grainy pink and blue sky behind the stages (TypeSafe's palette, our own texture) and the 8 by 8
 * faces that stand for people who engaged. A face is made up from its seed: it is nobody's photo.
 */

export function getSeededRandom(seed: number): () => number {
  const state = { value: seed >>> 0 };
  return () => {
    state.value = (state.value + 0x6d2b79f5) | 0;
    const first = Math.imul(state.value ^ (state.value >>> 15), 1 | state.value);
    const second = (first + Math.imul(first ^ (first >>> 7), 61 | first)) ^ first;
    return ((second ^ (second >>> 14)) >>> 0) / 4294967296;
  };
}

export function getStringSeed(text: string): number {
  return Array.from(text).reduce(
    (hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0,
    2166136261
  );
}

function getCellNoise(x: number, y: number, seed: number): number {
  const mixed =
    (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  const scrambled = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((scrambled ^ (scrambled >>> 16)) >>> 0) / 4294967296;
}

function getClamped(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function getSmoothStep(from: number, to: number, value: number): number {
  const t = getClamped((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

function getMixed(from: RGB, to: RGB, t: number): RGB {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t
  ];
}

function getRampColor(ramp: RGB[], t: number): RGB {
  const position = getClamped(t, 0, 0.9999) * (ramp.length - 1);
  const index = Math.floor(position);
  return getMixed(getItem(ramp, index), getItem(ramp, index + 1), position - index);
}

/** Smooth value noise over a seeded lattice, from 0 to 1. */
function getValueNoise(seed: number): (x: number, y: number) => number {
  const random = getSeededRandom(seed);
  const order = Array.from({ length: 256 }, (_, index) => index);
  order.forEach((_, index) => {
    const swap = 255 - index;
    const pick = Math.floor(random() * (swap + 1));
    const held = getItem(order, swap);
    order[swap] = getItem(order, pick);
    order[pick] = held;
  });
  const lattice = Array.from({ length: 512 }, (_, index) => getItem(order, index & 255));
  const values = Array.from({ length: 256 }, () => random());
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const column = xi & 255;
    const row = yi & 255;
    const corner = (dx: number, dy: number) =>
      getItem(values, getItem(lattice, getItem(lattice, column + dx) + row + dy));
    const a = corner(0, 0);
    const b = corner(1, 0);
    const c = corner(0, 1);
    const d = corner(1, 1);
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

const SKY_TOP: RGB = [100, 156, 198];
const SKY_LOW: RGB = [114, 178, 210];
const CLOUD_RAMP: RGB[] = [
  [126, 112, 212],
  [178, 90, 212],
  [208, 80, 208],
  [234, 80, 186],
  [240, 120, 190],
  [242, 168, 204]
];

/**
 * Paints a sky of `width` by `height` sky pixels into RGBA bytes: cyan-blue sky, magenta and
 * violet clouds lit from above, heavy grain, fading into the page's color where the options ask.
 */
export function paintSky(
  width: number,
  height: number,
  seed: number,
  options: SkyOptions
): Uint8ClampedArray<ArrayBuffer> {
  const bytes = new Uint8ClampedArray(width * height * 4);
  const noise = getValueNoise(seed);
  const warp = getValueNoise(seed + 17);
  const cover = 0.6;
  const scaleX = 1 / 330;
  const scaleY = 1 / 230;
  const getFractal = (x: number, y: number) =>
    [0, 1, 2, 3].reduce((sum, octave) => {
      const frequency = 2.13 ** octave;
      const amplitude = 0.5 * 0.47 ** octave;
      return sum + amplitude * noise(x * frequency + octave * 7.3, y * frequency);
    }, 0) / 0.89;
  Array.from({ length: height }).forEach((_, y) => {
    const fy = y / height;
    const vertical = options.isFlipped === true ? 1 - fy : fy;
    const realY = (options.isFlipped === true ? height - y : y) * options.pixelSize;
    const fade = getSmoothStep(options.fadeFrom, options.fadeTo, vertical);
    const sky = getMixed(SKY_TOP, SKY_LOW, vertical);
    Array.from({ length: width }).forEach((__, x) => {
      const offset = (y * width + x) * 4;
      const realX = x * options.pixelSize;
      bytes[offset + 3] = 255;
      if (fade * 1.06 > getCellNoise(x, y, seed)) {
        bytes[offset] = options.paper[0];
        bytes[offset + 1] = options.paper[1];
        bytes[offset + 2] = options.paper[2];
        return;
      }
      const fx = realX / (width * options.pixelSize);
      const wx = realX * scaleX + (warp(realX / 190, realY / 190) - 0.5) * 0.6;
      const wy = realY * scaleY;
      const edge = options.edgeClouds * (getSmoothStep(0.42, 0, fx) + getSmoothStep(0.58, 1, fx));
      const density = getFractal(wx, wy) + edge * 0.38 - 0.1;
      const isCloud =
        getSmoothStep(cover - 0.035, cover + 0.035, density) > getCellNoise(y + 5, x, seed + 3);
      const lit = getClamped((density - getFractal(wx, wy - 8 * scaleY)) * 10, -1, 1);
      const base =
        isCloud === true
          ? getRampColor(CLOUD_RAMP, 0.08 + ((density - cover) / (1 - cover)) * 1.25 + lit * 0.32)
          : sky;
      const tinted = getMixed(base, options.paper, fade * 0.8);
      const grain = 0.9 + 0.2 * getCellNoise(x + 911, y + 37, seed);
      const jitter = (getCellNoise(x + 3, y + 1999, seed) - 0.5) * 14;
      bytes[offset] = getClamped(tinted[0] * grain + jitter, 0, 255);
      bytes[offset + 1] = getClamped(tinted[1] * grain - jitter * 0.5, 0, 255);
      bytes[offset + 2] = getClamped(tinted[2] * grain + jitter * 0.3, 0, 255);
    });
  });
  return bytes;
}

/** "#f6f5f1" as channels, or white for anything that is not a six-digit hex color. */
export function parseHexColor(text: string): RGB {
  const match = text.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (match === null) return [255, 255, 255];
  const [, red = 'ff', green = 'ff', blue = 'ff'] = match;
  return [parseInt(red, 16), parseInt(green, 16), parseInt(blue, 16)];
}

const BACKGROUNDS: RGB[] = [
  [96, 104, 120],
  [128, 116, 104],
  [84, 112, 132],
  [140, 128, 148],
  [104, 124, 108],
  [150, 140, 120],
  [70, 76, 90],
  [180, 168, 156]
];
const SKINS: RGB[] = [
  [236, 196, 164],
  [214, 168, 132],
  [178, 128, 96],
  [140, 96, 70],
  [98, 66, 48],
  [244, 214, 190]
];
const HAIRS: RGB[] = [
  [40, 30, 26],
  [86, 58, 40],
  [150, 110, 70],
  [210, 180, 120],
  [24, 24, 28],
  [120, 120, 124]
];
const SHIRTS: RGB[] = [
  [30, 30, 36],
  [52, 84, 140],
  [200, 200, 204],
  [120, 40, 60],
  [60, 110, 90],
  [230, 230, 232]
];

/**
 * An 8 by 8 face as RGBA bytes, made up from its seed: a background, a head and shoulders, hair
 * and a hint of eyes, each pixel nudged so no two faces match. Greyed for people who could not buy.
 */
export function paintFace(seed: number, tone: FaceTone): Uint8ClampedArray<ArrayBuffer> {
  const random = getSeededRandom(seed);
  const pickColor = (palette: RGB[]) => getItem(palette, Math.floor(random() * palette.length));
  const background = pickColor(BACKGROUNDS);
  const skin = pickColor(SKINS);
  const hair = pickColor(HAIRS);
  const shirt = pickColor(SHIRTS);
  const hairLine = random() > 0.5 ? 2 : 1;
  const isWide = random() > 0.5;
  const bytes = new Uint8ClampedArray(8 * 8 * 4);
  Array.from({ length: 64 }).forEach((_, index) => {
    const x = index % 8;
    const y = Math.floor(index / 8);
    const isHead =
      y >= 1 && y <= 5 && x >= (isWide === true ? 2 : 2.5) && x <= (isWide === true ? 5 : 5.5);
    const isShoulder = y >= 6 && x >= 1 && x <= 6;
    const isHair = isHead === true && y <= hairLine;
    const isEye = y === 3 && (x === 3 || x === 5) && isHead === true;
    const color =
      isEye === true
        ? getMixed(skin, [20, 20, 24], 0.7)
        : isHair === true
          ? hair
          : isHead === true
            ? skin
            : isShoulder === true
              ? shirt
              : background;
    const nudge = (random() - 0.5) * 22;
    const lit: RGB = [color[0] + nudge, color[1] + nudge, color[2] + nudge];
    const grey = lit[0] * 0.3 + lit[1] * 0.59 + lit[2] * 0.11;
    const shown: RGB = tone === 'grey' ? [grey, grey, grey] : lit;
    bytes[index * 4] = getClamped(shown[0], 0, 255);
    bytes[index * 4 + 1] = getClamped(shown[1], 0, 255);
    bytes[index * 4 + 2] = getClamped(shown[2], 0, 255);
    bytes[index * 4 + 3] = 255;
  });
  return bytes;
}

/**
 * An item at an index the drawing computed itself: masked to the lattice, or within a palette.
 * Missing means the drawing is broken, so it throws rather than paint garbage.
 */
function getItem<Item>(items: readonly Item[], index: number): Item {
  const item = items[index];
  if (item === undefined) throw new RangeError(`No item at ${index} of ${items.length}.`);
  return item;
}
