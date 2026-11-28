import { Avatar, AvatarFallback, AvatarImage } from '@cargo-ai/ui/primitives/avatar';
import { Button } from '@cargo-ai/ui/primitives/button';
import { ExternalLinkIcon } from 'lucide-react';
import type { WorkspaceMember } from '@/types';

type MembersCardProps = {
  /** Null when Cargo would not list them. */
  members: WorkspaceMember[] | null;
  /** Cargo's members page; null on demo data. */
  manageURL: string | null;
};

/** Members listed here; Cargo lists the rest. */
const shownCount = 8;

/**
 * Who is in the workspace, and their role, as Olna shows them. Inviting and
 * changing roles stay in Cargo, one click away.
 */
export const MembersCard = ({ members, manageURL }: MembersCardProps) => (
  <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">
          Members
          {members !== null ? (
            <span className="ml-1.5 font-normal text-muted-foreground">{members.length}</span>
          ) : null}
        </h2>
        <p className="text-sm text-muted-foreground">
          Everyone here can use Tiltly on this workspace.
        </p>
      </div>
      {manageURL !== null ? (
        <Button asChild variant="outline" size="sm">
          <a href={manageURL} target="_blank" rel="noreferrer">
            Invite or manage <ExternalLinkIcon className="size-3.5" />
          </a>
        </Button>
      ) : null}
    </div>
    {members === null ? (
      <p className="text-sm text-muted-foreground">Cargo did not list the members just now.</p>
    ) : (
      <ul className="flex flex-col divide-y">
        {members.slice(0, shownCount).map((member) => (
          <li key={member.uuid} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <Avatar className="size-7">
              {member.picture !== null ? <AvatarImage src={member.picture} alt="" /> : null}
              <AvatarFallback className="text-xs">
                {member.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{member.name}</span>
              <span className="truncate text-xs text-muted-foreground">{member.email}</span>
            </span>
            {member.role !== null ? (
              <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                {member.role}
              </span>
            ) : null}
          </li>
        ))}
        {members.length > shownCount ? (
          <li className="pt-2.5 text-xs text-muted-foreground">
            And {members.length - shownCount} more in Cargo.
          </li>
        ) : null}
      </ul>
    )}
  </section>
);
