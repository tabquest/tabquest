import { Check } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Quest, Step } from '../../storage/schema';
import { act, say } from '../../ui/toast';
import * as M from '../quests/model';
import { finish } from './actions';

/** Height of the hillside at `x`, both as a share of its box. It climbs to the summit on the right. */
const slope = (x: number) => 0.9 - 0.72 * x ** 1.35 - 0.05 * Math.sin(x * 9);
const EDGE = Array.from({ length: 61 }, (_, i) => i / 60);
const line = (to: number) => [...EDGE.filter((x) => x < to), to].map((x) => `${x * 100},${slope(x) * 100}`).join(' ');

const useWidth = () => {
  const [width, setWidth] = useState(innerWidth);
  useEffect(() => {
    const on = () => setWidth(innerWidth);
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, []);
  return width;
};

/** Steps that fit, always with the current one in view and one done step before it. */
export const visibleSteps = (steps: Step[], room: number): { from: number; shown: Step[] } => {
  const at = steps.findIndex((x) => !x.done);
  const now = at < 0 ? steps.length - 1 : at;
  const from = Math.max(0, Math.min(now - 1, steps.length - room));
  return { from, shown: steps.slice(from, from + room) };
};

/**
 * The quest drawn as a path up a hill. Every step is a point you can tick, the flag finishes it.
 * The hill carries on below as the ground the dock stands on (`children`).
 */
export const Trail = ({ quest, onMore, children }: { quest?: Quest; onMore: () => void; children: ReactNode }) => {
  const width = useWidth();
  const [adding, setAdding] = useState('');
  const steps = quest?.steps ?? [];
  const { from, shown } = visibleSteps(steps, width < 900 ? 2 : width < 1200 ? 3 : width < 1700 ? 4 : 6);
  const later = steps.length - from - shown.length;
  const points = shown.length + 1; // the steps, then "add a step"
  const place = (i: number) => 0.09 + (i * 0.8) / points;
  const summit = 0.93;
  const next = quest && M.nextStep(quest);
  const reached = place(next ? Math.max(0, shown.indexOf(next)) : shown.length) * Number(steps.length > 0);
  const at = (x: number) => ({ left: `${x * 100}%`, top: `${slope(x) * 100}%` });
  const label = { width: `min(${(76 / points).toFixed(1)}vw, 13.5rem)` };

  return (
    <div className="on-hill relative mt-auto text-hill-ink">
      <div className={`relative h-24 ${quest ? 'tall:h-32' : ''}`}>
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon fill="var(--hill)" points={`${line(1)} 100,101 0,101`} />
          {quest && (
            <g fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <polyline vectorEffect="non-scaling-stroke" stroke="var(--hill-soft)" strokeDasharray="1 11" points={line(summit)} />
              {reached > 0 && <polyline vectorEffect="non-scaling-stroke" stroke="var(--trail)" points={line(reached)} />}
            </g>
          )}
        </svg>
        {quest && (
          <ol aria-label="Steps">
            {shown.map((x, i) => {
              const current = x === next;
              return (
                <li key={x.id} className="absolute" style={at(place(i))}>
                  <label className="group absolute top-0 left-0 flex -translate-x-1/2 cursor-pointer flex-col items-center" style={label}>
                    <input type="checkbox" className="peer absolute size-8 cursor-pointer appearance-none rounded-full" style={{ top: -16 }} checked={x.done} onChange={() => void act(M.toggleStep(quest.id, x.id))} />
                    <span
                      aria-hidden
                      className={`pointer-events-none -mt-3.5 grid size-7 place-items-center rounded-full border-3 transition ${
                        x.done
                          ? 'border-trail bg-trail text-hill'
                          : current
                            ? 'border-trail bg-hill ring-6 ring-trail/25 group-hover:bg-trail'
                            : 'border-(--hill-soft) bg-hill group-hover:border-trail'
                      }`}
                    >
                      {x.done && <Check size={16} strokeWidth={3.5} />}
                    </span>
                    <span title={x.text} className={`mt-2 line-clamp-2 text-center text-[15px] leading-tight ${current ? 'font-bold' : 'text-(--hill-soft)'} ${x.done ? 'line-through decoration-1' : ''}`}>
                      {current ? (
                        <>
                          <span aria-hidden>You are here</span>
                          <span className="sr-only">{x.text}</span>
                        </>
                      ) : (
                        x.text
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
            <li className="absolute" style={at(place(shown.length))}>
              {next ? (
                <form
                  className="absolute top-0 -translate-x-1/2 text-center"
                  style={label}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act(M.addStep(quest.id, adding)).then((ok) => ok && setAdding(''));
                  }}
                >
                  <span aria-hidden className="mx-auto -mt-3 block size-6 rounded-full border-2 border-dashed border-(--hill-soft) bg-hill" />
                  <label htmlFor="add-step" className="mt-2 block text-[15px] leading-tight text-(--hill-soft)">
                    Add a step
                  </label>
                  <input
                    id="add-step"
                    value={adding}
                    onChange={(e) => setAdding(e.target.value)}
                    className="h-7 w-4/5 border-b-2 border-(--hill-soft) bg-transparent text-center text-[15px]"
                  />
                  {later > 0 && (
                    <button type="button" onClick={onMore} className="text-sm text-(--hill-soft) underline underline-offset-4">
                      {later} more
                    </button>
                  )}
                </form>
              ) : (
                // The page above asks for the step, so here it is only a place on the path.
                <span className="absolute top-0 -translate-x-1/2 text-center" style={label}>
                  <span aria-hidden className="mx-auto -mt-3.5 block size-7 rounded-full border-3 border-dashed border-trail bg-hill" />
                  <span className="mt-2 block text-[15px] font-bold">You are here</span>
                </span>
              )}
            </li>
          </ol>
        )}
        <div className="absolute" style={at(summit)}>
          <button
            type="button"
            disabled={!quest}
            onClick={() => quest && void finish(quest).then((ok) => !ok && say('Could not finish the quest'))}
            title={quest ? 'Finish this quest' : undefined}
            aria-label={quest ? 'Finish quest' : undefined}
            className="group absolute bottom-0 left-0 -mb-1 -ml-1.5 flex flex-col text-(--flag) disabled:cursor-default"
          >
            {/* The flag from the logo, planted on the summit. */}
            <svg width="54" height="62" viewBox="0 0 54 62" aria-hidden="true" className="origin-bottom-left transition group-enabled:group-hover:scale-110">
              <path stroke="var(--pole)" strokeWidth="4" strokeLinecap="round" d="M5 60V4" />
              <path fill="currentColor" d="M7 5c12-5 20 6 44 0l-9 14 9 14C27 39 19 28 7 33Z" />
            </svg>
          </button>
          {quest && (
            <span aria-hidden className="pointer-events-none absolute top-2 left-0 -translate-x-1/2 text-[15px] font-bold whitespace-nowrap">
              Finish
            </span>
          )}
        </div>
      </div>
      <div className={`bg-hill px-6 pb-5 lg:px-10 ${quest ? 'pt-12' : ''}`}>{children}</div>
    </div>
  );
};
