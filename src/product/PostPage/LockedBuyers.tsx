import { Button } from '@cargo-ai/ui/primitives/button';
import { Lock } from 'lucide-react';
import { formatCount } from '@/lib/format';

type LockedBuyersProps = {
  buyerCount: number;
  signInHref: string;
};

const placeholderRows = ['w-40', 'w-32', 'w-44', 'w-36', 'w-28'];

/**
 * The buyers, locked. The rows are placeholders, not blurred names: a public page never
 * sends anyone's name to the browser.
 */
export const LockedBuyers = ({ buyerCount, signInHref }: LockedBuyersProps) => (
  <section className="relative overflow-hidden rounded-2xl border bg-card">
    <div className="divide-y blur-sm select-none" aria-hidden="true">
      {placeholderRows.map((width) => (
        <div key={width} className="flex items-center gap-3 px-5 py-3.5">
          <span className="size-8 rounded-full bg-muted" />
          <span className="flex flex-1 flex-col gap-1.5">
            <span className={`h-3 rounded bg-foreground ${width}`} />
            <span className="h-2.5 w-56 rounded bg-muted" />
          </span>
          <span className="h-5 w-10 rounded-full bg-muted" />
        </div>
      ))}
    </div>
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card/70 p-6 text-center">
      <Lock className="size-5" aria-hidden="true" />
      <p className="font-semibold">
        See the {formatCount(buyerCount)} who could buy, with their work email
      </p>
      <p className="max-w-sm text-sm text-muted-foreground">
        Sign in to unlock the list on this page. It runs in your own Cargo workspace.
      </p>
      <Button asChild variant="brand">
        <a href={signInHref}>Sign in with Cargo</a>
      </Button>
    </div>
  </section>
);
