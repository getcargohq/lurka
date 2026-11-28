import { formatCount } from '@/lib/format';
import { readRoleGroupLabel } from '@/lib/roles';
import type { RoleCount } from '@/types';

type RoleBarsProps = {
  roles: RoleCount[];
};

/** Who engaged, by role: one bar per group, the largest first, in the text colour. */
export const RoleBars = ({ roles }: RoleBarsProps) => {
  const shown = roles.filter((entry) => entry.count > 0);
  const largest = shown.reduce((most, entry) => Math.max(most, entry.count), 1);
  return (
    <ul className="flex flex-col gap-2.5">
      {shown.map((entry) => (
        <li key={entry.role} className="grid grid-cols-12 items-center gap-3 text-sm">
          <span className="col-span-4 truncate text-muted-foreground sm:col-span-3">
            {readRoleGroupLabel(entry.role)}
          </span>
          <span className="col-span-6 h-2 overflow-hidden rounded-full bg-muted sm:col-span-8">
            <span
              className="block h-full rounded-full bg-foreground"
              style={{ width: `${Math.round((entry.count / largest) * 100)}%` }}
            />
          </span>
          <span className="col-span-2 text-right font-medium tabular-nums sm:col-span-1">
            {formatCount(entry.count)}
          </span>
        </li>
      ))}
    </ul>
  );
};
