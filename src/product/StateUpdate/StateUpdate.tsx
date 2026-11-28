'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { requestStateUpdate } from '@/product/requestStateUpdate';

/**
 * Brings the workspace to this version of the app once per visit, out of
 * sight. Only a failure is shown: the newest features wait on it.
 */
export const StateUpdate = () => {
  useEffect(() => {
    void requestStateUpdate().then((outcome) => {
      if (outcome !== null && outcome.isDeployed === false) {
        toast.error('Realreach could not update your Cargo workspace. It tries again next visit.');
      }
    });
  }, []);
  return null;
};
