import type { LucideIcon } from 'lucide-react';

type SectionTagProps = {
  icon: LucideIcon;
  children: string;
};

/** The label above a landing section: a small pill with the section's icon, as Olna's. */
export const SectionTag = ({ icon: Icon, children }: SectionTagProps) => (
  <span className="inline-flex h-7 w-fit items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium text-muted-foreground shadow-sm">
    <Icon className="size-3.5 text-brand-text" aria-hidden="true" />
    {children}
  </span>
);
