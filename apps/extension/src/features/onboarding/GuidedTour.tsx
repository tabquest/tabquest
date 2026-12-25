import { Button } from '@tabquest/ui/button';
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';

/** `target` matches a `data-tour` attribute on the page. */
const STOPS = [
  {
    target: 'focus',
    title: 'This is your next step',
    text: 'The card always shows one thing to do. Tick it and the next step comes up from underneath.',
  },
  {
    target: 'save',
    title: 'Too many tabs? Save them',
    text: 'They go into your quest and close. Resume, on the card, opens them again.',
  },
  {
    target: 'day',
    title: 'Small things live here',
    text: 'Type “Pay rent friday 9am” and TabQuest reminds you. Pick a day to plan it. Q jumps here.',
  },
  {
    target: 'library',
    title: 'Everything else is in Library',
    text: 'Bookmarks, notes, lists and every quest. Press / to search all of it from anywhere.',
  },
];

const MARGIN = 10;
const CARD_WIDTH = 340;
/** Enough for the tallest text above. */
const CARD_HEIGHT = 210;

interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}

const findSpot = (target: string): Spot | null => {
  const element = document.querySelector(`[data-tour="${target}"]`);
  if (!element) return null;
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left: left - MARGIN, top: top - MARGIN, width: width + MARGIN * 2, height: height + MARGIN * 2 };
};

/** Beside a tall spot, else below it, else above it. Always inside the window. */
const placeCard = ({ left, top, width, height }: Spot) => {
  const gap = 16;
  const clamp = (value: number, size: number, room: number) =>
    Math.max(gap, Math.min(value, room - size - gap));
  const isTall = height > CARD_HEIGHT;
  const right = left + width + gap;
  if (isTall && right + CARD_WIDTH < innerWidth)
    return { left: right, top: clamp(top, CARD_HEIGHT, innerHeight) };
  if (isTall && left - gap - CARD_WIDTH > 0)
    return { left: left - gap - CARD_WIDTH, top: clamp(top, CARD_HEIGHT, innerHeight) };
  const below = top + height + gap;
  const above = top - gap - CARD_HEIGHT;
  return {
    left: clamp(left, CARD_WIDTH, innerWidth),
    top: clamp(below + CARD_HEIGHT < innerHeight ? below : above, CARD_HEIGHT, innerHeight),
  };
};

/** Lights up one part of the page at a time. Arrows and Escape work too. */
export const GuidedTour = ({ onClose }: { onClose: () => void }) => {
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const stop = STOPS[index];
  const isLast = index === STOPS.length - 1;

  useLayoutEffect(() => {
    if (!stop) return;
    const measure = () => setSpot(findSpot(stop.target));
    document.querySelector(`[data-tour="${stop.target}"]`)?.scrollIntoView({ block: 'nearest' });
    measure();
    addEventListener('resize', measure);
    addEventListener('scroll', measure);
    return () => {
      removeEventListener('resize', measure);
      removeEventListener('scroll', measure);
    };
  }, [stop]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each stop puts the keyboard back on Next.
  useEffect(() => nextRef.current?.focus(), [index]);

  if (!stop || !spot) return null;
  const forward = () => (isLast ? onClose() : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
    if (event.key === 'ArrowRight') forward();
    if (event.key === 'ArrowLeft') back();
  };
  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute rounded-2xl shadow-[0_0_0_200vmax_rgb(5_7_13/0.62)] transition-all duration-500 ease-out"
        style={spot}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        onKeyDown={onKeyDown}
        className="absolute flex flex-col rounded-xl bg-popover p-6 text-foreground shadow-lift transition-all duration-500 ease-out"
        style={{ ...placeCard(spot), width: CARD_WIDTH, minHeight: CARD_HEIGHT }}
      >
        <h2 id="tour-title" className="text-xl font-medium tracking-tight">
          {stop.title}
        </h2>
        <p className="mt-2 mb-5 text-muted-foreground">{stop.text}</p>
        <div className="mt-auto -mb-1 flex items-center gap-1">
          <span className="flex-1 text-[0.9375rem] text-muted-foreground tabular-nums">
            {index + 1} of {STOPS.length}
          </span>
          <Button variant="ghost" size="sm" onClick={index ? back : onClose}>
            {index ? 'Back' : 'Skip'}
          </Button>
          <Button ref={nextRef} variant="default" size="sm" onClick={forward}>
            {isLast ? 'Done' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  );
};
