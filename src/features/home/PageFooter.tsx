import { Settings as SettingsIcon } from 'lucide-react';
import { FavouriteSites } from './FavouriteSites';

export interface PageFooterProps {
  onOpenLibrary: () => void;
  onOpenSettings: () => void;
}

export const PageFooter = ({ onOpenLibrary, onOpenSettings }: PageFooterProps) => (
  <div className="mx-auto grid max-w-[1400px] grid-cols-[1fr_auto_1fr] items-end gap-4">
    <button
      type="button"
      onClick={onOpenLibrary}
      className="-ml-3 flex min-h-11 items-center gap-2 justify-self-start rounded-lg px-3 font-semibold hover:bg-white/10"
    >
      Library
    </button>
    <FavouriteSites />
    <div className="flex items-center gap-2 justify-self-end">
      <span className="hidden items-center gap-2 font-bold lg:flex">
        <img src="/images/icons/icon48.png" alt="" width={24} height={24} className="size-6 rounded" />{' '}
        TabQuest
      </span>
      <button
        type="button"
        title="Settings"
        aria-label="Settings"
        onClick={onOpenSettings}
        className="grid size-11 place-items-center rounded-lg hover:bg-white/10"
      >
        <SettingsIcon size={20} />
      </button>
    </div>
  </div>
);
