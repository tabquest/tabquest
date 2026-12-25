import { Button, IconButton } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input, Textarea } from '@tabquest/ui/input';
import { Plus, X } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { deleteQuestWithUndo } from '@/actions/questActions';
import { editQuest, mergeSteps, newStep, putAside, removeTab } from '@/domain/quests';
import type { Quest, Step } from '@/storage/records';
import { Dialog } from '@/ui/Dialog';
import { SiteIcon } from '@/ui/SiteIcon';

const StepsField = ({ steps, onChange }: { steps: Step[]; onChange: (steps: Step[]) => void }) => {
  const rename = (id: string, text: string) =>
    onChange(steps.map((step) => (step.id === id ? { ...step, text } : step)));
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-semibold">Steps</legend>
      <div className="grid grid-cols-1 gap-1.5">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center gap-1">
            <Input
              aria-label={`Step ${index + 1}`}
              value={step.text}
              className={step.done ? 'line-through' : ''}
              onChange={(event) => rename(step.id, event.target.value)}
            />
            <IconButton
              className="tip-end"
              label={`Remove step ${index + 1}`}
              onClick={() => onChange(steps.filter((other) => other.id !== step.id))}
            >
              <X size={16} />
            </IconButton>
          </div>
        ))}
      </div>
      <Button variant="ghost" className="mt-1" onClick={() => onChange([...steps, newStep()])}>
        <Plus size={16} /> Add step
      </Button>
    </fieldset>
  );
};

/** Removing a tab saves at once, unlike the fields above it. */
const SavedTabs = ({ quest }: { quest: Quest }) => (
  <div>
    <h3 className="mb-1 font-semibold">Tabs</h3>
    <ul className="max-h-44 overflow-y-auto rounded-md bg-muted">
      {quest.tabs.map((tab) => (
        <li key={tab.url} className="flex items-center gap-3 py-1 pr-1 pl-3">
          <SiteIcon url={tab.url} name={tab.title} size={22} />
          <span className="min-w-0 flex-1 truncate" title={tab.url}>
            {tab.title || tab.url}
          </span>
          <IconButton
            className="tip-end"
            label={`Remove ${tab.title}`}
            onClick={() => void applyChange(removeTab(quest.id, tab.url))}
          >
            <X size={16} />
          </IconButton>
        </li>
      ))}
    </ul>
  </div>
);

export const QuestEditor = ({ quest, onClose }: { quest: Quest; onClose: () => void }) => {
  const [opened] = useState(quest);
  const [title, setTitle] = useState(quest.title);
  const [note, setNote] = useState(quest.note);
  const [steps, setSteps] = useState(quest.steps);

  /** Only what was changed here is saved, so an edit made in another tab meanwhile stays. */
  const applyEdits = (stored: Quest): Partial<Quest> => ({
    title: title.trim() === opened.title ? stored.title : title.trim() || stored.title,
    note: note === opened.note ? stored.note : note,
    steps: mergeSteps(opened.steps, steps, stored.steps),
  });
  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await applyChange(editQuest(quest.id, applyEdits))) onClose();
  };
  return (
    <Dialog title="Edit quest" onClose={onClose}>
      <form className="grid grid-cols-1 gap-4" onSubmit={(event) => void save(event)}>
        <Field label="Quest">
          {(id) => <Input id={id} value={title} onChange={(event) => setTitle(event.target.value)} />}
        </Field>
        <StepsField steps={steps} onChange={setSteps} />
        <Field label="Notes">
          {(id) => (
            <Textarea id={id} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
          )}
        </Field>
        {quest.tabs.length > 0 && <SavedTabs quest={quest} />}
        <div className="flex flex-wrap justify-between gap-3">
          <Button type="submit" variant="default">
            Save
          </Button>
          <div className="flex gap-1">
            {quest.status === 'active' && (
              <Button
                variant="ghost"
                onClick={() => void applyChange(putAside(quest.id), 'Moved to waiting').then(onClose)}
              >
                Do it later
              </Button>
            )}
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => void deleteQuestWithUndo(quest).then(onClose)}
            >
              Delete
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
};
