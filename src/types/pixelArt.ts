/** A colour as red, green and blue channels from 0 to 255. */
export type RGB = [number, number, number];

/** How a pixel sky is painted: where it fades to paper, which way, and how cloudy its sides are. */
export type SkyOptions = {
  /** Size of one sky pixel in CSS pixels. */
  pixelSize: number;
  /** From this height (0 top, 1 bottom) the sky starts fading into the paper... */
  fadeFrom: number;
  /** ...and here it is paper. Values above 1 never fade. */
  fadeTo: number;
  /** Fades upward instead of downward, for a band at the bottom of a page. */
  isFlipped: boolean;
  /** How much the left and right edges gather clouds, from 0 to 1. */
  edgeClouds: number;
  /** The colour it fades into: the page's background, light or dark. */
  paper: RGB;
};

/** How a pixel face is drawn: in colour as a buyer, or greyed as anyone else. */
export type FaceTone = 'colour' | 'grey';
