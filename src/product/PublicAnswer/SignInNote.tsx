import { CargoMark } from '@cargo-ai/ui/components/cargo-mark';

/**
 * Sign-in with Cargo, free, and the terms it agrees to. The short form, for the phone's pinned bar,
 * keeps the two links and drops the sentence around them.
 */
export const SignInNote = ({ isShort = false }: { isShort?: boolean }) => (
  <span className="inline-flex flex-wrap items-center justify-center gap-1 text-xs text-muted-foreground">
    Free with
    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
      <CargoMark className="h-3.5 w-auto" />
      Cargo.
    </span>
    <span>
      {isShort === true ? null : "You agree to Cargo's "}
      <a href="/terms" className="underline underline-offset-2 hover:text-foreground">
        Terms
      </a>
      {isShort === true ? ' · ' : ' and '}
      <a href="/privacy" className="underline underline-offset-2 hover:text-foreground">
        {isShort === true ? 'Privacy' : 'Privacy Policy'}
      </a>
      {isShort === true ? null : '.'}
    </span>
  </span>
);
