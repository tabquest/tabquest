import { Button } from '@tabquest/ui/button';
import { Input } from '@tabquest/ui/input';
import { type SubmitEvent, useState } from 'react';
import { addTypedTask, deleteTasksWithUndo } from '@/actions/taskActions';
import { nameDay, toLocalDate } from '@/domain/dates';
import { deleteList, restoreList, shownListId } from '@/domain/groups';
import { dueTasks, tasksDueOn } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { EmptyState } from '@/ui/EmptyState';
import { useNow } from '@/ui/useNow';
import { useSingleSave } from '@/ui/useSingleSave';
import { GroupSidebar } from './GroupSidebar';
import { TaskEditor } from './TaskEditor';
import { TaskItem } from './TaskItem';

const newestFirst = (a: Task, b: Task) => b.createdAt - a.createdAt;
const lastDoneFirst = (a: Task, b: Task) => (b.doneAt ?? 0) - (a.doneAt ?? 0);

interface NewTaskFormProps {
  text: string;
  setText: (text: string) => void;
  onAdd: () => Promise<void>;
}

const NewTaskForm = ({ text, setText, onAdd }: NewTaskFormProps) => {
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    void onAdd();
  };
  return (
    <form className="mb-4 flex gap-2" onSubmit={submit}>
      <Input
        aria-label="New task"
        placeholder="Pay rent friday 9am"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="default">
        Add
      </Button>
    </form>
  );
};

const DAY = /^\d{4}-\d\d-\d\d$/;

export const ListsTab = ({ openId }: { openId: string }) => {
  const state = useAppState();
  const { overdue, today } = dueTasks(state, useNow('minute'));
  /** Set when opened for one day of the week. It gets its own row in the sidebar. */
  const day = DAY.test(openId) ? openId : null;
  const [groupId, setGroupId] = useState(
    state.list[openId] || openId === 'overdue' || day ? openId : 'inbox',
  );
  // Kept here, so a half-typed task survives a look at another list.
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);

  const tasks = Object.values(state.task);
  const open = tasks.filter((task) => task.doneAt === null).sort(newestFirst);
  const done = tasks.filter((task) => task.doneAt !== null).sort(lastDoneFirst);
  const inList = (listId: string | null) => open.filter((task) => shownListId(state, task) === listId);
  const builtIn: Record<string, Task[]> = { inbox: inList(null), overdue, today, done };
  if (day) builtIn[day] = tasksDueOn(state, day);
  const shown = builtIn[groupId] ?? inList(groupId);
  const canAdd = groupId !== 'overdue' && groupId !== 'done';

  const once = useSingleSave();
  const add = async () => {
    const due = groupId === 'today' ? toLocalDate(new Date()) : day;
    const isDay = groupId === 'today' || groupId === day;
    const place = isDay ? { due } : { listId: state.list[groupId] ? groupId : null };
    if (await addTypedTask(draft, place)) setDraft('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
      <GroupSidebar
        kind="list"
        builtIn={[
          { id: 'inbox', name: 'Inbox', count: inList(null).length },
          { id: 'overdue', name: 'Overdue', count: overdue.length, warn: true },
          { id: 'today', name: 'Today', count: today.length },
          ...(day ? [{ id: day, name: nameDay(day), count: tasksDueOn(state, day).length }] : []),
          { id: 'done', name: 'Done', count: done.length },
        ]}
        groups={Object.values(state.list)}
        countIn={(id) => inList(id).length}
        selectedId={groupId}
        onSelect={setGroupId}
        deleteGroup={deleteList}
        restoreGroup={restoreList}
      />
      <div>
        {canAdd && <NewTaskForm text={draft} setText={setDraft} onAdd={() => once(add)} />}
        {groupId === 'done' && done.length > 0 && (
          <Button className="mb-4" onClick={() => void deleteTasksWithUndo(done)}>
            Delete all done tasks
          </Button>
        )}
        {!shown.length && (
          <EmptyState>{groupId === 'overdue' ? 'Nothing is overdue.' : 'No tasks here.'}</EmptyState>
        )}
        <ul>
          {shown.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              isOverdue={overdue.includes(task)}
              onEdit={() => setEditing(task)}
            />
          ))}
        </ul>
      </div>
      {editing && <TaskEditor task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
};
