'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { type PointerEvent, type ReactNode, useRef } from 'react';

/** Degrees the card turns at its edges, and how much it rises under the pointer. */
const maxTiltX = 9;
const maxTiltY = 12;
const lift = 1.02;

/**
 * A card that tilts toward the pointer in 3D with a soft light following it, like a credit card
 * in a wallet app. Pointer-driven, so it moves in step with the mouse; touch and anyone who asked
 * for less motion get a still card.
 */
export const TiltCard = ({ children, className }: { children: ReactNode; className?: string }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLSpanElement>(null);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    const glare = glareRef.current;
    if (card === null || glare === null || event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches === true) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.transform = `perspective(1100px) rotateX(${((0.5 - y) * 2 * maxTiltX).toFixed(2)}deg) rotateY(${((x - 0.5) * 2 * maxTiltY).toFixed(2)}deg) scale(${lift})`;
    glare.style.opacity = '1';
    glare.style.transform = `translate(${(x * box.width).toFixed(0)}px, ${(y * box.height).toFixed(0)}px) translate(-50%, -50%)`;
  };

  const leave = () => {
    const card = cardRef.current;
    const glare = glareRef.current;
    if (card === null || glare === null) return;
    card.style.transform = '';
    glare.style.opacity = '0';
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={move}
      onPointerLeave={leave}
      className={cn(
        'relative rounded-3xl transition-transform duration-200 ease-out will-change-transform',
        className
      )}
    >
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
      >
        <span
          ref={glareRef}
          className="dark absolute top-0 left-0 size-72 rounded-full bg-foreground/10 opacity-0 blur-3xl transition-opacity duration-300"
        />
      </span>
    </div>
  );
};
