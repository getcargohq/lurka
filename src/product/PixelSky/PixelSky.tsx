'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useEffect, useRef } from 'react';
import { paintSky, parseHexColor } from '@/lib/pixelArt';
import type { SkyOptions } from '@/types';

type PixelSkyProps = {
  seed: number;
  /** Where the sky fades into the page; past 1 it never does. */
  fadeFrom?: number;
  fadeTo?: number;
  isFlipped?: boolean;
  edgeClouds?: number;
  className?: string;
};

/**
 * The grainy pink and blue sky behind a stage, painted once per size and theme on a canvas a few
 * times smaller than its box and scaled up without smoothing, so every sky pixel stays sharp. It
 * fades into the page's own background, so dark mode fades into dark.
 */
export const PixelSky = ({
  seed,
  fadeFrom = 2,
  fadeTo = 3,
  isFlipped = false,
  edgeClouds = 0.8,
  className
}: PixelSkyProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const painted = { width: 0, height: 0, paper: '' };
    const paint = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const paperText = getComputedStyle(document.documentElement).getPropertyValue('--background');
      const isSameSize =
        Math.abs(width - painted.width) < 24 && Math.abs(height - painted.height) < 24;
      if (width === 0 || height === 0 || (isSameSize === true && paperText === painted.paper))
        return;
      painted.width = width;
      painted.height = height;
      painted.paper = paperText;
      const pixelSize = width > 700 ? 3 : 2;
      const columns = Math.ceil(width / pixelSize);
      const rows = Math.ceil(height / pixelSize);
      const options: SkyOptions = {
        pixelSize,
        fadeFrom,
        fadeTo,
        isFlipped,
        edgeClouds,
        paper: parseHexColor(paperText)
      };
      canvas.width = columns;
      canvas.height = rows;
      const context = canvas.getContext('2d');
      if (context === null) return;
      context.putImageData(
        new ImageData(paintSky(columns, rows, seed, options), columns, rows),
        0,
        0
      );
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    // Light or dark changes the page's color, which the sky fades into.
    const themeWatcher = new MutationObserver(paint);
    themeWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style']
    });
    return () => {
      observer.disconnect();
      themeWatcher.disconnect();
    };
  }, [seed, fadeFrom, fadeTo, isFlipped, edgeClouds]);

  return (
    <canvas
      ref={canvasRef}
      className={cn(
        'pointer-events-none absolute inset-0 size-full dark:brightness-75 dark:saturate-75',
        className
      )}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
