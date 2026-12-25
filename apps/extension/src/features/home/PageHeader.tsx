import { Button } from '@tabquest/ui/button';
import { Layers } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAppState } from '@/storage/useAppState';
import { Clock } from './Clock';
import { ProfileMenu } from './ProfileMenu';
import { Weather } from './Weather';

export interface PageHeaderProps {
  onSaveTabs: () => void;
  /** Sits between the clock and the buttons. */
  children: ReactNode;
}

export const PageHeader = ({ onSaveTabs, children }: PageHeaderProps) => {
  const { settings } = useAppState();
  return (
    <header className="grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-4 lg:grid-cols-[minmax(max-content,1fr)_minmax(0,32rem)_minmax(max-content,1fr)]">
      <div className="flex items-center gap-6">
        <Clock />
        <Weather />
      </div>
      <div className="order-last col-span-full lg:order-none lg:col-span-1">{children}</div>
      <div className="flex items-center justify-end gap-1">
        {settings.showProfile && <ProfileMenu />}
        <Button data-tour="save" onClick={onSaveTabs}>
          <Layers size={18} /> Save tabs
        </Button>
      </div>
    </header>
  );
};
