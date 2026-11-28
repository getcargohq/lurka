import { useCallback } from 'react';
import { toast } from 'sonner';
import { describeRequestError } from '@/lib/errors';
import { errorToastDuration } from '@/lib/timing';

export function useRunAction(): { runAction: (action: () => Promise<string>) => Promise<void> } {
  const runAction = useCallback(async (action: () => Promise<string>) => {
    try {
      toast(await action());
    } catch (error) {
      toast.error(describeRequestError(error, navigator.onLine), {
        duration: errorToastDuration
      });
    }
  }, []);

  return { runAction };
}
