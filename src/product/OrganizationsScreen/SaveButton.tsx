import { Button } from '@cargo-ai/ui/primitives/button';
import { BookmarkIcon } from 'lucide-react';
import { useSaveToggle } from '@/client/hooks';
import type { Organization } from '@/types';

type SaveButtonProps = {
  organization: Organization;
  onChange: (organization: Organization) => void;
};

export const SaveButton = ({ organization, onChange }: SaveButtonProps) => {
  const { isSavedShown, toggleSaved } = useSaveToggle(organization, onChange);
  const label =
    isSavedShown === true
      ? `Remove ${organization.name} from Saved`
      : `Save ${organization.name} for later`;

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      aria-pressed={isSavedShown}
      onClick={toggleSaved}
    >
      <BookmarkIcon className={isSavedShown === true ? 'fill-current' : undefined} />
    </Button>
  );
};
