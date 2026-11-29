'use client';

import type { ReactNode } from 'react';
import { countClick } from '@/lib/countClick';

/** A link to sign in and unlock the post, counted for the loop stats. */
export const UnlockLink = ({
  href,
  className,
  children
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) => (
  <a href={href} className={className} onClick={() => countClick('unlockClicked')}>
    {children}
  </a>
);
