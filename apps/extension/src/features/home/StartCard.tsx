import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input } from '@tabquest/ui/input';
import { type SubmitEvent, useState } from 'react';
import { updateSettings } from '@/actions/applyChange';
import { bringToFront } from '@/actions/questActions';
import { createQuest } from '@/domain/quests';
import { Paper } from './FocusCard';

/** The focus card when no quest is open: it asks for one. */
export const StartCard = () => {
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  const start = (event: SubmitEvent) => {
    event.preventDefault();
    void bringToFront(createQuest({ title, step }));
  };
  return (
    <section aria-label="Start a quest" data-tour="focus">
      <Paper>
        <h1 className="max-w-[18ch] text-[2rem] leading-[1.12] font-medium tracking-[-0.03em] text-balance tall:text-[2.6rem]">
          What are you in the middle of?
        </h1>
        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={start}>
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
            <Button type="submit" variant="default" size="lg">
              Start quest
            </Button>
            <Button variant="ghost" size="lg" onClick={() => void updateSettings({ hideStart: true })}>
              Not now
            </Button>
          </div>
        </form>
      </Paper>
    </section>
  );
};
