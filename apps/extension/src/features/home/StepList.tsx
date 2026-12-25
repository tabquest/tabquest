import { Checkbox } from '@tabquest/ui/checkbox';
import { cn } from '@tabquest/ui/lib/cn';
import { Plus } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addStep, setStepDone } from '@/domain/quests';
import type { Quest } from '@/storage/records';
import { INLINE_FORM } from './inlineForm';

/** Every step of the quest, to tick in any order, and room for one more. */
export const StepList = ({ quest }: { quest: Quest }) => {
  const [text, setText] = useState('');
  const add = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await applyChange(addStep(quest.id, text))) setText('');
  };
  return (
    <div className="px-6 pb-4 tall:px-8">
      <ol
        aria-label="Steps"
        className="-ml-1 max-h-30 overflow-y-auto pl-1 [@media(min-height:900px)]:max-h-60"
      >
        {[...quest.steps.filter((step) => !step.done), ...quest.steps.filter((step) => step.done)].map(
          (step) => (
            <li key={step.id}>
              <label className="flex min-h-10 items-center gap-3">
                <Checkbox
                  checked={step.done}
                  onChange={() => void applyChange(setStepDone(quest.id, step.id, !step.done))}
                />
                <span
                  className={cn('min-w-0 flex-1 truncate', step.done && 'text-muted-foreground line-through')}
                  title={step.text}
                >
                  {step.text}
                </span>
              </label>
            </li>
          ),
        )}
      </ol>
      <form className={INLINE_FORM} onSubmit={(event) => void add(event)}>
        <Plus aria-hidden size={22} className="text-muted-foreground" />
        <input
          aria-label="Add a step"
          placeholder="Add a step"
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-10 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
        />
      </form>
    </div>
  );
};
