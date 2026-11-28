'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { BookmarkIcon, CheckIcon } from 'lucide-react';
import { useState } from 'react';
import { useRunAction, useSaveToggle } from '@/client/hooks';
import { readServerActionData } from '@/lib/serverActionResult';
import { addOrganizationToCRMAction } from '@/server/actions/organizations';
import type { Organization } from '@/types';

type OrganizationActionsProps = {
  initialOrganization: Organization;
  crmName: string;
};

export const OrganizationActions = ({ initialOrganization, crmName }: OrganizationActionsProps) => {
  const [organization, setOrganization] = useState(initialOrganization);
  const [isAddingToCRM, setIsAddingToCRM] = useState(false);
  const { runAction } = useRunAction();
  const { isSavedShown, toggleSaved } = useSaveToggle(initialOrganization, setOrganization);

  const addToCRM = async () => {
    if (isAddingToCRM === true) return;
    setIsAddingToCRM(true);
    await runAction(async () => {
      const written = readServerActionData(
        await addOrganizationToCRMAction(organization.organizationID)
      );
      setOrganization(written);
      return written.crmOwnerName !== null
        ? `In ${crmName}, owned by ${written.crmOwnerName}.`
        : `Added to ${crmName}. It has no owner yet.`;
    });
    setIsAddingToCRM(false);
  };

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={toggleSaved} aria-pressed={isSavedShown}>
        <BookmarkIcon className={isSavedShown === true ? 'fill-current' : undefined} />
        <span className="max-sm:hidden">{isSavedShown === true ? 'Saved' : 'Save for later'}</span>
      </Button>
      <Button
        size="sm"
        onClick={addToCRM}
        disabled={organization.isInCRM === true || isAddingToCRM === true}
        aria-busy={isAddingToCRM}
      >
        {isAddingToCRM === true ? <Spinner /> : null}
        {organization.isInCRM === true && isAddingToCRM === false ? (
          <CheckIcon className="animate-in fade-in" />
        ) : null}
        {isAddingToCRM === true
          ? `Adding to ${crmName}…`
          : organization.isInCRM === true
            ? `In ${crmName}`
            : `Add to ${crmName}`}
      </Button>
    </div>
  );
};
