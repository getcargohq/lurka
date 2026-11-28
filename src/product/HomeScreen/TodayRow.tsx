import Link from 'next/link';
import { formatRelativeDay } from '@/lib/format';
import { buildOrganizationPath } from '@/lib/routes';
import { EntityAvatar } from '@/product/EntityAvatar';
import { PriorityLabel } from '@/product/PriorityLabel';
import type { TodayItem } from '@/types';

type TodayRowProps = {
  item: TodayItem;
};

/** One company worth a hello: why now, and who to talk to. Opens the company. */
export const TodayRow = ({ item }: TodayRowProps) => (
  <Link
    href={buildOrganizationPath(item.organization.organizationID)}
    className="flex gap-4 rounded-2xl border bg-card p-5 transition-colors hover:border-foreground/30"
  >
    <EntityAvatar name={item.organization.name} kind="organization" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{item.organization.name}</span>
        <PriorityLabel priority={item.priority} />
        <span className="ml-auto text-xs text-muted-foreground">
          {formatRelativeDay(item.occurredAt)}
        </span>
      </div>
      <p className="text-sm text-muted-foreground">{item.reason}</p>
      <p className="text-xs text-muted-foreground">
        {item.contact !== null ? (
          <>
            Talk to{' '}
            <span className="font-medium text-foreground">
              {item.contact.title !== ''
                ? `${item.contact.name}, ${item.contact.title}`
                : item.contact.name}
            </span>
          </>
        ) : (
          'No one to talk to yet'
        )}
      </p>
    </div>
  </Link>
);
