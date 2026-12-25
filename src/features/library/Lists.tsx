import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useDb } from '../../storage';
import type { Task } from '../../storage/schema';
import { Button, Dialog, Empty, Field, IconButton, Inline, Input, Select } from '../../ui/kit';
import { act, removeWithUndo, say } from '../../ui/toast';
import { useNow } from '../../ui/useNow';
import { complete, quickTask } from '../home/actions';
import { createQuest } from '../quests/model';
import { Groups } from './Groups';
import { addTask, deleteList, dueGroups, dueTime, editTask, hasClock, restoreList } from './tasks';

const showDue = (due: string) =>
  new Date(dueTime(due)).toLocaleString([], { month: 'short', day: 'numeric', ...(hasClock(due) ? { hour: 'numeric', minute: '2-digit' } : {}) });

export const Lists = ({ openId }: { openId: string }) => {
  const s = useDb();
  const now = useNow('minute');
  const { overdue, today } = dueGroups(s, now);
  const [group, setGroup] = useState(s.list[openId] || openId === 'overdue' ? openId : 'inbox');
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const tasks = Object.values(s.task);
  const open = tasks.filter((t) => t.doneAt === null);
  const done = tasks.filter((t) => t.doneAt !== null).sort((a, b) => b.doneAt! - a.doneAt!);
  const newest = (a: Task, b: Task) => b.createdAt - a.createdAt;
  const inbox = open.filter((t) => t.listId === null).sort(newest);
  const shown =
    group === 'overdue' ? overdue : group === 'today' ? today : group === 'done' ? done : group === 'inbox' ? inbox : open.filter((t) => t.listId === group).sort(newest);
  const late = new Set(overdue.map((t) => t.id));
  const canAdd = !['overdue', 'done'].includes(group);

  const add = () => {
    const added = group === 'today' ? act(addTask(text, { due: new Date().toLocaleDateString('sv') })) : quickTask(text, s.list[group] ? group : null);
    void added.then((ok) => ok && setText(''));
  };
  const clearDone = async () => {
    const gone = done;
    if (await act(() => ({ remove: { task: gone.map((t) => t.id) } }))) say(`Deleted ${gone.length} done tasks`, () => void act(() => ({ put: { task: gone } })));
  };

  return (
    <div className="grid gap-6 md:grid-cols-[210px_minmax(0,1fr)]">
      <Groups
        kind="list"
        noun="list"
        special={[
          { id: 'inbox', name: 'Inbox', count: inbox.length },
          { id: 'overdue', name: 'Overdue', count: overdue.length, warn: true },
          { id: 'today', name: 'Today', count: today.length },
          { id: 'done', name: 'Done', count: done.length },
        ]}
        groups={Object.values(s.list)}
        countOf={(id) => open.filter((t) => t.listId === id).length}
        selected={group}
        onSelect={setGroup}
        onDelete={deleteList}
        onRestore={restoreList}
      />
      <div>
        {canAdd && (
          <form className="mb-4 flex gap-2" onSubmit={(e) => (e.preventDefault(), add())}>
            <Inline label="New task" placeholder="Pay rent friday 9am" value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" look="main">
              Add
            </Button>
          </form>
        )}
        {group === 'done' && done.length > 0 && (
          <Button className="mb-4" onClick={() => void clearDone()}>
            Delete all done tasks
          </Button>
        )}
        {!shown.length && <Empty>{group === 'overdue' ? 'Nothing is overdue.' : 'No tasks here.'}</Empty>}
        <ul>
          {shown.map((t) => (
            <li key={t.id} className="group flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-well">
              <input type="checkbox" aria-label={`Done: ${t.title}`} className="tick" checked={t.doneAt !== null} onChange={() => void complete(t)} />
              <button type="button" onClick={() => setEditing(t)} className={`min-w-0 flex-1 truncate py-2 text-left ${t.doneAt ? 'text-soft line-through' : ''}`} title={t.title}>
                {t.title}
              </button>
              {t.due && <span className={`shrink-0 text-sm ${late.has(t.id) ? 'font-semibold text-warn' : 'text-soft'}`}>{showDue(t.due)}</span>}
              <IconButton label="Delete task" className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100" onClick={() => void removeWithUndo('task', t, t.title)}>
                <Trash2 size={16} />
              </IconButton>
            </li>
          ))}
        </ul>
      </div>
      {editing && <TaskEditor task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
};

const TaskEditor = ({ task, onClose }: { task: Task; onClose: () => void }) => {
  const s = useDb();
  const [title, setTitle] = useState(task.title);
  const [date, setDate] = useState(task.due?.slice(0, 10) ?? '');
  const [time, setTime] = useState(hasClock(task.due) ? task.due.slice(11, 16) : '');
  const [listId, setListId] = useState(task.listId);
  const save = () => {
    const due = date ? (time ? `${date}T${time}` : date) : null;
    void act(editTask(task.id, { title: title.trim() || task.title, due, listId })).then((ok) => ok && onClose());
  };
  const promote = () =>
    act((x) => {
      const change = createQuest({ title: title.trim() || task.title })(x);
      return { ...change, remove: { task: [task.id] } };
    }, 'It is now your current quest').then((ok) => ok && onClose());
  return (
    <Dialog title="Edit task" onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => (e.preventDefault(), save())}>
        <Field label="Task">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date">{(id) => <Input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label="Remind me at">{(id) => <Input id={id} type="time" value={time} disabled={!date} onChange={(e) => setTime(e.target.value)} />}</Field>
        </div>
        <Field label="List">
          {(id) => (
            <Select id={id} value={listId ?? ''} onChange={(e) => setListId(e.target.value || null)}>
              <option value="">Inbox</option>
              {Object.values(s.list).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" look="main">
            Save
          </Button>
          {task.doneAt === null && <Button onClick={() => void promote()}>Turn into a quest</Button>}
        </div>
      </form>
    </Dialog>
  );
};
