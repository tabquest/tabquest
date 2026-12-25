import { useState } from 'react';
import { db, useDb } from '../../storage';
import { Button, Field, Input, Select } from '../../ui/kit';
import { attempt } from '../../ui/toast';
import type { Quest } from '../../storage/schema';
import { activeQuests, sentToWaiting, waitingQuests } from './model';
import { park, type OpenTab } from './tabs';

/** Used by the toolbar popup and by the new tab page. */
export const ParkForm = ({ tabs, onDone }: { tabs: OpenTab[]; onDone: (pushed?: Quest) => void }) => {
  const s = useDb();
  const quests = [...activeQuests(s), ...waitingQuests(s)];
  // Open tabs usually belong to what the person is doing now.
  const [questId, setQuestId] = useState<string | null>(tabs.length ? (activeQuests(s)[0]?.id ?? null) : null);
  const [title, setTitle] = useState(tabs.length === 1 ? tabs[0]!.title : '');
  const [step, setStep] = useState('');
  const [off, setOff] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const chosen = tabs.filter((t) => !off.has(t.id));

  const submit = async () => {
    setBusy(true);
    let pushed: Quest | undefined;
    const ok = await attempt(park(db, { questId, title, step, tabs: chosen }).then((change) => (pushed = sentToWaiting(change))));
    setBusy(false);
    if (ok) onDone(pushed);
  };

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {quests.length > 0 && (
        <Field label="Save to">
          {(id) => (
            <Select id={id} value={questId ?? ''} onChange={(e) => setQuestId(e.target.value || null)}>
              <option value="">A new quest</option>
              {quests.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      {questId === null && (
        <Field label="What are you trying to finish?">
          {(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Compare laptops for work" required autoFocus />}
        </Field>
      )}
      <Field label="What is the very next step?" hint={questId ? 'Optional. Goes to the top of the quest.' : 'Optional. This is what you will see on every new tab.'}>
        {(id) => <Input id={id} value={step} onChange={(e) => setStep(e.target.value)} placeholder="Check battery tests for the top two" />}
      </Field>
      {tabs.length > 1 && (
        <fieldset>
          <legend className="mb-1 font-semibold">
            {chosen.length} of {tabs.length} tabs
          </legend>
          <div className="max-h-48 overflow-y-auto rounded-lg border border-line">
            {tabs.map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-well">
                <input
                  type="checkbox"
                  className="tick"
                  checked={!off.has(t.id)}
                  onChange={() => setOff((o) => new Set(o.has(t.id) ? [...o].filter((x) => x !== t.id) : [...o, t.id]))}
                />
                <span className="truncate">{t.title}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Button type="submit" look="main" disabled={busy || (tabs.length > 0 && !chosen.length)}>
        {!tabs.length ? 'Start quest' : chosen.length === 1 ? 'Save and close tab' : `Save and close ${chosen.length} tabs`}
      </Button>
    </form>
  );
};
