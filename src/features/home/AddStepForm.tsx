import { type CSSProperties, type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { addStep } from '@/domain/quests';

export interface AddStepFormProps {
  questId: string;
  labelStyle: CSSProperties;
  /** Steps that do not fit on the path. */
  hiddenCount: number;
  onShowAll: () => void;
}

/** The empty point after the last step on the path. */
export const AddStepForm = ({ questId, labelStyle, hiddenCount, onShowAll }: AddStepFormProps) => {
  const [text, setText] = useState('');
  const add = async (event: SubmitEvent) => {
    event.preventDefault();
    if (await applyChange(addStep(questId, text))) setText('');
  };
  return (
    <form
      className="absolute top-0 -translate-x-1/2 text-center"
      style={labelStyle}
      onSubmit={(event) => void add(event)}
    >
      <span
        aria-hidden
        className="mx-auto -mt-3 block size-6 rounded-full border-2 border-dashed border-(--hill-soft) bg-hill"
      />
      <label htmlFor="add-step" className="mt-2 block text-[15px] leading-tight text-(--hill-soft)">
        Add a step
      </label>
      <input
        id="add-step"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-7 w-4/5 border-b-2 border-(--hill-soft) bg-transparent text-center text-[15px]"
      />
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={onShowAll}
          className="text-sm text-(--hill-soft) underline underline-offset-4"
        >
          {hiddenCount} more
        </button>
      )}
    </form>
  );
};
