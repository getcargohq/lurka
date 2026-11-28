import { RoleBars } from '@/product/RoleBars';
import type { RoleCount } from '@/types';

const roles: RoleCount[] = [
  { role: 'creator', count: 43 },
  { role: 'founder', count: 25 },
  { role: 'gtm', count: 20 },
  { role: 'engineer', count: 19 }
];

/** A result page's top, drawn small: the headline and who engaged. */
export const ResultDemo = () => (
  <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
    <p className="text-lg leading-snug font-semibold tracking-tight">
      276,632 views. 121 people engaged. <span className="font-bold">20 could buy.</span>
    </p>
    <RoleBars roles={roles} />
  </div>
);
