import { Check, Pause, Pencil, Play, Plus, Timer, X } from 'lucide-react';
import { useState } from 'react';
import { db, useDb } from '../../storage';
import type { Quest } from '../../storage/schema';
import { Button, Dialog, Field, IconButton, Input, SiteIcon, TextArea } from '../../ui/kit';
import { act, attempt, removeWithUndo, say } from '../../ui/toast';
import { useNow } from '../../ui/useNow';
import * as M from '../quests/model';
import { resume } from '../quests/tabs';

const tabCount = (n: number) => `${n} ${n === 1 ? 'tab' : 'tabs'}`;

export const finish = async (quest: Quest): Promise<void> => {
  if (await act(M.finishQuest(quest.id))) say(`Quest finished: ${quest.title}`, () => void act(M.editQuest(quest.id, () => quest)));
};

const tick = async (quest: Quest, stepId: string) => {
  const last = quest.steps.every((x) => x.done || x.id === stepId);
  if ((await act(M.toggleStep(quest.id, stepId))) && last && !quest.steps.find((x) => x.id === stepId)?.done)
    say(`Quest finished: ${quest.title}`, () => void act(M.editQuest(quest.id, () => quest)));
};

const Focus = ({ quest }: { quest: Quest }) => {
  const { focus } = useDb();
  const now = useNow('second').getTime();
  if (focus?.questId !== quest.id)
    return (
      <Button onClick={() => void act(M.startFocus(quest.id))}>
        <Timer size={18} /> Focus {M.FOCUS_MINUTES} min
      </Button>
    );
  const left = Math.max(0, Math.ceil((focus.endsAt - now) / 1000));
  return (
    <Button onClick={() => void act(M.stopFocus())} title={left ? 'Stop focus' : 'Clear'}>
      {left ? <Pause size={18} /> : <Check size={18} />}
      <span className="tabular-nums">{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Focus done'}</span>
    </Button>
  );
};

export const QuestCard = ({ quest }: { quest: Quest }) => {
  const [editing, setEditing] = useState(false);
  const [step, setStep] = useState('');
  const next = M.nextStep(quest);
  return (
    <section aria-label="Current quest" className="rounded-2xl bg-card p-6 lg:p-8">
      <div className="flex items-start justify-between gap-3">
        <p className="line-clamp-2 pt-1.5 font-semibold text-soft">{quest.title}</p>
        <IconButton label="Edit quest" onClick={() => setEditing(true)}>
          <Pencil size={18} />
        </IconButton>
      </div>
      <h1 className="mb-5 line-clamp-4 text-3xl leading-tight font-extrabold text-balance lg:text-4xl">{next?.text ?? 'What is the next step?'}</h1>
      <div className="mb-4 flex flex-wrap gap-3">
        {quest.tabs.length > 0 && (
          <Button look="main" onClick={() => void attempt(resume(db, quest))}>
            <Play size={18} fill="currentColor" /> Resume {tabCount(quest.tabs.length)}
          </Button>
        )}
        <Focus quest={quest} />
        <Button onClick={() => void finish(quest)}>
          <Check size={18} /> Finish
        </Button>
      </div>
      {/* A single step is already the headline; Finish does what its checkbox would. */}
      <ul>
        {(quest.steps.length > 1 || !next ? quest.steps : []).map((x) => (
          <li key={x.id} className="group flex items-center">
            <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
              <input type="checkbox" className="size-5 shrink-0 accent-accent" checked={x.done} onChange={() => void tick(quest, x.id)} />
              <span className={`min-w-0 ${x.done ? 'text-soft line-through' : ''}`}>{x.text}</span>
            </label>
            {quest.steps.length > 1 && (
              <IconButton
                label={`Remove step: ${x.text}`}
                className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                onClick={() => void act(M.removeStep(quest.id, x.id)).then((ok) => ok && say('Step removed', () => void act(M.editQuest(quest.id, () => ({ steps: quest.steps })))))}
              >
                <X size={16} />
              </IconButton>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-1 flex items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void act(M.addStep(quest.id, step)).then((ok) => ok && setStep(''));
        }}
      >
        <Plus size={20} className="shrink-0 text-soft" />
        <input
          aria-label="Add a step"
          placeholder="Add a step"
          value={step}
          onChange={(e) => setStep(e.target.value)}
          className="min-h-11 w-full bg-transparent placeholder:text-soft focus:outline-none"
        />
      </form>
      {quest.note && <p className="mt-3 border-t border-line pt-3 whitespace-pre-wrap text-soft">{quest.note}</p>}
      {editing && <QuestEditor quest={quest} onClose={() => setEditing(false)} />}
    </section>
  );
};

export const QuestEditor = ({ quest, onClose }: { quest: Quest; onClose: () => void }) => {
  const [title, setTitle] = useState(quest.title);
  const [note, setNote] = useState(quest.note);
  return (
    <Dialog title="Edit quest" onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void act(M.editQuest(quest.id, () => ({ title: title.trim() || quest.title, note }))).then((ok) => ok && onClose());
        }}
      >
        <Field label="Quest">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="Notes">{(id) => <TextArea id={id} rows={4} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        {quest.tabs.length > 0 && (
          <div>
            <h3 className="mb-1 font-semibold">{tabCount(quest.tabs.length)}</h3>
            <ul className="max-h-52 overflow-y-auto rounded-lg border border-line">
              {quest.tabs.map((t) => (
                <li key={t.url} className="flex items-center gap-3 py-1 pr-1 pl-3">
                  <SiteIcon url={t.url} name={t.title} size={22} />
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
