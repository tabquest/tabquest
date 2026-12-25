import { Button } from '@tabquest/ui/button';
import { Library, Palette, Settings } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAppState } from '@/storage/useAppState';
import { FavouriteSites } from './FavouriteSites';
import { NewMark } from './NewMark';

interface DockButtonProps {
  name: string;
  icon: ReactNode;
  onClick: () => void;
  children?: ReactNode;
}

/** Only its icon on a narrow window. */
const DockButton = ({ name, icon, onClick, children }: DockButtonProps) => (
  <Button variant="ghost" aria-label={name} title={name} className="h-10 px-2.5 lg:px-3.5" onClick={onClick}>
    {icon} <span className="max-lg:hidden">{name}</span>
    {children}
  </Button>
);

export interface PageFooterProps {
  onOpenLibrary: () => void;
  onCustomise: () => void;
  onOpenSettings: () => void;
  onEditFavourites: () => void;
}

/** One dock for the sites and everything that opens over the page. */
export const PageFooter = (props: PageFooterProps) => {
  const { hidden } = useAppState().settings.look;
  return (
    <footer className="glass mx-auto flex max-w-full items-center gap-1 rounded-lg p-1.5 sm:gap-2">
      <DockButton name="Library" icon={<Library size={18} />} onClick={props.onOpenLibrary}>
        <NewMark feature="library" />
      </DockButton>
      {!hidden.includes('favourites') && <FavouriteSites onEdit={props.onEditFavourites} />}
      <div className="flex">
        <DockButton name="Customise" icon={<Palette size={18} />} onClick={props.onCustomise}>
          <NewMark feature="theme" />
        </DockButton>
        <DockButton name="Settings" icon={<Settings size={18} />} onClick={props.onOpenSettings} />
      </div>
    </footer>
  );
};
