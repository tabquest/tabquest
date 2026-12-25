import { Pencil, Trash2 } from 'lucide-react';
import { type KeyboardEvent, type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addGroup, type GroupKind, renameGroup } from '@/domain/groups';
import type { Decide } from '@/storage/database';
import { newRecordBase } from '@/storage/identity';
import type { Collection, List } from '@/storage/records';
import { classNames } from '@/ui/classNames';
import { IconButton } from '@/ui/IconButton';
import { Input } from '@/ui/inputs';
import { showToast } from '@/ui/toastStore';

const ROW = 'flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 text-left font-semibold';
const rowLook = (isSelected: boolean) => (isSelected ? 'bg-well' : 'hover:bg-well');

type Group = Collection | List;

/** A row that is always there, such as All or Inbox. */
export interface BuiltInGroup {
  id: string;
  name: string;
  count: number;
  warn?: boolean;
}

interface GroupRowProps {
  kind: GroupKind;
  group: Group;
  count: number;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

const GroupRow = ({ kind, group, count, isSelected, onSelect, onDelete }: GroupRowProps) => {
  /** null while not renaming. */
  const [newTitle, setNewTitle] = useState<string | null>(null);
  const rename = () => {
    const title = newTitle?.trim();
    setNewTitle(null);
    if (title && title !== group.title) void applyChange(renameGroup(kind, group.id, title));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') rename();
    if (event.key === 'Escape') {
      event.preventDefault(); // Or the whole dialog closes.
      setNewTitle(null);
    }
  };
  if (newTitle !== null)
    return (
      <Input
        autoFocus
        aria-label={`Rename ${group.title}`}
        value={newTitle}
        onChange={(event) => setNewTitle(event.target.value)}
        onBlur={rename}
        onKeyDown={onKeyDown}
      />
    );
  return (
    <div className={classNames('group flex items-center rounded-lg', rowLook(isSelected))}>
      <button
        type="button"
        className={classNames(ROW, 'min-w-0 flex-1')}
        aria-pressed={isSelected}
        onClick={onSelect}
      >
        <span className="truncate" title={group.title}>
          {group.title}
        </span>
        <span className="text-sm text-soft">{count}</span>
      </button>
      <span className="hidden group-focus-within:flex group-hover:flex">
        <IconButton label={`Rename ${group.title}`} onClick={() => setNewTitle(group.title)}>
          <Pencil size={15} />
        </IconButton>
        <IconButton label={`Delete ${group.title}`} onClick={onDelete}>
          <Trash2 size={15} />
        </IconButton>
      </span>
    </div>
  );
};

const NewGroupForm = ({ kind, onAdded }: { kind: GroupKind; onAdded: (id: string) => void }) => {
  const [title, setTitle] = useState('');
  const add = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const group = { ...newRecordBase(), title: title.trim() };
    if (!(await applyChange(addGroup(kind, group)))) return;
    setTitle('');
    onAdded(group.id);
  };
  const inputId = `new-${kind}`;
  return (
    <form className="mt-1 flex items-center gap-2 px-3" onSubmit={(event) => void add(event)}>
      <label htmlFor={inputId} className="shrink-0 text-soft">
        New {kind}
      </label>
      <input
        id={inputId}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className="min-h-9 w-full border-b border-line bg-transparent"
      />
    </form>
  );
};

export interface GroupSidebarProps {
  kind: GroupKind;
  builtIn: [BuiltInGroup, ...BuiltInGroup[]];
  groups: Group[];
  countIn: (groupId: string) => number;
  selectedId: string;
  onSelect: (id: string) => void;
  deleteGroup: (id: string) => Decide;
  /** Undo for `deleteGroup`: puts the group back with the items that were in it. */
  restoreGroup: (group: Group, itemIds: string[]) => Decide;
}

/** The left column shared by bookmark collections and task lists. */
export const GroupSidebar = (props: GroupSidebarProps) => {
  const { kind, builtIn, groups, countIn, selectedId, onSelect, deleteGroup, restoreGroup } = props;

  const remove = async (group: Group) => {
    let itemIds: string[] = [];
    const removed = await applyChange((state) => {
      const change = deleteGroup(group.id)(state);
      itemIds = (change?.put?.task ?? change?.put?.link ?? []).map((item) => item.id);
      return change;
    });
    if (removed)
      showToast(
        `Deleted ${group.title}. Nothing inside it was deleted.`,
        () => void applyChange(restoreGroup(group, itemIds)),
      );
    if (selectedId === group.id) onSelect(builtIn[0].id);
  };

  return (
    <div className="grid content-start gap-0.5">
      {builtIn.map(({ id, name, count, warn }) => (
        <button
          key={id}
          type="button"
          className={classNames(ROW, rowLook(selectedId === id))}
          aria-pressed={selectedId === id}
          onClick={() => onSelect(id)}
        >
          {name}
          <span className={classNames('text-sm', warn && count ? 'text-warn' : 'text-soft')}>{count}</span>
        </button>
      ))}
      {[...groups]
        .sort((a, b) => a.title.localeCompare(b.title))
        .map((group) => (
          <GroupRow
            key={group.id}
            kind={kind}
            group={group}
            count={countIn(group.id)}
            isSelected={selectedId === group.id}
            onSelect={() => onSelect(group.id)}
            onDelete={() => void remove(group)}
          />
        ))}
      <NewGroupForm kind={kind} onAdded={onSelect} />
    </div>
  );
};
