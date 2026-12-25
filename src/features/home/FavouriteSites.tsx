import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { favouriteSites, moveFavouriteSite } from '@/domain/favouriteSites';
import { isWebUrl } from '@/platform/url';
import { useAppState } from '@/storage/useAppState';
import { SiteIcon } from '@/ui/SiteIcon';
import { FavouriteSitesDialog } from './FavouriteSitesDialog';

const TILE = 'group flex w-19 flex-col items-center gap-1.5 rounded-lg py-1';

/** The row of icons at the bottom of the page. Drag one to move it. */
export const FavouriteSites = () => {
  const state = useAppState();
  const sites = favouriteSites(state);
  const [isEditing, setIsEditing] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  return (
    <nav aria-label="Favourite sites" className="flex flex-wrap items-start justify-center gap-x-2 gap-y-1">
      {sites.map((site, index) => (
        <a
          key={site.id}
          href={isWebUrl(site.url) ? site.url : undefined}
          draggable
          onDragStart={() => setDraggedId(site.id)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            if (draggedId && draggedId !== site.id) void applyChange(moveFavouriteSite(draggedId, index));
          }}
          className={TILE}
        >
          <span className="transition group-hover:-translate-y-1">
            <SiteIcon url={site.url} name={site.name} size={46} askGoogle={state.settings.siteIcons} />
          </span>
          <span className="w-full truncate text-center text-sm">{site.name}</span>
        </a>
      ))}
      <button type="button" onClick={() => setIsEditing(true)} aria-label="Edit favourites" className={TILE}>
        <span className="grid size-11.5 place-items-center rounded-[22%] border-2 border-dashed border-(--hill-soft) transition group-hover:border-trail">
          {sites.length ? <Pencil size={17} /> : <Plus size={20} />}
        </span>
        <span className="text-sm">{sites.length ? 'Edit' : 'Add sites'}</span>
      </button>
      {isEditing && <FavouriteSitesDialog onClose={() => setIsEditing(false)} />}
    </nav>
  );
};
