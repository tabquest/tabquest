import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input } from '@tabquest/ui/input';
import { type ReactNode, type SubmitEvent, useState } from 'react';
import { updateSettings } from '@/actions/applyChange';
import { bringToFront } from '@/actions/questActions';
import { createQuest } from '@/domain/quests';
import { useSingleSave } from '@/ui/useSingleSave';
import { HEADLINE, QUEST_CARD, QUEST_CARD_TOP } from './QuestCard';
import { QuestClimb } from './QuestClimb';

/** The quest card when no quest is open. */
export const StartCard = ({ children }: { children?: ReactNode }) => {
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  const once = useSingleSave();
  const start = (event: SubmitEvent) => {
    event.preventDefault();
    void once(async () => void (await bringToFront(createQuest({ title, step }))));
  };
  return (
    <section aria-label="Start a quest" data-tour="quest" className={QUEST_CARD}>
      <div className={QUEST_CARD_TOP}>
        <h1 className={`${HEADLINE} mt-2`}>What are you working on?</h1>
        <p className="mt-2 text-muted-foreground">
          Give your quest a name. You can add steps and save tabs as you go.
        </p>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={start}>
          <Field label="Quest">
            {(id) => (
              <Input
                id={id}
                placeholder="e.g. Plan a trip to Kyoto"
                pattern=".*\S.*"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            )}
          </Field>
          <Field label="Next step">
            {(id) => (
              <Input
                id={id}
                placeholder="e.g. Compare train tickets"
                value={step}
                onChange={(event) => setStep(event.target.value)}
              />
            )}
          </Field>
          <div className="col-span-full flex gap-2">
            <Button type="submit" variant="default">
              Start quest
            </Button>
            <Button variant="ghost" onClick={() => void updateSettings({ hideStart: true })}>
              Not now
            </Button>
          </div>
        </form>
      </div>
      <QuestClimb />
      {children}
    </section>
  );
};
