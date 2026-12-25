import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { applyChange } from '@/actions/applyChange';
import { toggleStep } from '@/domain/quests';
import type { Step } from '@/storage/records';
import { classNames } from '@/ui/classNames';

const markerLook = (step: Step, isCurrent: boolean): string => {
  if (step.done) return 'border-trail bg-trail text-hill';
  return isCurrent
    ? 'border-trail bg-hill ring-6 ring-trail/25 group-hover:bg-trail'
    : 'border-(--hill-soft) bg-hill group-hover:border-trail';
};

export interface TrailStepProps {
  questId: string;
  step: Step;
  isCurrent: boolean;
  labelStyle: CSSProperties;
}

/** One point on the path. Click it to tick the step. */
export const TrailStep = ({ questId, step, isCurrent, labelStyle }: TrailStepProps) => (
  <label
    className="group absolute top-0 left-0 flex -translate-x-1/2 cursor-pointer flex-col items-center"
    style={labelStyle}
  >
    <input
      type="checkbox"
      className="peer absolute -top-4 size-8 cursor-pointer appearance-none rounded-full"
      checked={step.done}
      onChange={() => void applyChange(toggleStep(questId, step.id))}
    />
    <span
      aria-hidden
      className={classNames(
        'pointer-events-none -mt-3.5 grid size-7 place-items-center rounded-full border-3 transition',
        markerLook(step, isCurrent),
      )}
    >
      {step.done && <Check size={16} strokeWidth={3.5} />}
    </span>
    <span
      title={step.text}
      className={classNames(
        'mt-2 line-clamp-2 text-center text-[15px] leading-tight',
        isCurrent ? 'font-bold' : 'text-(--hill-soft)',
        step.done && 'line-through decoration-1',
      )}
    >
      {isCurrent && <span aria-hidden>You are here</span>}
      <span className={isCurrent ? 'sr-only' : undefined}>{step.text}</span>
    </span>
  </label>
);
