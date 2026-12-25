import type { CSSProperties } from 'react';
import { SiteIcon } from '@/ui/SiteIcon';

const SITES = [
  { name: 'Docs', url: 'https://docs.google.com' },
  { name: 'YouTube', url: 'https://youtube.com' },
  { name: 'GitHub', url: 'https://github.com' },
];

/** Loose tabs gather into the button that opens them again. */
export const TabsToCard = () => (
  <div aria-hidden className="relative rounded-lg bg-muted px-6 py-5">
    <p className="text-[0.9375rem] text-muted-foreground">Buy a laptop for work</p>
    <p className="mt-1 text-xl font-semibold tracking-tight">Compare the last two</p>
    <span className="mt-4 inline-flex h-12 items-center rounded-control bg-primary pr-6 pl-2 font-medium text-primary-foreground">
      {SITES.map(({ name, url }, index) => (
        <span
          key={url}
          className="-mr-2 animate-in duration-1000 ease-out fill-mode-both fade-in-0 spin-in-12"
          style={
            {
              animationDelay: `${250 + index * 160}ms`,
              '--tw-enter-translate-x': `${60 + index * 110}px`,
              '--tw-enter-translate-y': `${-90 + index * 24}px`,
            } as CSSProperties
          }
        >
          <SiteIcon url={url} name={name} size={30} />
        </span>
      ))}
      <span className="ml-5">Resume 3 tabs</span>
    </span>
  </div>
);
