import { cn } from '@tabquest/ui/lib/cn';
import { Pencil, Plus } from 'lucide-react';
import { favouriteSites } from '@/domain/favouriteSites';
import { isWebUrl } from '@/platform/url';
import { useAppState } from '@/storage/useAppState';
import { SiteIcon } from '@/ui/SiteIcon';
import { useFavouriteDrag } from './useFavouriteDrag';

const ICON =
  'tip block rounded-md transition-transform duration-300 ease-spring hover:-translate-y-1.5 active:scale-95';

/** The row of icons at the bottom of the page. Drag one to move it. */
export const FavouriteSites = ({ onEdit }: { onEdit: () => void }) => {
  const state = useAppState();
  const sites = favouriteSites(state);
  const drag = useFavouriteDrag();
  return (
    <nav
      aria-label="Favourite sites"
      data-tour="favourites"
      className="flex flex-wrap items-center justify-center gap-2.5 border-x border-border px-2 sm:px-4"
    >
      {sites.map((site, index) => (
        <a
          key={site.id}
          href={isWebUrl(site.url) ? site.url : undefined}
          aria-label={site.name}
          {...drag(site.id, index)}
          className={cn(ICON, 'data-drop:ring-2 data-drop:ring-ring')}
        >
          <SiteIcon
            url={site.url}
            name={site.name}
            size={34}
            className="rounded-sm"
            askGoogle={state.settings.siteIcons}
          />
        </a>
      ))}
      <button
        type="button"
        onClick={onEdit}
        aria-label="Edit favourites"
        className={cn(ICON, 'flex h-8.5 items-center justify-center gap-2 px-2 hover:bg-muted')}
      >
        {sites.length ? (
          <Pencil size={16} />
        ) : (
          <>
            <Plus size={18} />
            <span className="hidden text-[0.9375rem] font-medium sm:inline">Add favourites</span>
          </>
        )}
      </button>
    </nav>
  );
};
