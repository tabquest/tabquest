import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addStep } from '@/domain/quests';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/inputs';

/** Asked when nothing is left to do, so the page never has to invent a step. */
export const NextStepForm = ({ questId }: { questId: string }) => {
  const [text, setText] = useState('');
  const add = (event: SubmitEvent) => {
    event.preventDefault();
    void applyChange(addStep(questId, text));
  };
  return (
    <form className="flex min-w-72 flex-1 gap-2" onSubmit={add}>
      <Input
        aria-label="Next step"
        className="min-h-12"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="The smallest thing you can do"
        required
      />
      <Button type="submit" className="min-h-12">
        Add
      </Button>
    </form>
  );
};
