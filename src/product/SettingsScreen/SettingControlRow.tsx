import type { ReactNode } from 'react';

type SettingControlRowProps = {
  /** The control's id, so the title labels it. */
  id?: string;
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  /** The control, kept to the right at a fixed width. */
  children: ReactNode;
};

/** One setting: what it is on the left, its control on the right. */
export const SettingControlRow = ({
  id,
  icon,
  title,
  description,
  children
}: SettingControlRowProps) => (
  <div className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
    <div className="flex min-w-0 flex-1 items-start gap-3">
      {icon !== undefined ? (
        <span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-background text-muted-foreground">
          {icon}
        </span>
      ) : null}
      <label htmlFor={id} className="min-w-0">
        <span className="block text-sm font-medium">{title}</span>
        {description !== undefined ? (
          <span className="block text-xs text-muted-foreground">{description}</span>
        ) : null}
      </label>
    </div>
    <div className="flex shrink-0 sm:justify-end">{children}</div>
  </div>
);
