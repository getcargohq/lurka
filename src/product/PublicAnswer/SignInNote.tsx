import { CargoMark } from '@cargo-ai/ui/components/cargo-mark';

/** Sign-in with Cargo, free, and the terms it agrees to. */
export const SignInNote = () => (
  <span className="inline-flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
    Free with
    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
      <CargoMark className="h-3.5 w-auto" />
      Cargo.
    </span>
    <span>
      You agree to Cargo's{' '}
      <a href="/terms" className="underline underline-offset-2 hover:text-foreground">
        Terms
      </a>{' '}
      and{' '}
      <a href="/privacy" className="underline underline-offset-2 hover:text-foreground">
        Privacy Policy
      </a>
      .
    </span>
  </span>
);
