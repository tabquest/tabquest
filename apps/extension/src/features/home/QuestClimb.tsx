import { cn } from '@tabquest/ui/lib/cn';
import { Check } from 'lucide-react';
import { applyChange } from '@/actions/applyChange';
import { finishStepWithUndo, finishWithUndo } from '@/actions/questActions';
import { nextStep, setStepDone } from '@/domain/quests';
import { ridgePath } from '@/features/appearance/ridges';
import type { Quest, Step } from '@/storage/records';
import { isSteep, pathPoints, pointOnPath, positionAt, SUMMIT, useStepRoom, visibleSteps } from './climb';

const FAR_RIDGE = ridgePath([700, 640, 690, 600, 520, 560, 380, 240, 330, 250, 420], 17, 0.3);

/** The mountain, the path up it and the part already walked. `walkedTo` is null when there is no quest. */
const Slope = ({ walkedTo }: { walkedTo: number | null }) => (
  <>
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
    >
      <path fill="var(--hill-far)" d={FAR_RIDGE} />
    </svg>
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <polygon fill="var(--hill)" points={`${pathPoints(1)} 100,100 0,100`} />
      {walkedTo !== null && (
        <g fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline
            vectorEffect="non-scaling-stroke"
            stroke="var(--input)"
            strokeDasharray="0.5 8"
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
  isSteep: boolean;
  /** Share of the card's width its label may take, in percent. */
  room: number;
}

const ClimbStep = ({ questId, step, isCurrent, isSteep, room }: ClimbStepProps) => {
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
            'grid size-5 place-items-center rounded-full border-[2.5px] bg-(--hill) transition duration-300 ease-spring group-hover:scale-125',
            step.done && 'border-brand bg-brand text-brand-foreground',
            isCurrent && 'size-6 border-brand ring-5 ring-brand/25',
            !step.done && !isCurrent && 'border-input',
          )}
        >
          {step.done && <Check size={13} strokeWidth={3.2} />}
        </span>
      </span>
      <span
        className={cn(
          'line-clamp-2 text-center text-sm leading-tight text-balance',
          isCurrent ? 'font-semibold' : 'text-muted-foreground',
          step.done && 'line-through',
          isSteep && 'translate-x-1/4',
        )}
        style={{ width: 'max-content', maxWidth: `${room}cqw` }}
      >
        {isCurrent ? 'You are here' : step.text}
      </span>
    </button>
  );
};

/** The flag from the logo. Clicking it finishes the quest. */
const SummitFlag = ({ quest }: { quest: Quest | undefined }) => {
  const flag = (
    <svg
      viewBox="0 0 40 48"
      aria-hidden="true"
      className="h-12 w-10 origin-bottom-left transition duration-300 ease-spring group-hover:scale-115"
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
    </button>
  );
};

/** The goal as a mountain: steps on the way up, the flag at the top. Fills the card it is in. */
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
    <div className="@container absolute inset-0 overflow-hidden rounded-[inherit]">
      <Slope walkedTo={quest ? walkedTo : null} />
      {quest && shown.length > 0 && (
        <ol aria-label="Steps on the climb" data-tour="climb" className="absolute inset-0">
          {shown.map((step, index) => (
            <li key={step.id} className="absolute" style={positionAt(at(index))}>
              <ClimbStep
                questId={quest.id}
                step={step}
                isCurrent={step === next}
                isSteep={isSteep(at(index))}
                room={Math.min(isSteep(at(index)) ? 16 : 20, 68 / shown.length)}
              />
            </li>
          ))}
        </ol>
      )}
      <div className="absolute" style={positionAt(SUMMIT)}>
        <SummitFlag quest={quest} />
      </div>
    </div>
  );
};
