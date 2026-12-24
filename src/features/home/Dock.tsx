import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { isWebUrl, toWebUrl } from '../../platform/browser';
import { useDb } from '../../storage';
import { stamp } from '../../storage/db';
import type { DockItem } from '../../storage/schema';
import { Button, Dialog, IconButton, Input, SiteIcon } from '../../ui/kit';
import { act, removeWithUndo, say } from '../../ui/toast';

const SUGGESTED = [
  ['Gmail', 'https://mail.google.com'],
  ['Calendar', 'https://calendar.google.com'],
  ['GitHub', 'https://github.com'],
  ['YouTube', 'https://youtube.com'],
  ['ChatGPT', 'https://chatgpt.com'],
  ['Claude', 'https://claude.ai'],
] as const;

const inOrder = (items: Record<string, DockItem>) => Object.values(items).sort((a, b) => a.rank - b.rank);
const add = (name: string, url: string) =>
  act((s) => ({ put: { dock: [{ ...stamp(), name, url, rank: (inOrder(s.dock).at(-1)?.rank ?? -1) + 1 }] } }));

const moveTo = (id: string, index: number) =>
  act((s) => {
    const item = s.dock[id];
    if (!item) return null;
    const rest = inOrder(s.dock).filter((d) => d.id !== id);
    rest.splice(index, 0, item);
    return { put: { dock: rest.map((d, rank) => ({ ...d, rank })) } };
  });

export const Dock = () => {
  const items = inOrder(useDb().dock);
  const [editing, setEditing] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  return (
    <nav aria-label="Favourite sites" className="flex flex-wrap items-center justify-center gap-2">
      {items.map((d, i) => (
        <a
          key={d.id}
          href={isWebUrl(d.url) ? d.url : undefined}
          draggable
          onDragStart={() => setDragged(d.id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (dragged && dragged !== d.id) void moveTo(dragged, i);
          }}
          className="flex min-h-11 items-center gap-2.5 rounded-xl bg-card py-1.5 pr-4 pl-2 font-semibold transition hover:bg-well"
        >
          <SiteIcon url={d.url} name={d.name} size={28} />
          <span className="max-w-36 truncate">{d.name}</span>
        </a>
      ))}
      <Button look="quiet" onClick={() => setEditing(true)} aria-label="Edit favourites">
        <Pencil size={16} /> {items.length === 0 && 'Add favourite sites'}
      </Button>
      {editing && <DockEditor onClose={() => setEditing(false)} />}
    </nav>
  );
};

const DockEditor = ({ onClose }: { onClose: () => void }) => {
  const items = inOrder(useDb().dock);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const suggestions = SUGGESTED.filter(([, u]) => !items.some((d) => d.url.includes(new URL(u).hostname)));
  return (
    <Dialog title="Favourite sites" onClose={onClose}>
      <ul>
        {items.map((d, i) => (
          <li key={d.id} className="flex items-center gap-2 py-1">
            <SiteIcon url={d.url} name={d.name} size={28} />
            <span className="min-w-0 flex-1 truncate font-semibold" title={d.url}>
              {d.name}
            </span>
            <IconButton label={`Move ${d.name} left`} disabled={i === 0} className="disabled:opacity-30" onClick={() => void moveTo(d.id, i - 1)}>
              <ChevronLeft size={18} />
            </IconButton>
            <IconButton label={`Move ${d.name} right`} disabled={i === items.length - 1} className="disabled:opacity-30" onClick={() => void moveTo(d.id, i + 1)}>
              <ChevronRight size={18} />
            </IconButton>
            <IconButton label={`Remove ${d.name}`} onClick={() => void removeWithUndo('dock', d, d.name)}>
              <Trash2 size={16} />
            </IconButton>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const good = toWebUrl(url);
          if (!good) return say('That is not a web address.');
          void add(name.trim() || new URL(good).hostname.replace(/^www\./, ''), good).then((ok) => ok && (setName(''), setUrl('')));
        }}
      >
        <Input aria-label="Name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input aria-label="Address" placeholder="example.com" value={url} onChange={(e) => setUrl(e.target.value)} required />
        <Button type="submit" look="main">
          Add
        </Button>
      </form>
      {suggestions.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-sm text-soft">Suggestions</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(([n, u]) => (
              <Button key={u} onClick={() => void add(n, u)}>
                {n}
              </Button>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  );
};
