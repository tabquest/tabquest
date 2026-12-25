import { type SubmitEvent, useState } from 'react';
import { updateSettings } from '@/actions/applyChange';
import { bringToFront } from '@/actions/questActions';
import { createQuest } from '@/domain/quests';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Input } from '@/ui/inputs';

/** The one question asked when no quest is open. For a new person, the answer is their first quest. */
export const FirstQuestForm = ({ isNewPerson }: { isNewPerson: boolean }) => {
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  const start = (event: SubmitEvent) => {
    event.preventDefault();
    void bringToFront(createQuest({ title, step }));
  };
  return (
    <section>
      <h1 className="mb-2 text-4xl leading-[1.08] font-extrabold text-balance tall:text-5xl">
        What are you in the middle of?
      </h1>
      <p className="mb-4 max-w-[52ch] text-lg leading-snug text-soft">
        {isNewPerson
          ? 'Name it, save its tabs, close them. The next step waits on every new tab, and one click brings the tabs back.'
          : 'Nothing is open. Start the next one.'}
      </p>
      <form className="grid max-w-3xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto_auto]" onSubmit={start}>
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
        <Button type="submit" look="main">
          Start quest
        </Button>
        <Button look="quiet" className="text-soft" onClick={() => void updateSettings({ hideStart: true })}>
          Not now
        </Button>
      </form>
    </section>
  );
};
