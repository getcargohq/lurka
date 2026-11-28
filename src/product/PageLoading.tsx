import { Spinner } from '@cargo-ai/ui/primitives/spinner';

/** Shown at once while a page reads from Cargo, instead of leaving the last page up. */
export const PageLoading = () => (
  <div className="flex h-full items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
    <Spinner /> Loading
  </div>
);
