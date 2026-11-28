import type { ReactNode } from 'react';

type SectionCardProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
};

/** One card on a page: a title, what it is for, an action on the right, then its content. */
export const SectionCard = ({ title, description, action, children }: SectionCardProps) => (
  <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{title}</h2>
        {description !== undefined && description !== null ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action !== undefined && action !== null ? action : null}
    </div>
    {children}
  </section>
);
