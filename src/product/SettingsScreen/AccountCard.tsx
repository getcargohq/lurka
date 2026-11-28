import { Button } from '@cargo-ai/ui/primitives/button';
import { LogOutIcon } from 'lucide-react';
import { chooseSignOutPath } from '@/lib/routes';
import { PersonAvatar } from '@/product/PersonAvatar';

/** The Cargo account the user signed in with, which their name and email come from. */
export const AccountCard = ({
  name,
  email,
  isDemo
}: {
  name: string;
  email: string;
  isDemo: boolean;
}) => (
  <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
    <div className="flex flex-col gap-1">
      <h2 className="font-medium">Cargo account</h2>
      <p className="text-sm text-muted-foreground">
        Realreach signs you in with Cargo. Your name and email come from your Cargo account.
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
        <a href={chooseSignOutPath(isDemo)}>
          <LogOutIcon />
          Sign out
        </a>
      </Button>
    </div>
  </section>
);
