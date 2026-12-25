import { Button } from '@tabquest/ui/button';
import { Input } from '@tabquest/ui/input';
import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addStep } from '@/domain/quests';

/** Asked when nothing is left to do, so a quest always has one. */
export const NextStepForm = ({ questId }: { questId: string }) => {
  const [text, setText] = useState('');
  const add = (event: SubmitEvent) => {
    event.preventDefault();
    void applyChange(addStep(questId, text));
  };
  return (
    <form className="mt-4 flex w-full max-w-sm gap-2" onSubmit={add}>
      <Input
        aria-label="Next step"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Outline the first page"
        required
      />
      <Button type="submit">Add</Button>
    </form>
  );
};
