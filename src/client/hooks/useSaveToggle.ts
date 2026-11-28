import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { describeRequestError } from '@/lib/errors';
import { createLatestWriter } from '@/lib/latestWrite';
import { readServerActionData } from '@/lib/serverActionResult';
import { errorToastDuration, pendingSaveLifetimeMs } from '@/lib/timing';
import { saveOrganizationAction } from '@/server/actions/organizations';
import type { LatestWriter, Organization } from '@/types';
import { useAppStore } from '../store';

export function useSaveToggle(
  organization: Organization,
  onWritten: (written: Organization) => void
): { isSavedShown: boolean; toggleSaved: () => void } {
  const [isSavedShown, setIsSavedShown] = useState(organization.isSaved);
  const confirmedSavedRef = useRef(organization.isSaved);
  const onWrittenRef = useRef(onWritten);
  onWrittenRef.current = onWritten;
  const writerRef = useRef<LatestWriter<boolean> | null>(null);
  if (writerRef.current === null) {
    writerRef.current = createLatestWriter({
      write: async (shouldSave: boolean) =>
        readServerActionData(await saveOrganizationAction(organization.organizationID, shouldSave)),
      onWritten: (written: Organization) => {
        useAppStore.getState().rememberPendingSave(written, Date.now() + pendingSaveLifetimeMs);
        confirmedSavedRef.current = written.isSaved;
        setIsSavedShown(written.isSaved);
        onWrittenRef.current(written);
        toast(written.isSaved === true ? 'Saved for later.' : 'Removed from Saved.', {
          id: `saved-${written.organizationID}`
        });
      },
      onFailed: (error) => {
        useAppStore.getState().forgetPendingSave(organization.organizationID);
        setIsSavedShown(confirmedSavedRef.current);
        toast.error(describeRequestError(error, navigator.onLine), {
          duration: errorToastDuration
        });
      }
    });
  }
  const writer = writerRef.current;

  const toggleSaved = () => {
    const shouldSave = isSavedShown === false;
    setIsSavedShown(shouldSave);
    useAppStore
      .getState()
      .rememberPendingSave(
        { ...organization, isSaved: shouldSave },
        Date.now() + pendingSaveLifetimeMs
      );
    writer.write(shouldSave);
  };

  return { isSavedShown, toggleSaved };
}
