import type { ReactNode } from 'react';
import { RealreachMark } from '@/product/RealreachMark';

type FullPageMessageProps = {
  title: string;
  description: string;
  action: ReactNode;
};

/** A whole page with one thing to say, laid out as onboarding is. */
export const FullPageMessage = ({ title, description, action }: FullPageMessageProps) => (
  <main className="min-h-svh bg-background px-4 py-12">
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
      <RealreachMark isTiled />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div>{action}</div>
    </div>
  </main>
);
