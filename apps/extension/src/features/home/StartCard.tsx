import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input } from '@tabquest/ui/input';
import { type ReactNode, type SubmitEvent, useState } from 'react';
import { updateSettings } from '@/actions/applyChange';
import { bringToFront } from '@/actions/questActions';
import { createQuest } from '@/domain/quests';
import { QUEST_CARD, QUEST_CARD_TOP } from './QuestCard';
import { QuestClimb } from './QuestClimb';

/** The quest card when no quest is open. */
export const StartCard = ({ children }: { children?: ReactNode }) => {
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  const start = (event: SubmitEvent) => {
    event.preventDefault();
    void bringToFront(createQuest({ title, step }));
  };
  return (
    <section aria-label="Start a quest" data-tour="quest" className={QUEST_CARD}>
      <div className={QUEST_CARD_TOP}>
        <QuestClimb />
        <div className="relative">
          <h1 className="text-[1.875rem] leading-[1.14] font-semibold tracking-[-0.025em] text-balance tall:text-[2.375rem]">
            What are you working on?
          </h1>
          <form className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2" onSubmit={start}>
            <Field label="Quest">
              {(id) => (
                <Input
                  id={id}
                  placeholder="Send the client proposal"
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
                  placeholder="Add the pricing table"
                  value={step}
                  onChange={(event) => setStep(event.target.value)}
                />
              )}
            </Field>
            <div className="col-span-full mt-2 flex gap-2">
              <Button type="submit" variant="default">
                Start quest
              </Button>
              <Button variant="ghost" onClick={() => void updateSettings({ hideStart: true })}>
                Not now
              </Button>
            </div>
          </form>
        </div>
      </div>
      {children}
    </section>
  );
};
