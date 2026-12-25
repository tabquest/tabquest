import { Copy, Star, Trash2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useDb } from '../../storage';
import { stamp } from '../../storage/db';
import type { Note, NoteKind } from '../../storage/schema';
import { Button, Dialog, Empty, Field, IconButton, Inline, Input, Select, TextArea } from '../../ui/kit';
import { act, removeWithUndo, say } from '../../ui/toast';

// Only loaded when someone opens a markdown note.
const Markdown = lazy(() => import('react-markdown'));

export const Notes = ({ openId }: { openId: string }) => {
  const s = useDb();
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState<string | 'new' | null>(s.note[openId] ? openId : null);
  const needle = filter.trim().toLowerCase();
  const notes = Object.values(s.note)
    .filter((n) => !needle || [n.title, n.body, ...n.tags].join('\n').toLowerCase().includes(needle))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
  return (
    <>
      <div className="mb-4 flex gap-2">
        <Inline label="Filter" placeholder="Title, text or tag" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <Button look="main" className="shrink-0" onClick={() => setOpen('new')}>
          New note
        </Button>
      </div>
      {!notes.length && <Empty>{needle ? 'No note matches.' : 'No notes yet. Notes can be plain text, markdown or code.'}</Empty>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
        {notes.map((n) => (
          <li key={n.id} className="relative flex h-44 flex-col rounded-xl border border-line p-4 hover:bg-well">
            <button type="button" onClick={() => setOpen(n.id)} className="truncate text-left font-bold after:absolute after:inset-0">
              {n.title || 'Untitled note'}
            </button>
            {/* The wrapper takes the spare height; a clamped line must not stretch or hidden lines show. */}
            <div className="mt-1 min-h-0 flex-1">
              <p className={`line-clamp-3 whitespace-pre-wrap text-soft ${n.kind === 'snippet' ? 'font-mono text-sm' : 'text-[15px]'}`}>{n.body}</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm text-soft">{n.tags.map((t) => `#${t}`).join(' ')}</span>
              <span className="relative z-10 -mr-2 -mb-2 flex">
                <IconButton label={n.pinned ? 'Remove star' : 'Star'} aria-pressed={n.pinned} onClick={() => void act((x) => (x.note[n.id] ? { put: { note: [{ ...x.note[n.id]!, pinned: !n.pinned }] } } : null))}>
                  <Star size={17} fill={n.pinned ? 'currentColor' : 'none'} />
                </IconButton>
                <IconButton label="Copy text" onClick={() => void navigator.clipboard.writeText(n.body).then(() => say('Copied'))}>
                  <Copy size={16} />
                </IconButton>
                <IconButton label="Delete note" onClick={() => void removeWithUndo('note', n, n.title || 'note')}>
                  <Trash2 size={16} />
                </IconButton>
              </span>
            </div>
          </li>
        ))}
      </ul>
      {open && <NoteEditor key={open} note={s.note[open] ?? null} onClose={() => setOpen(null)} />}
    </>
  );
};

const NoteEditor = ({ note, onClose }: { note: Note | null; onClose: () => void }) => {
  const [reading, setReading] = useState(note?.kind === 'markdown');
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [tags, setTags] = useState(note?.tags.join(', ') ?? '');
  const [kind, setKind] = useState<NoteKind>(note?.kind ?? 'note');
  const save = () => {
    if (!title.trim() && !body.trim()) return onClose();
    const edit = { title: title.trim(), body, kind, tags: tags.split(',').map((t) => t.trim()).filter(Boolean) };
    void act((x) => ({ put: { note: [note ? { ...note, ...x.note[note.id], ...edit } : { ...stamp(), pinned: false, ...edit }] } })).then((ok) => ok && onClose());
  };
  if (reading)
    return (
      <Dialog title={title || 'Untitled note'} onClose={onClose}>
        <div className="prose mb-5 max-w-none text-ink [--tw-prose-body:var(--ink)] [--tw-prose-bold:var(--ink)] [--tw-prose-bullets:var(--soft)] [--tw-prose-code:var(--ink)] [--tw-prose-headings:var(--ink)] [--tw-prose-links:var(--ink)] [--tw-prose-quotes:var(--ink)]">
          <Suspense fallback={<pre className="whitespace-pre-wrap">{body}</pre>}>
            <Markdown>{body}</Markdown>
          </Suspense>
        </div>
        <Button onClick={() => setReading(false)}>Edit</Button>
      </Dialog>
    );
  return (
    <Dialog title={note ? 'Edit note' : 'New note'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => (e.preventDefault(), save())}>
        <Field label="Title">{(id) => <Input id={id} autoFocus={!note} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="Text">
          {(id) => <TextArea id={id} rows={10} value={body} onChange={(e) => setBody(e.target.value)} spellCheck={kind !== 'snippet'} className={kind === 'snippet' ? 'font-mono text-sm' : ''} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            {(id) => (
              <Select id={id} value={kind} onChange={(e) => setKind(e.target.value as NoteKind)}>
                <option value="note">Plain text</option>
                <option value="markdown">Markdown</option>
                <option value="snippet">Code</option>
              </Select>
            )}
          </Field>
          <Field label="Tags" hint="Optional">{(id) => <Input id={id} value={tags} onChange={(e) => setTags(e.target.value)} />}</Field>
        </div>
        <Button type="submit" look="main">
          Save
        </Button>
      </form>
    </Dialog>
  );
};
