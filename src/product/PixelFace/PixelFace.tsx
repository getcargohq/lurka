'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useEffect, useRef } from 'react';
import { paintFace } from '@/lib/pixelArt';
import type { FaceTone } from '@/types';

type PixelFaceProps = {
  seed: number;
  tone?: FaceTone;
  /** A pink ring for someone who could buy. */
  isBuyer?: boolean;
  className?: string;
};

/**
 * Someone who engaged, as an 8 by 8 face made up from a seed and scaled up without smoothing.
 * It stands for a person and is nobody's photo, so a public page can show the crowd.
 */
export const PixelFace = ({
  seed,
  tone = 'colour',
  isBuyer = false,
  className
}: PixelFaceProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current === null ? null : canvasRef.current.getContext('2d');
    if (context === null) return;
    context.putImageData(new ImageData(paintFace(seed, tone), 8, 8), 0, 0);
  }, [seed, tone]);

  return (
    <canvas
      ref={canvasRef}
      width={8}
      height={8}
      className={cn(
        'shrink-0 rounded-full ring-offset-2 ring-offset-background',
        isBuyer === true ? 'ring-2 ring-buyer' : 'ring-1 ring-foreground',
        tone === 'grey' ? 'opacity-75' : undefined,
        className
      )}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
