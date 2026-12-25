import type { ReactNode } from 'react';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { Clock } from './Clock';
import { ProfileMenu } from './ProfileMenu';
import { TimeProgress } from './TimeProgress';
import { Weather } from './Weather';

export interface PageHeaderProps {
  onSaveTabs: () => void;
  /** Sits between the clock and the buttons. */
  children: ReactNode;
}

export const PageHeader = ({ onSaveTabs, children }: PageHeaderProps) => {
  const { settings } = useAppState();
  return (
    <header className="grid grid-cols-[1fr_auto] items-start gap-x-6 gap-y-4 lg:grid-cols-[1fr_minmax(0,40rem)_1fr]">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <Clock />
        <Weather />
        {settings.showProgress && <TimeProgress />}
      </div>
      <div className="order-last col-span-full lg:order-none lg:col-span-1 lg:pt-1">{children}</div>
      <div className="flex items-center justify-end gap-1 lg:pt-2">
        <Button onClick={onSaveTabs}>Save tabs</Button>
        {settings.showProfile && <ProfileMenu />}
      </div>
    </header>
  );
};
