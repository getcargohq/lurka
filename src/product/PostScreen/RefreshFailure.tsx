import { Alert, AlertDescription, AlertTitle } from '@cargo-ai/ui/primitives/alert';
import type { ReadFailure } from '@/types';
import { BuyCreditsButton } from './BuyCreditsButton';

type RefreshFailureProps = {
  reason: ReadFailure;
  message: string;
  /** Cargo's buy page, or null for someone Cargo shows no billing to. */
  buyURL: string | null;
};

/** Above an answer whose new read failed: why, and Buy credits when credits ran out. */
export const RefreshFailure = ({ reason, message, buyURL }: RefreshFailureProps) => {
  const isOutOfCredits = reason === 'noCredits';
  return (
    <Alert variant="destructive" className="mx-6 mt-4 w-auto">
      <AlertTitle>
        {isOutOfCredits === true
          ? 'No credits left to read it again'
          : 'It could not be read again'}
      </AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>
          {isOutOfCredits === true && buyURL === null
            ? 'Ask an admin of the workspace to buy credits. The answer below is the last one.'
            : `${message} The answer below is the last one.`}
        </span>
        {isOutOfCredits === true && buyURL !== null ? <BuyCreditsButton buyURL={buyURL} /> : null}
      </AlertDescription>
    </Alert>
  );
};
