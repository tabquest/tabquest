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
  /** The search box. */
  children: ReactNode;
}

/** Clock, search and buttons in one row, or one under the other when the layout is centred. */
export const PageHeader = ({ onSaveTabs, onShowNews, children }: PageHeaderProps) => {
  const { settings, meta } = useAppState();
  const { layout, hidden } = settings.look;
  const isCentred = layout === 'centre';
  const newsCount = newStops(meta).length;
  return (
    <header
      className={cn(
        'relative z-20 grid items-center gap-x-8 gap-y-3',
        isCentred
          ? 'justify-items-center'
          : 'grid-cols-[1fr_auto] lg:grid-cols-[minmax(max-content,1fr)_minmax(0,30rem)_minmax(max-content,1fr)]',
      )}
    >
      <div className={cn('on-sky flex min-h-11 items-center gap-6', isCentred && 'flex-col gap-1')}>
        {!hidden.includes('clock') && <Clock isCentred={isCentred} />}
        <Weather />
      </div>
      <div
        className={cn(
          'w-full',
          isCentred ? 'max-w-[34rem]' : 'order-last col-span-full lg:order-none lg:col-span-1',
        )}
      >
        {children}
      </div>
      <div
        className={cn('flex items-center justify-end gap-2', isCentred && 'sm:absolute sm:top-0 sm:right-0')}
      >
        {settings.showProfile && <ProfileMenu />}
        {newsCount > 0 && (
          <Button variant="ghost" className="on-sky" onClick={onShowNews}>
            What's new <NewLight />
          </Button>
        )}
        <Button data-tour="save" className="glass" onClick={onSaveTabs}>
          <Layers size={18} /> Save tabs
        </Button>
      </div>
    </header>
  );
};
