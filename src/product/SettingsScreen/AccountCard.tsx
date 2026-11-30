import { Button } from '@cargo-ai/ui/primitives/button';
import { LogOutIcon } from 'lucide-react';
import { chooseSignOutPath } from '@/lib/routes';
import { PersonAvatar } from '@/product/PersonAvatar';
import { Window } from '@/product/Window';

/** The Cargo account the user signed in with, which their name and email come from. */
export const AccountCard = ({
  name,
  email,
  isFixtures
}: {
  name: string;
  email: string;
  isFixtures: boolean;
}) => (
  <Window label="cargo account" bodyClassName="flex flex-col gap-4 p-5 font-sans text-base">
    <div className="flex flex-col gap-1">
      <h2 className="font-medium">Cargo account</h2>
      <p className="text-sm text-muted-foreground">
        Lurka signs you in with Cargo. Your name and email come from your Cargo account.
      </p>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <PersonAvatar name={name} seed={name} size="lg" isInk />
      <div className="min-w-40 flex-1">
        <p className="truncate text-sm font-medium">{name !== '' ? name : 'You'}</p>
        <p className="truncate text-xs text-muted-foreground">
          {email !== '' ? email : 'Signed in with Cargo'}
        </p>
      </div>
      <Button asChild variant="outline" size="sm">
        <a href={chooseSignOutPath(isFixtures)}>
          <LogOutIcon />
          Sign out
        </a>
      </Button>
    </div>
  </Window>
);
