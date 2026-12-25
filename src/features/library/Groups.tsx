import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { stamp, type Change, type State } from '../../storage/db';
import type { Collection } from '../../storage/schema';
import { IconButton, Input } from '../../ui/kit';
import { act, say } from '../../ui/toast';

export interface Special {
  id: string;
  name: string;
  count: number;
  warn?: boolean;
}

/** The left column shared by bookmark collections and task lists. */
export const Groups = ({
  kind,
  noun,
  special,
  groups,
  countOf,
  selected,
  onSelect,
  onDelete,
  onRestore,
}: {
  kind: 'collection' | 'list';
  noun: string;
  special: Special[];
  groups: Collection[];
  countOf: (id: string) => number;
  selected: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => (s: State) => Change;
  onRestore: (group: Collection, ids: string[]) => (s: State) => Change;
}) => {
  const [adding, setAdding] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState('');
  const row = 'flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 text-left font-semibold';
  const look = (id: string) => (selected === id ? 'bg-well' : 'hover:bg-well');

  const rename = (g: Collection) => {
    setEditing(null);
    if (name.trim() && name.trim() !== g.title)
      void act((s) => (s[kind][g.id] ? { put: { [kind]: [{ ...s[kind][g.id]!, title: name.trim() }] } } : null));
  };
  const remove = async (g: Collection) => {
    let inside: string[] = [];
    const ok = await act((s) => {
      const change = onDelete(g.id)(s);
      inside = (change.put?.task ?? change.put?.link ?? []).map((x) => x.id);
      return change;
    });
    if (ok) say(`Deleted ${g.title}. Nothing inside it was deleted.`, () => void act(onRestore(g, inside)));
    if (selected === g.id) onSelect(special[0]!.id);
  };

  return (
    <div className="grid content-start gap-0.5">
      {special.map((x) => (
        <button key={x.id} type="button" className={`${row} ${look(x.id)}`} aria-pressed={selected === x.id} onClick={() => onSelect(x.id)}>
          {x.name}
          <span className={`text-sm ${x.warn && x.count ? 'text-warn' : 'text-soft'}`}>{x.count}</span>
        </button>
      ))}
      {[...groups].sort((a, b) => a.title.localeCompare(b.title)).map((g) =>
        editing === g.id ? (
          <Input
            key={g.id}
            autoFocus
            aria-label={`Rename ${g.title}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => rename(g)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') rename(g);
              if (e.key === 'Escape') {
                e.preventDefault();
                setEditing(null);
              }
            }}
          />
        ) : (
          <div key={g.id} className={`group flex items-center rounded-lg ${look(g.id)}`}>
            <button type="button" className={`${row} min-w-0 flex-1`} aria-pressed={selected === g.id} onClick={() => onSelect(g.id)}>
              <span className="truncate" title={g.title}>
                {g.title}
              </span>
              <span className="text-sm text-soft">{countOf(g.id)}</span>
            </button>
            <span className="hidden group-focus-within:flex group-hover:flex">
              <IconButton label={`Rename ${g.title}`} onClick={() => (setName(g.title), setEditing(g.id))}>
                <Pencil size={15} />
              </IconButton>
              <IconButton label={`Delete ${g.title}`} onClick={() => void remove(g)}>
                <Trash2 size={15} />
              </IconButton>
            </span>
          </div>
        ),
      )}
      <form
        className="mt-1 flex items-center gap-2 px-3"
        onSubmit={(e) => {
          e.preventDefault();
          const made = { ...stamp(), title: adding.trim() };
          if (made.title) void act(() => ({ put: { [kind]: [made] } })).then((ok) => ok && (setAdding(''), onSelect(made.id)));
        }}
      >
        <label htmlFor={`new-${kind}`} className="shrink-0 text-soft">
          New {noun}
        </label>
        <input
          id={`new-${kind}`}
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
          className="min-h-9 w-full border-b border-line bg-transparent"
        />
      </form>
    </div>
  );
};
