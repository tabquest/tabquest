import { Button } from '@tabquest/ui/button';
import { Input } from '@tabquest/ui/input';
import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addStep } from '@/domain/quests';

/** Asked when nothing is left to do, so the page never has to invent a step. */
export const NextStepForm = ({ questId }: { questId: string }) => {
  const [text, setText] = useState('');
  const add = (event: SubmitEvent) => {
    event.preventDefault();
    void applyChange(addStep(questId, text));
  };
  return (
    <form className="mt-5 flex max-w-lg gap-2" onSubmit={add}>
      <Input
        aria-label="Next step"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="The smallest thing you can do"
        required
      />
      <Button type="submit">Add</Button>
    </form>
  );
};
