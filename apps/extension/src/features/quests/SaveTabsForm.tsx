import { Button } from '@tabquest/ui/button';
import { Checkbox } from '@tabquest/ui/checkbox';
import { Field } from '@tabquest/ui/field';
import { Input, NativeSelect } from '@tabquest/ui/input';
import { type SubmitEvent, useState } from 'react';
import { type OpenTab, saveAndCloseTabs } from '@/actions/tabActions';
import { activeQuests, currentQuest, displacedQuest, waitingQuests } from '@/domain/quests';
import type { Quest } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { attempt } from '@/ui/toastStore';

const submitLabel = (tabCount: number, chosenCount: number): string => {
  if (!tabCount) return 'Start quest';
  return chosenCount === 1 ? 'Save and close tab' : `Save and close ${chosenCount} tabs`;
};

interface TabPickerProps {
  tabs: OpenTab[];
  skippedIds: Set<number>;
  onChange: (skippedIds: Set<number>) => void;
}

const TabPicker = ({ tabs, skippedIds, onChange }: TabPickerProps) => {
  const toggle = (id: number) => {
    const next = new Set(skippedIds);
    if (!next.delete(id)) next.add(id);
    onChange(next);
  };
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-semibold">
        {tabs.length - skippedIds.size} of {tabs.length} tabs
      </legend>
      <div className="max-h-[13.25rem] overflow-y-auto rounded-md bg-muted p-1.5">
        {tabs.map((tab) => (
          <label key={tab.id} className="flex cursor-pointer items-center gap-3 min-h-10 px-2">
            <Checkbox checked={!skippedIds.has(tab.id)} onChange={() => toggle(tab.id)} />
            <span className="min-w-0 truncate" title={tab.title}>
              {tab.title}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export interface SaveTabsFormProps {
  /** Empty starts a quest without tabs. */
  tabs: OpenTab[];
  /** Gets the quest that had to move to waiting, if there was one. */
  onDone: (displaced: Quest | undefined) => void;
}

/** Saves open tabs to a quest. Used by the toolbar popup and by the new tab page. */
export const SaveTabsForm = ({ tabs, onDone }: SaveTabsFormProps) => {
  const state = useAppState();
  const quests = [...activeQuests(state), ...waitingQuests(state)];
  // Open tabs usually belong to what the person is doing now.
  const [questId, setQuestId] = useState<string | null>(
    tabs.length ? (currentQuest(state)?.id ?? null) : null,
  );
  const [title, setTitle] = useState(tabs.length === 1 ? (tabs[0]?.title ?? '') : '');
  const [step, setStep] = useState('');
  const [skippedIds, setSkippedIds] = useState<Set<number>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const chosen = tabs.filter((tab) => !skippedIds.has(tab.id));

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    setIsSaving(true);
    let displaced: Quest | undefined;
    const saved = await attempt(
      saveAndCloseTabs({ questId, title, step, tabs: chosen }).then((change) => {
        displaced = displacedQuest(change);
      }),
    );
    setIsSaving(false);
    if (saved) onDone(displaced);
  };

  return (
    <form className="grid grid-cols-1 gap-4" onSubmit={(event) => void save(event)}>
      {tabs.length > 0 && quests.length > 0 && (
        <Field label="Save to">
          {(id) => (
            <NativeSelect
              id={id}
              value={questId ?? ''}
              onChange={(event) => setQuestId(event.target.value || null)}
            >
              <option value="">A new quest</option>
              {quests.map((quest) => (
                <option key={quest.id} value={quest.id}>
                  {quest.title}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      )}
      {questId === null && (
        <Field label="What are you trying to finish?">
          {(id) => (
            <Input
              id={id}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Compare laptops for work"
              required
              autoFocus
            />
          )}
        </Field>
      )}
      <Field
        label="What is the very next step?"
        hint={
          questId
            ? 'Optional. Goes to the top of the quest.'
            : 'Optional. This is what you will see on every new tab.'
        }
      >
        {(id) => (
          <Input
            id={id}
            value={step}
            onChange={(event) => setStep(event.target.value)}
            placeholder="Check battery tests for the top two"
          />
        )}
      </Field>
      {tabs.length > 1 && <TabPicker tabs={tabs} skippedIds={skippedIds} onChange={setSkippedIds} />}
      <Button type="submit" variant="default" disabled={isSaving || (tabs.length > 0 && !chosen.length)}>
        {submitLabel(tabs.length, chosen.length)}
      </Button>
    </form>
  );
};
