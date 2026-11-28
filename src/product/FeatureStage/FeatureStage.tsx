import type { ReactNode } from 'react';

/** The stage a feature's picture stands on: a rounded panel a shade off the page, as Olna's. */
export const FeatureStage = ({ children }: { children: ReactNode }) => (
  <div className="relative overflow-hidden rounded-3xl border bg-muted p-6 sm:p-10">
    <div className="relative mx-auto w-full max-w-md">{children}</div>
  </div>
);
