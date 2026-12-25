import { Grid2x2, List as ListIcon, Pencil, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { hostOf, isWebUrl, toWebUrl } from '../../platform/browser';
import { useDb } from '../../storage';
import { stamp } from '../../storage/db';
import type { Link } from '../../storage/schema';
import { Button, Dialog, Empty, Field, IconButton, Inline, Input, Select, SiteIcon } from '../../ui/kit';
import { act, removeWithUndo, say } from '../../ui/toast';
import { Groups } from './Groups';
import { deleteCollection, restoreCollection } from './tasks';

const splitTags = (t: string) => t.split(',').map((x) => x.trim()).filter(Boolean);

export const Bookmarks = () => {
  const s = useDb();
  const [group, setGroup] = useState('all');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<Link | 'new' | null>(null);
  const links = Object.values(s.link).sort((a, b) => b.createdAt - a.createdAt);
  const needle = filter.trim().toLowerCase();
  // Typing searches everything, whatever folder is open.
  const shown = links.filter((l) =>
    needle
      ? [l.title, l.url, ...l.tags].join('\n').toLowerCase().includes(needle)
      : group === 'all' || (group === 'pinned' ? l.pinned : group === 'none' ? !l.collectionId : l.collectionId === group),
  );
  const grid = s.settings.linkView === 'grid';
  return (
    <div className="grid gap-6 md:grid-cols-[210px_minmax(0,1fr)]">
      <Groups
        kind="collection"
        noun="collection"
        special={[
          { id: 'all', name: 'All', count: links.length },
          { id: 'pinned', name: 'Starred', count: links.filter((l) => l.pinned).length },
          { id: 'none', name: 'Unsorted', count: links.filter((l) => !l.collectionId).length },
        ]}
        groups={Object.values(s.collection)}
        countOf={(id) => links.filter((l) => l.collectionId === id).length}
        selected={group}
        onSelect={setGroup}
        onDelete={deleteCollection}
        onRestore={restoreCollection}
      />
      <div>
        <div className="mb-4 flex gap-2">
          <Inline label="Filter" placeholder="Title, site or tag" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <IconButton label={grid ? 'Show as list' : 'Show as grid'} onClick={() => void act((x) => ({ settings: { ...x.settings, linkView: grid ? 'list' : 'grid' } }))}>
            {grid ? <ListIcon size={18} /> : <Grid2x2 size={18} />}
          </IconButton>
          <Button look="main" className="shrink-0" onClick={() => setEditing('new')}>
            Add bookmark
          </Button>
        </div>
        {!shown.length && <Empty>{links.length ? 'Nothing here yet.' : 'No bookmarks yet. Add one, or import yours from Settings.'}</Empty>}
        <ul className={grid ? 'grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3' : 'grid gap-1'}>
          {shown.map((l) => (
            <li key={l.id} className={`group relative flex gap-3 rounded-xl hover:bg-well ${grid ? 'flex-col border border-line p-4' : 'items-center px-3 py-2'}`}>
              <SiteIcon url={l.url} name={l.title} />
              <div className="min-w-0 flex-1">
                <a href={isWebUrl(l.url) ? l.url : undefined} title={l.url} className="block truncate font-semibold after:absolute after:inset-0">
                  {l.title}
                </a>
                <p className="truncate text-sm text-soft">{[hostOf(l.url), ...l.tags.map((t) => `#${t}`)].join('  ')}</p>
              </div>
              <div className={`relative z-10 flex ${grid ? '-mb-2 -ml-2' : ''}`}>
                <IconButton label={l.pinned ? 'Remove star' : 'Star'} aria-pressed={l.pinned} onClick={() => void act((x) => (x.link[l.id] ? { put: { link: [{ ...x.link[l.id]!, pinned: !l.pinned }] } } : null))}>
                  <Star size={17} fill={l.pinned ? 'currentColor' : 'none'} />
                </IconButton>
                <IconButton label="Edit" onClick={() => setEditing(l)}>
                  <Pencil size={16} />
                </IconButton>
                <IconButton label="Delete" onClick={() => void removeWithUndo('link', l, l.title)}>
                  <Trash2 size={16} />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {editing && <LinkEditor link={editing === 'new' ? null : editing} group={s.collection[group] ? group : null} onClose={() => setEditing(null)} />}
    </div>
  );
};

const LinkEditor = ({ link, group, onClose }: { link: Link | null; group: string | null; onClose: () => void }) => {
  const s = useDb();
  const [url, setUrl] = useState(link?.url ?? '');
  const [title, setTitle] = useState(link?.title ?? '');
  const [tags, setTags] = useState(link?.tags.join(', ') ?? '');
  const [collectionId, setCollection] = useState(link ? link.collectionId : group);
  const save = () => {
    const good = toWebUrl(url);
    if (!good) return say('That is not a web address.');
    void act((x) => {
      // The collection may have been deleted in another tab.
      const edit = { url: good, title: title.trim() || hostOf(good), tags: splitTags(tags), collectionId: collectionId && x.collection[collectionId] ? collectionId : null };
      return { put: { link: [link ? { ...link, ...x.link[link.id], ...edit } : { ...stamp(), pinned: false, ...edit }] } };
    }).then((ok) => ok && onClose());
  };
  return (
    <Dialog title={link ? 'Edit bookmark' : 'Add bookmark'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => (e.preventDefault(), save())}>
        <Field label="Address">{(id) => <Input id={id} autoFocus required value={url} placeholder="example.com" onChange={(e) => setUrl(e.target.value)} />}</Field>
        <Field label="Title" hint="Optional">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="Collection">
          {(id) => (
            <Select id={id} value={collectionId ?? ''} onChange={(e) => setCollection(e.target.value || null)}>
              <option value="">Unsorted</option>
              {Object.values(s.collection).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Tags" hint="Optional, separated by commas">{(id) => <Input id={id} value={tags} onChange={(e) => setTags(e.target.value)} />}</Field>
        <Button type="submit" look="main">
          Save
        </Button>
      </form>
    </Dialog>
  );
};
