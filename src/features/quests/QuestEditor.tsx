import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { newId } from '../../storage/db';
import type { Quest } from '../../storage/schema';
import { Button, Dialog, Field, IconButton, Input, SiteIcon, TextArea } from '../../ui/kit';
import { act, removeWithUndo } from '../../ui/toast';
import * as M from './model';

export const QuestEditor = ({ quest, onClose }: { quest: Quest; onClose: () => void }) => {
  const [opened] = useState(quest);
  const [title, setTitle] = useState(quest.title);
  const [note, setNote] = useState(quest.note);
  const [steps, setSteps] = useState(quest.steps);
  const save = () => {
    const edit = (q: Quest) => ({
      title: title.trim() === opened.title ? q.title : title.trim() || q.title,
      note: note === opened.note ? q.note : note,
      steps: M.mergeSteps(opened.steps, steps, q.steps),
    });
    void act(M.editQuest(quest.id, edit)).then((ok) => ok && onClose());
  };
  return (
    <Dialog title="Edit quest" onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => (e.preventDefault(), save())}>
        <Field label="Quest">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <fieldset>
          <legend className="mb-1 font-semibold">Steps</legend>
          <div className="grid gap-1.5">
            {steps.map((x, i) => (
              <div key={x.id} className="flex items-center gap-1">
                <Input aria-label={`Step ${i + 1}`} value={x.text} className={x.done ? 'line-through' : ''} onChange={(e) => setSteps(steps.map((y) => (y.id === x.id ? { ...y, text: e.target.value } : y)))} />
                <IconButton label={`Remove step ${i + 1}`} onClick={() => setSteps(steps.filter((y) => y.id !== x.id))}>
                  <X size={16} />
                </IconButton>
              </div>
            ))}
          </div>
          <Button look="quiet" className="mt-1" onClick={() => setSteps([...steps, { id: newId(), text: '', done: false }])}>
            <Plus size={16} /> Add step
          </Button>
        </fieldset>
        <Field label="Notes">{(id) => <TextArea id={id} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        {quest.tabs.length > 0 && (
          <div>
            <h3 className="mb-1 font-semibold">Tabs</h3>
            <ul className="max-h-44 overflow-y-auto rounded-lg border border-line">
              {quest.tabs.map((t) => (
                <li key={t.url} className="flex items-center gap-3 py-1 pr-1 pl-3">
                  <SiteIcon url={t.url} name={t.title} size={22} offline />
                  <span className="min-w-0 flex-1 truncate" title={t.url}>
                    {t.title || t.url}
                  </span>
                  <IconButton label={`Remove ${t.title}`} onClick={() => void act(M.removeTab(quest.id, t.url))}>
                    <X size={16} />
                  </IconButton>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-3">
          <Button type="submit" look="main">
            Save
          </Button>
          <div className="flex gap-1">
            {quest.status === 'active' && (
              <Button look="quiet" onClick={() => void act(M.putAside(quest.id), 'Moved to waiting').then(onClose)}>
                Do it later
              </Button>
            )}
            <Button look="quiet" className="text-warn" onClick={() => void removeWithUndo('quest', quest, quest.title).then(onClose)}>
              Delete
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
};
