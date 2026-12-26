import { NewLight } from '@tabquest/ui/badge';
import { Button } from '@tabquest/ui/button';
import { cn } from '@tabquest/ui/lib/cn';
import { Layers } from 'lucide-react';
import type { ReactNode } from 'react';
import { newStops } from '@/domain/tour';
import { useAppState } from '@/storage/useAppState';
import { Clock } from './Clock';
import { ProfileMenu } from './ProfileMenu';
import { Weather } from './Weather';

export interface PageHeaderProps {
  onSaveTabs: () => void;
  onShowNews: () => void;
  onSetCity: () => void;
  /** The search box. */
  children: ReactNode;
}

/** Clock, search and buttons in one row, or one under the other when the layout is centred. */
export const PageHeader = ({ onSaveTabs, onShowNews, onSetCity, children }: PageHeaderProps) => {
  const { settings, meta } = useAppState();
  const { layout, hidden } = settings.look;
  const isCentred = layout === 'centre';
  const newsCount = newStops(meta).length;
  return (
    <header
      className={cn(
        'relative z-20 grid items-center gap-x-3 gap-y-4 sm:gap-x-6',
        isCentred
          ? 'grid-cols-[minmax(0,1fr)] justify-items-center'
          : 'grid-cols-[1fr_auto] lg:grid-cols-[minmax(max-content,1fr)_minmax(0,30rem)_minmax(max-content,1fr)]',
      )}
    >
      <div
        className={cn(
          'on-sky flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2',
          isCentred && 'justify-center max-sm:flex-col sm:gap-x-6',
        )}
      >
        {!hidden.includes('clock') && <Clock isCentred={isCentred} />}
        {!hidden.includes('weather') && <Weather onSetCity={onSetCity} />}
      </div>
      <div
        className={cn(
          'min-w-0 w-full',
          isCentred ? 'max-w-[34rem]' : 'order-last col-span-full lg:order-none lg:col-span-1',
        )}
      >
        {children}
      </div>
      <div
        className={cn(
          'flex flex-wrap items-center justify-end gap-2 max-sm:max-w-36',
          isCentred && 'sm:absolute sm:top-0 sm:right-0',
        )}
      >
        {settings.showProfile && <ProfileMenu />}
        {newsCount > 0 && (
          <Button variant="ghost" className="on-sky" onClick={onShowNews}>
            What's new <NewLight />
          </Button>
        )}
        <Button data-tour="save" className="glass px-3 sm:px-4" onClick={onSaveTabs}>
          <Layers size={18} /> Save tabs
        </Button>
      </div>
    </header>
  );
};
