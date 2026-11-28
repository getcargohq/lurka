import type { ReactNode } from 'react';

type CardProps = {
  title: string;
  description: string;
  action?: ReactNode;
  children?: ReactNode;
};

/** One settings card: a title, what it is for, an action on the right, then any detail. */
export const SettingsCard = ({ title, description, action, children }: CardProps) => (
  <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
    {children}
  </section>
);
