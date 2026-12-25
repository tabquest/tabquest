import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addTypedTask, deleteTasksWithUndo } from '@/actions/taskActions';
import { toLocalDate } from '@/domain/dates';
import { deleteList, restoreList } from '@/domain/groups';
import { addTask, dueTasks } from '@/domain/tasks';
import type { Task } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { InlineField } from '@/ui/Field';
import { useNow } from '@/ui/useNow';
import { GroupSidebar } from './GroupSidebar';
import { TaskEditor } from './TaskEditor';
import { TaskItem } from './TaskItem';

const newestFirst = (a: Task, b: Task) => b.createdAt - a.createdAt;
const lastDoneFirst = (a: Task, b: Task) => (b.doneAt ?? 0) - (a.doneAt ?? 0);

const NewTaskForm = ({ onAdd }: { onAdd: (text: string) => Promise<boolean> }) => {
  const [text, setText] = useState('');
  const add = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await onAdd(text)) setText('');
  };
  return (
    <form className="mb-4 flex gap-2" onSubmit={(event) => void add(event)}>
      <InlineField
        label="New task"
        placeholder="Pay rent friday 9am"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" look="main">
        Add
      </Button>
    </form>
  );
};

export const ListsTab = ({ openId }: { openId: string }) => {
  const state = useAppState();
  const { overdue, today } = dueTasks(state, useNow('minute'));
  const [groupId, setGroupId] = useState(state.list[openId] || openId === 'overdue' ? openId : 'inbox');
  const [editing, setEditing] = useState<Task | null>(null);

  const tasks = Object.values(state.task);
  const open = tasks.filter((task) => task.doneAt === null).sort(newestFirst);
  const done = tasks.filter((task) => task.doneAt !== null).sort(lastDoneFirst);
  const inList = (listId: string | null) => open.filter((task) => task.listId === listId);
  const builtIn: Record<string, Task[]> = { inbox: inList(null), overdue, today, done };
  const shown = builtIn[groupId] ?? inList(groupId);
  const canAdd = groupId !== 'overdue' && groupId !== 'done';

  const add = (text: string) =>
    groupId === 'today'
      ? applyChange(addTask(text, { due: toLocalDate(new Date()) }))
      : addTypedTask(text, state.list[groupId] ? groupId : null);

  return (
    <div className="grid gap-6 md:grid-cols-[210px_minmax(0,1fr)]">
      <GroupSidebar
        kind="list"
        builtIn={[
          { id: 'inbox', name: 'Inbox', count: inList(null).length },
          { id: 'overdue', name: 'Overdue', count: overdue.length, warn: true },
          { id: 'today', name: 'Today', count: today.length },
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
        {/* Kept in one place on the page, so the text survives switching lists. */}
        {canAdd && <NewTaskForm onAdd={add} />}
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
