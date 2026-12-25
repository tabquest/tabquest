import { Button, IconButton } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input } from '@tabquest/ui/input';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { applyChange, removeWithUndo } from '@/actions/applyChange';
import { addFavouriteSite, favouriteSites, moveFavouriteSite } from '@/domain/favouriteSites';
import { hostOf, toWebUrl } from '@/platform/url';
import { useAppState } from '@/storage/useAppState';
import { Dialog } from '@/ui/Dialog';
import { SiteIcon } from '@/ui/SiteIcon';
import { showToast } from '@/ui/toastStore';
import { useSingleSave } from '@/ui/useSingleSave';

const SUGGESTED_SITES = [
  { name: 'Gmail', url: 'https://mail.google.com' },
  { name: 'Calendar', url: 'https://calendar.google.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'YouTube', url: 'https://youtube.com' },
  { name: 'ChatGPT', url: 'https://chatgpt.com' },
  { name: 'Claude', url: 'https://claude.ai' },
];

const move = (id: string, index: number) => void applyChange(moveFavouriteSite(id, index));

const AddSiteForm = () => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const once = useSingleSave();
  const add = async () => {
    const url = toWebUrl(address);
    if (!url) return showToast('That is not a web address.');
    if (!(await applyChange(addFavouriteSite(name.trim() || hostOf(url), url)))) return;
    setName('');
    setAddress('');
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    void once(add);
  };
  return (
    <form className="mt-4 grid items-end gap-2 sm:grid-cols-[1fr_1.4fr_auto]" onSubmit={submit}>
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
      <Button type="submit" variant="default">
        Add
      </Button>
    </form>
  );
};

export const FavouriteSitesDialog = ({ onClose }: { onClose: () => void }) => {
  const state = useAppState();
  const sites = favouriteSites(state);
  const suggestions = SUGGESTED_SITES.filter(
    ({ url }) => !sites.some((site) => site.url.includes(new URL(url).hostname)),
  );
  return (
    <Dialog title="Favourite sites" onClose={onClose}>
      <ul>
        {sites.map((site, index) => (
          <li key={site.id} className="flex items-center gap-2 py-1">
            <SiteIcon url={site.url} name={site.name} size={28} askGoogle={state.settings.siteIcons} />
            <span className="min-w-0 flex-1 truncate font-semibold" title={site.url}>
              {site.name}
            </span>
            <IconButton
              label={`Move ${site.name} left`}
              disabled={index === 0}
              className="disabled:opacity-30"
              onClick={() => move(site.id, index - 1)}
            >
              <ChevronLeft size={18} />
            </IconButton>
            <IconButton
              label={`Move ${site.name} right`}
              disabled={index === sites.length - 1}
              className="disabled:opacity-30"
              onClick={() => move(site.id, index + 1)}
            >
              <ChevronRight size={18} />
            </IconButton>
            <IconButton
              label={`Remove ${site.name}`}
              onClick={() => void removeWithUndo('dock', site, site.name)}
            >
              <Trash2 size={16} />
            </IconButton>
          </li>
        ))}
      </ul>
      <AddSiteForm />
      {suggestions.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-sm text-muted-foreground">Suggestions</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(({ name, url }) => (
              <Button key={url} onClick={() => void applyChange(addFavouriteSite(name, url))}>
                {name}
              </Button>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  );
};
