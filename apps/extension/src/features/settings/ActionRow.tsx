import type { ReactNode } from 'react';

export interface ActionRowProps {
  title: string;
  hint?: string;
  children: ReactNode;
}

/** Something to do, rather than something to set. */
export const ActionRow = ({ title, hint, children }: ActionRowProps) => (
  <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
    <div className="flex-[1_1_10rem]">
      <h3 className="font-medium">{title}</h3>
      {hint && <p className="mt-0.5 max-w-[44ch] text-[0.9375rem] text-muted-foreground">{hint}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);
