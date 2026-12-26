import { Button, IconButton } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input } from '@tabquest/ui/input';
import { cn } from '@tabquest/ui/lib/cn';
import { ChevronDown, ChevronUp, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { applyChange, removeWithUndo } from '@/actions/applyChange';
import {
  addFavouriteSite,
  editFavouriteSite,
  favouriteSites,
  moveFavouriteSite,
  STARTER_SITES,
} from '@/domain/favouriteSites';
import { hostOf, toWebUrl } from '@/platform/url';
import type { DockItem } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Dialog } from '@/ui/Dialog';
import { SiteIcon } from '@/ui/SiteIcon';
import { showToast } from '@/ui/toastStore';
import { useSingleSave } from '@/ui/useSingleSave';
import { useFavouriteDrag } from './useFavouriteDrag';

const SUGGESTED_SITES = [
  ...STARTER_SITES,
  { name: 'ChatGPT', url: 'https://chatgpt.com' },
  { name: 'Claude', url: 'https://claude.ai' },
];

const SiteForm = ({ site, onDone }: { site?: DockItem; onDone?: () => void }) => {
  /** As it was when the form opened. Only what changed since is saved, so an edit in another tab stays. */
  const [opened] = useState(site);
  const [name, setName] = useState(site?.name ?? '');
  const [address, setAddress] = useState(site?.url ?? '');
  const once = useSingleSave();
  const save = async () => {
    const url = toWebUrl(address);
    if (!url) return showToast('That is not a web address.');
    const label = name.trim() || hostOf(url);
    const change = opened
      ? editFavouriteSite(opened.id, {
          ...(label !== opened.name && { name: label }),
          ...(address !== opened.url && { url }),
        })
      : addFavouriteSite(label, url);
    if (!(await applyChange(change))) return;
    setName('');
    setAddress('');
    onDone?.();
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    void once(save);
  };
  return (
    <form
      className={cn(
        'grid grid-cols-1 items-end gap-3',
        !site && 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]',
      )}
      onSubmit={submit}
    >
      <Field label="Name">
        {(id) => <Input id={id} value={name} onChange={(event) => setName(event.target.value)} />}
      </Field>
      <Field label="Address">
        {(id) => (
          <Input
            id={id}
            placeholder="example.com"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            required
          />
        )}
      </Field>
      <div className={site ? 'col-span-full flex justify-end gap-2' : 'grid'}>
        {site && (
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="default">
          {site ? 'Save changes' : 'Add'}
        </Button>
      </div>
    </form>
  );
};

export const FavouriteSitesDialog = ({ onClose }: { onClose: () => void }) => {
  const state = useAppState();
  const sites = favouriteSites(state);
  const [editing, setEditing] = useState<string | null>(null);
  const drag = useFavouriteDrag();
  const suggestions = SUGGESTED_SITES.filter(
    ({ url }) => !sites.some((site) => hostOf(site.url) === hostOf(url)),
  );
  const editedSite = sites.find((site) => site.id === editing);
  return (
    <Dialog title="Favourite sites" onClose={onClose}>
      <ul className="divide-y divide-border">
        {sites.map((site, index) => (
          <li
            key={site.id}
            {...drag(site.id, index)}
            className="flex cursor-grab items-center gap-2 py-2 select-none active:cursor-grabbing data-drop:bg-muted data-drop:ring-2 data-drop:ring-ring"
          >
            <GripVertical size={16} className="shrink-0 text-muted-foreground" />
            <SiteIcon url={site.url} name={site.name} size={30} askGoogle={state.settings.siteIcons} />
            <div className="min-w-0 flex-1" title={site.url}>
              <p className="truncate font-semibold">{site.name}</p>
              <p className="truncate text-sm text-muted-foreground">{hostOf(site.url)}</p>
            </div>
            <div className="flex">
              <IconButton
                size="icon-sm"
                className="tip-end"
                label={`Move ${site.name} up`}
                disabled={index === 0}
                onClick={() => void applyChange(moveFavouriteSite(site.id, index - 1))}
              >
                <ChevronUp size={17} />
              </IconButton>
              <IconButton
                size="icon-sm"
                className="tip-end"
                label={`Move ${site.name} down`}
                disabled={index === sites.length - 1}
                onClick={() => void applyChange(moveFavouriteSite(site.id, index + 1))}
              >
                <ChevronDown size={17} />
              </IconButton>
              <IconButton
                size="icon-sm"
                className="tip-end"
                label={`Edit ${site.name}`}
                onClick={() => setEditing(site.id)}
              >
                <Pencil size={16} />
              </IconButton>
              <IconButton
                size="icon-sm"
                className="tip-end"
                label={`Remove ${site.name}`}
                onClick={() => void removeWithUndo('dock', site, site.name)}
              >
                <Trash2 size={16} />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <SiteForm />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <p className="mr-1 text-sm text-muted-foreground">Suggestions</p>
          {suggestions.map(({ name, url }) => (
            <Button size="sm" key={url} onClick={() => void applyChange(addFavouriteSite(name, url))}>
              {name}
            </Button>
          ))}
        </div>
      )}
      {editedSite && (
        <Dialog title="Edit favourite" onClose={() => setEditing(null)}>
          <SiteForm site={editedSite} onDone={() => setEditing(null)} />
        </Dialog>
      )}
    </Dialog>
  );
};
