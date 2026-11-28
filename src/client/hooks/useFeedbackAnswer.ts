import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { describeRequestError } from '@/lib/errors';
import { createLatestWriter } from '@/lib/latestWrite';
import { readServerActionData } from '@/lib/serverActionResult';
import { errorToastDuration } from '@/lib/timing';
import { recordFeedbackAction } from '@/server/actions/organizations';
import type { LatestWriter } from '@/types';

export function useFeedbackAnswer(
  organizationID: string,
  initialFeedback: boolean | null
): { shownFeedback: boolean | null; answer: (isUseful: boolean) => void } {
  const [shownFeedback, setShownFeedback] = useState(initialFeedback);
  const confirmedFeedbackRef = useRef(initialFeedback);
  const writerRef = useRef<LatestWriter<boolean> | null>(null);
  if (writerRef.current === null) {
    writerRef.current = createLatestWriter({
      write: async (isUseful: boolean) =>
        readServerActionData(await recordFeedbackAction(organizationID, isUseful)),
      onWritten: (written: boolean) => {
        confirmedFeedbackRef.current = written;
        setShownFeedback(written);
        toast('Thanks, that helps us pick better.', { id: `feedback-${organizationID}` });
      },
      onFailed: (error) => {
        setShownFeedback(confirmedFeedbackRef.current);
        toast.error(describeRequestError(error, navigator.onLine), {
          duration: errorToastDuration
        });
      }
    });
  }
  const writer = writerRef.current;

  const answer = (isUseful: boolean) => {
    setShownFeedback(isUseful);
    writer.write(isUseful);
  };

  return { shownFeedback, answer };
}
