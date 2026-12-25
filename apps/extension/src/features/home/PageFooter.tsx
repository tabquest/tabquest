import { Button } from '@tabquest/ui/button';
import { Library, Settings } from 'lucide-react';
import { FavouriteSites } from './FavouriteSites';
import { NewMark } from './NewMark';

export interface PageFooterProps {
  onOpenLibrary: () => void;
  onOpenSettings: () => void;
  onEditFavourites: () => void;
}

export const PageFooter = ({ onOpenLibrary, onOpenSettings, onEditFavourites }: PageFooterProps) => (
  <footer className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
    <Button variant="ghost" data-tour="library" className="-ml-5 justify-self-start" onClick={onOpenLibrary}>
      <Library size={19} /> Library <NewMark feature="library" />
    </Button>
    <FavouriteSites onEdit={onEditFavourites} />
    <Button variant="ghost" className="-mr-5 justify-self-end" onClick={onOpenSettings}>
      <Settings size={19} /> Settings
    </Button>
  </footer>
);
