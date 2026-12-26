import { cn } from '@tabquest/ui/lib/cn';
import { Check } from 'lucide-react';
import { applyChange } from '@/actions/applyChange';
import { finishStepWithUndo, finishWithUndo } from '@/actions/questActions';
import { nextStep, setStepDone } from '@/domain/quests';
import type { Quest, Step } from '@/storage/records';
import { AlpineRange } from './AlpineRange';
import { pathPoints, pointOnPath, positionAt, SUMMIT, useStepRoom, visibleSteps } from './climb';

/** The mountain, the path up it and the part already walked. `walkedTo` is null when there is no quest. */
const Slope = ({ walkedTo }: { walkedTo: number | null }) => (
  <>
    <AlpineRange />
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <polygon fill="var(--hill)" points={`${pathPoints(1)} 100,100 0,100`} />
      {walkedTo !== null && (
        <g fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline
            vectorEffect="non-scaling-stroke"
            stroke="var(--trail)"
            strokeDasharray="1 7"
            points={pathPoints(SUMMIT)}
          />
          {walkedTo > 0 && (
            <polyline vectorEffect="non-scaling-stroke" stroke="var(--brand)" points={pathPoints(walkedTo)} />
          )}
        </g>
      )}
    </svg>
  </>
);

interface ClimbStepProps {
  questId: string;
  step: Step;
  isCurrent: boolean;
  /** Share of the card's width its label may take, in percent. */
  room: number;
}

const ClimbStep = ({ questId, step, isCurrent, room }: ClimbStepProps) => {
  const toggle = () =>
    step.done ? applyChange(setStepDone(questId, step.id, false)) : finishStepWithUndo(questId, step);
  return (
    <button
      type="button"
      aria-pressed={step.done}
      aria-label={step.text}
      title={step.done ? `Not done: ${step.text}` : `Done: ${step.text}`}
      onClick={() => void toggle()}
      className="group absolute top-0 left-0 grid -translate-x-1/2 -translate-y-4 justify-items-center rounded-md"
    >
      <span className="grid size-8 place-items-center">
        <span
          className={cn(
            'grid size-4 place-items-center rounded-full border-2 bg-popover transition duration-300 ease-spring group-hover:scale-110',
            step.done && 'size-5 border-brand bg-brand text-brand-foreground',
            isCurrent && 'size-5 border-brand ring-4 ring-brand/25',
            !step.done && !isCurrent && 'border-(--trail)',
          )}
        >
          {step.done && <Check size={13} strokeWidth={3.2} />}
          {isCurrent && <span className="size-2 rounded-full bg-brand" />}
        </span>
      </span>
      <span
        className={cn(
          'line-clamp-2 text-center text-sm leading-tight text-balance',
          isCurrent ? 'font-semibold' : 'text-muted-foreground',
          step.done && 'line-through',
        )}
        style={{ width: 'max-content', maxWidth: `${room}cqw` }}
      >
        {isCurrent ? 'You are here' : step.text}
      </span>
    </button>
  );
};

/** The flag from the logo. Clicking it finishes the quest. */
const SummitFlag = ({ quest, showLabel }: { quest: Quest | undefined; showLabel: boolean }) => {
  const flag = (
    <svg
      viewBox="0 0 40 48"
      aria-hidden="true"
      className="h-10 w-8 max-w-[10cqw] origin-bottom-left transition duration-300 ease-spring group-hover:scale-110"
    >
      <path stroke="var(--foreground)" strokeWidth="3" strokeLinecap="round" d="M4 46V4" />
      <path fill="var(--brand)" d="M6 5c9-4 15 4 31 0l-6 10 6 10C21 29 15 21 6 25Z" />
    </svg>
  );
  if (!quest) return <span className="absolute bottom-0 -left-1">{flag}</span>;
  return (
    <button
      type="button"
      aria-label="Finish quest"
      onClick={() => void finishWithUndo(quest)}
      className="group tip tip-end !absolute bottom-0 -left-1 rounded-sm"
    >
      {flag}
      {showLabel && (
        <span className="absolute top-full right-0 pt-2 text-sm font-semibold whitespace-nowrap group-hover:underline">
          Finish
        </span>
      )}
    </button>
  );
};

/** Give the climb its own row so wrapping controls can never cover a step or the flag. */
export const QuestClimb = ({ quest }: { quest?: Quest }) => {
  const steps = quest?.steps ?? [];
  const shown = visibleSteps(steps, useStepRoom());
  const next = quest && nextStep(quest);
  const current = next ? shown.indexOf(next) : shown.length - 1;
  const at = (index: number) => pointOnPath(index, Math.max(shown.length, 3));
  const isAllDone = steps.length > 0 && !next;
  const walked = shown.length ? at(Math.max(0, current)) : 0;
  const walkedTo = isAllDone ? SUMMIT : walked;
  return (
    <div className="@container relative mt-2 min-h-36 flex-1 last:rounded-b-[inherit]">
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
        <Slope walkedTo={steps.length ? walkedTo : null} />
      </div>
      {quest && shown.length > 0 && (
        <ol aria-label="Steps on the climb" data-tour="climb" className="absolute inset-0">
          {shown.map((step, index) => (
            <li key={step.id} className="absolute" style={positionAt(at(index))}>
              <ClimbStep
                questId={quest.id}
                step={step}
                isCurrent={step === next}
                room={shown.length < 4 ? 22 : 20}
              />
            </li>
          ))}
        </ol>
      )}
      <div className="absolute" style={positionAt(SUMMIT)}>
        <SummitFlag quest={quest} showLabel={isAllDone} />
      </div>
    </div>
  );
};
