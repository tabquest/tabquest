import { Button } from '@tabquest/ui/button';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { TourPlace, TourStop } from '@/domain/tour';
import { showToast } from '@/ui/toastStore';

const MARGIN = 8;
const GAP = 16;
const CARD_WIDTH = 350;
/** Enough for the longest text of the tour. */
const CARD_HEIGHT = 230;

interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}

const findSpot = (target: string): Spot | null => {
  const element = document.querySelector(`[data-tour="${target}"]`);
  if (!element?.checkVisibility()) return null;
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left: left - MARGIN, top: top - MARGIN, width: width + MARGIN * 2, height: height + MARGIN * 2 };
};

const isSameSpot = (a: Spot | null, b: Spot | null) => JSON.stringify(a) === JSON.stringify(b);

/** A stop that points at something hidden is left out. What a stop opens itself is not there yet, so it stays. */
const canBeShown = ({ target, opens }: TourStop) =>
  !target || opens !== undefined || findSpot(target) !== null;

const clamp = (value: number, size: number, room: number) =>
  Math.max(GAP, Math.min(value, room - size - GAP));

/** Beside a tall spot, else below it, else above it. */
const placeCard = (spot: Spot | null) => {
  if (!spot) return { left: (innerWidth - CARD_WIDTH) / 2, top: (innerHeight - CARD_HEIGHT) / 2 };
  const { left, top, width, height } = spot;
  const isTall = height > CARD_HEIGHT;
  const right = left + width + GAP;
  const beside = clamp(top, CARD_HEIGHT, innerHeight);
  if (isTall && right + CARD_WIDTH + GAP < innerWidth) return { left: right, top: beside };
  if (isTall && left - GAP - CARD_WIDTH > 0) return { left: left - GAP - CARD_WIDTH, top: beside };
  // No room beside it: the lower right corner of a window is usually empty.
  if (isTall && height > innerHeight / 2)
    return { left: left + width - CARD_WIDTH - GAP, top: beside + height - CARD_HEIGHT - GAP * 2 };
  const below = top + height + GAP;
  const fitsBelow = below + CARD_HEIGHT < innerHeight;
  return {
    left: clamp(left, CARD_WIDTH, innerWidth),
    top: clamp(fitsBelow ? below : top - GAP - CARD_HEIGHT, CARD_HEIGHT, innerHeight),
  };
};

/** Follows the target while it slides in, scrolls or changes size. */
const useSpot = (target: string | undefined): Spot | null => {
  const [spot, setSpot] = useState<Spot | null>(null);
  useEffect(() => {
    if (!target) return setSpot(null);
    let frame = 0;
    let hasScrolled = false;
    const follow = () => {
      const next = findSpot(target);
      if (next && !hasScrolled) {
        document.querySelector(`[data-tour="${target}"]`)?.scrollIntoView({ block: 'nearest' });
        hasScrolled = true;
      }
      if (next) setSpot((last) => (isSameSpot(last, next) ? last : next));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return spot;
};

interface TourProgressProps {
  stops: readonly TourStop[];
  index: number;
  onJump: (index: number) => void;
}

/** One bar per chapter. Clicking a bar skips to it, so nobody has to sit through the rest. */
const TourProgress = ({ stops, index, onJump }: TourProgressProps) => {
  const chapters = [...new Set(stops.map((stop) => stop.chapter))];
  return (
    <div className="-mt-2 mb-2 flex gap-1.5">
      {chapters.map((chapter) => {
        const first = stops.findIndex((stop) => stop.chapter === chapter);
        const count = stops.filter((stop) => stop.chapter === chapter).length;
        const share = Math.min(1, Math.max(0, (index + 1 - first) / count));
        return (
          <button
            key={chapter}
            type="button"
            aria-label={`Go to ${chapter}`}
            title={chapter}
            className="group flex-1 rounded-sm py-2.5"
            onClick={() => onJump(first)}
          >
            <span className="block h-1 overflow-hidden rounded-full bg-input/40 group-hover:bg-input">
              <span
                className="block h-full rounded-full bg-brand transition-[width] duration-300"
                style={{ width: `${share * 100}%` }}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
};

export interface GuidedTourProps {
  stops: readonly TourStop[];
  /** Opens what a stop needs on screen, or closes everything for `undefined`. */
  onShow: (place: TourPlace | undefined) => void;
  onClose: () => void;
}

/** Lights up one part of TabQuest at a time. Arrow keys and Escape work too. */
export const GuidedTour = ({ stops, onShow, onClose }: GuidedTourProps) => {
  const [shown] = useState(() => stops.filter(canBeShown));
  const [index, setIndex] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const stop = shown[index];
  const spot = useSpot(stop?.target);
  const isLast = index === shown.length - 1;
  const place = stop?.opens;

  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new stop opens something.
  useEffect(() => onShow(place), [place]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each stop puts the keyboard back on Next.
  useEffect(() => nextRef.current?.focus(), [index]);

  const isEmpty = shown.length === 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: decided once, when the tour opens.
  useEffect(() => {
    if (!isEmpty) return;
    showToast('Those cards are hidden. Turn them on in Customise.');
    onClose();
  }, [isEmpty]);

  if (!stop) return null;
  const forward = () => (isLast ? onClose() : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
    if (event.key === 'ArrowRight') forward();
    if (event.key === 'ArrowLeft') back();
  };
  return (
    <div className="fixed inset-0 z-60">
      {spot ? (
        <div
          className="absolute rounded-xl shadow-[0_0_0_200vmax_rgb(5_7_13/0.6)] ring-2 ring-white/70 transition-all duration-300 ease-out"
          style={spot}
        />
      ) : (
        <div className="absolute inset-0 bg-[#05070d]/60" />
      )}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        onKeyDown={onKeyDown}
        className="absolute flex flex-col rounded-xl bg-popover p-5 text-foreground shadow-lift transition-all duration-300 ease-out"
        style={{ ...placeCard(spot), width: CARD_WIDTH, minHeight: CARD_HEIGHT }}
      >
        <TourProgress stops={shown} index={index} onJump={setIndex} />
        <p className="text-sm text-muted-foreground">
          {stop.chapter}, {index + 1} of {shown.length}
        </p>
        <h2 id="tour-title" className="mt-1 text-lg font-semibold tracking-tight">
          {stop.title}
        </h2>
        <p className="mt-1.5 mb-5 text-muted-foreground">{stop.text}</p>
        <div className="mt-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" className="mr-auto -ml-3" onClick={onClose}>
            End tour
          </Button>
          {index > 0 && (
            <Button variant="ghost" size="sm" onClick={back}>
              Back
            </Button>
          )}
          <Button ref={nextRef} variant="default" size="sm" onClick={forward}>
            {isLast ? 'Done' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  );
};
