import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input, NativeSelect } from '@tabquest/ui/input';
import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { createQuest } from '@/domain/quests';
import { editTask, hasClockTime } from '@/domain/tasks';
import type { Change } from '@/storage/database';
import type { Task } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Dialog } from '@/ui/Dialog';

/** `date` and `time` as the browser's own fields give them. A time without a date means nothing. */
const joinDue = (date: string, time: string): string | null => {
  if (!date) return null;
  return time ? `${date}T${time}` : date;
};

export const TaskEditor = ({ task, onClose }: { task: Task; onClose: () => void }) => {
  const lists = Object.values(useAppState().list);
  const [title, setTitle] = useState(task.title);
  const [date, setDate] = useState(task.due?.slice(0, 10) ?? '');
  const [time, setTime] = useState(hasClockTime(task.due) ? task.due.slice(11, 16) : '');
  const [listId, setListId] = useState(task.listId);
  const finalTitle = title.trim() || task.title;

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    const edit = { title: finalTitle, due: joinDue(date, time), listId };
    if (await applyChange(editTask(task.id, edit))) onClose();
  };
  const turnIntoQuest = async () => {
    const saved = await applyChange(
      (state): Change => ({ ...createQuest({ title: finalTitle })(state), remove: { task: [task.id] } }),
      'It is now your current quest',
    );
    if (saved) onClose();
  };
  return (
    <Dialog title="Edit task" onClose={onClose}>
      <form className="grid gap-4" onSubmit={(event) => void save(event)}>
        <Field label="Task">
          {(id) => <Input id={id} value={title} onChange={(event) => setTitle(event.target.value)} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            {(id) => (
              <Input id={id} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            )}
          </Field>
          <Field label="Remind me at">
            {(id) => (
              <Input
                id={id}
                type="time"
                value={time}
                disabled={!date}
                onChange={(event) => setTime(event.target.value)}
              />
            )}
          </Field>
        </div>
        <Field label="List">
          {(id) => (
            <NativeSelect
              id={id}
              value={listId ?? ''}
              onChange={(event) => setListId(event.target.value || null)}
            >
              <option value="">Inbox</option>
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.title}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="default">
            Save
          </Button>
          {task.doneAt === null && <Button onClick={() => void turnIntoQuest()}>Turn into a quest</Button>}
        </div>
      </form>
    </Dialog>
  );
};
