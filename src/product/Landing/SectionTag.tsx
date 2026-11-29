import type { LucideIcon } from 'lucide-react';

/**
 * The label above a landing section, as Olna draws it: a small pill with the section's icon, so
 * every section names itself the same way.
 */
export const SectionTag = ({ icon: Icon, children }: { icon: LucideIcon; children: string }) => (
  <span className="inline-flex h-7 w-fit items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium text-muted-foreground shadow-sm">
    <Icon className="size-3.5 text-foreground" aria-hidden="true" />
    {children}
  </span>
);
