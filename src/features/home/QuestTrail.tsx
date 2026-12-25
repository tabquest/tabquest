import type { ReactNode } from 'react';
import { nextStep } from '@/domain/quests';
import type { Quest } from '@/storage/records';
import { classNames } from '@/ui/classNames';
import { useWindowWidth } from '@/ui/useWindowWidth';
import { AddStepForm } from './AddStepForm';
import { hillPoints, pointOnPath, positionAt, SUMMIT, stepRoom, visibleSteps } from './hillside';
import { SummitFlag } from './SummitFlag';
import { TrailStep } from './TrailStep';

/** The hill itself, the path up it and the part already walked. */
const Hill = ({ hasPath, walkedTo }: { hasPath: boolean; walkedTo: number }) => (
  <svg
    aria-hidden="true"
    className="absolute inset-0 size-full overflow-visible"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
  >
    <polygon fill="var(--hill)" points={`${hillPoints(1)} 100,101 0,101`} />
    {hasPath && (
      <g fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <polyline
          vectorEffect="non-scaling-stroke"
          stroke="var(--hill-soft)"
          strokeDasharray="1 11"
          points={hillPoints(SUMMIT)}
        />
        {walkedTo > 0 && (
          <polyline vectorEffect="non-scaling-stroke" stroke="var(--trail)" points={hillPoints(walkedTo)} />
        )}
      </g>
    )}
  </svg>
);

/** Shown when every step is done. The page above asks for the next one, so here it is only a place on the path. */
const YouAreHere = ({ labelStyle }: { labelStyle: { width: string } }) => (
  <span className="absolute top-0 -translate-x-1/2 text-center" style={labelStyle}>
    <span
      aria-hidden
      className="mx-auto -mt-3.5 block size-7 rounded-full border-3 border-dashed border-trail bg-hill"
    />
    <span className="mt-2 block text-[15px] font-bold">You are here</span>
  </span>
);

export interface QuestTrailProps {
  quest: Quest | undefined;
  onEdit: () => void;
  /** Stands on the ground below the hill. */
  children: ReactNode;
}

/** The quest drawn as a path up a hill. Every step is a point you can tick, the flag finishes it. */
export const QuestTrail = ({ quest, onEdit, children }: QuestTrailProps) => {
  const steps = quest?.steps ?? [];
  const { from, shown } = visibleSteps(steps, stepRoom(useWindowWidth()));
  const next = quest && nextStep(quest);
  const pointCount = shown.length + 1; // the steps, then "add a step"
  const currentPoint = next ? Math.max(0, shown.indexOf(next)) : shown.length;
  const walkedTo = steps.length ? pointOnPath(currentPoint, pointCount) : 0;
  const labelStyle = { width: `min(${(76 / pointCount).toFixed(1)}vw, 13.5rem)` };
  return (
    <div className="on-hill relative mt-auto text-hill-ink">
      <div className={classNames('relative h-24', quest && 'tall:h-32')}>
        <Hill hasPath={quest !== undefined} walkedTo={walkedTo} />
        {quest && (
          <ol aria-label="Steps">
            {shown.map((step, index) => (
              <li key={step.id} className="absolute" style={positionAt(pointOnPath(index, pointCount))}>
                <TrailStep questId={quest.id} step={step} isCurrent={step === next} labelStyle={labelStyle} />
              </li>
            ))}
            <li className="absolute" style={positionAt(pointOnPath(shown.length, pointCount))}>
              {next ? (
                <AddStepForm
                  questId={quest.id}
                  labelStyle={labelStyle}
                  hiddenCount={steps.length - from - shown.length}
                  onShowAll={onEdit}
                />
              ) : (
                <YouAreHere labelStyle={labelStyle} />
              )}
            </li>
          </ol>
        )}
        <div className="absolute" style={positionAt(SUMMIT)}>
          <SummitFlag quest={quest} />
        </div>
      </div>
      <div className={classNames('bg-hill px-6 pb-5 lg:px-10', quest && 'pt-12')}>{children}</div>
    </div>
  );
};
