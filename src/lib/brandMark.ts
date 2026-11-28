/**
 * Lurka's mark on a 24 grid: two eyes glancing sideways from a tile, the buyers lurking in an
 * audience who read and never reply, and a pink dot in the corner for someone spotted (pink
 * means a buyer everywhere in Lurka). The app, the favicon and the share image all draw it
 * from these numbers, so they stay one mark.
 */
export const lurkaEyes = [
  { cx: 8, cy: 12.5 },
  { cx: 16, cy: 12.5 }
];

export const lurkaEye = {
  rx: 3.6,
  ry: 4.4,
  pupilRadius: 1.9,
  pupilOffsetX: 1.6,
  pupilOffsetY: -1.1
};

/** Outlined in the tile's colour, so it reads as a badge on the corner. */
export const lurkaSpot = { cx: 20, cy: 4, r: 2.6, outline: 1 };
