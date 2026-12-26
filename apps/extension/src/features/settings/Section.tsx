import type { ReactNode } from 'react';

/** One heading and its choices in the Customise panel. */
export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h3 className="mb-2.5 font-semibold">{title}</h3>
    {children}
  </section>
);
