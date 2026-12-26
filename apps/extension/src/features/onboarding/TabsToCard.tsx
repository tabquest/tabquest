import { Mountain } from 'lucide-react';
import { QuestClimb } from '@/features/home/QuestClimb';
import { SiteIcon } from '@/ui/SiteIcon';

const SITES = [
  { name: 'Docs', url: 'https://docs.google.com' },
  { name: 'Maps', url: 'https://maps.google.com' },
  { name: 'Calendar', url: 'https://calendar.google.com' },
];

/** A read-only example. Only the actual quest has a Resume button. */
export const TabsToCard = () => (
  <div aria-hidden className="flex flex-col rounded-lg bg-muted">
    <div className="px-5 pt-5">
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Mountain size={17} /> Plan a trip to Kyoto
      </p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">Compare train tickets</p>
      <div className="mt-3 flex items-center gap-1">
        {SITES.map(({ name, url }) => (
          <SiteIcon key={url} url={url} name={name} size={24} className="rounded-sm" />
        ))}
        <span className="ml-1.5 text-sm text-muted-foreground">3 saved tabs</span>
      </div>
    </div>
    <div className="h-26 overflow-hidden rounded-b-[inherit]">
      <QuestClimb />
    </div>
  </div>
);
