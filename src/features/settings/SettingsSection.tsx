import type { ReactNode } from 'react';

export const SettingsSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line py-5 first:border-0 first:pt-0">
    <h3 className="mb-3 text-lg font-extrabold">{title}</h3>
    {children}
  </section>
);
