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
    <form className="flex max-w-sm min-w-0 flex-1 basis-56 gap-2" onSubmit={add}>
      <Input
        aria-label="Next step"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-w-0"
        placeholder="Add a next step"
        pattern=".*\S.*"
        required
      />
      <Button type="submit">Add</Button>
    </form>
  );
};
