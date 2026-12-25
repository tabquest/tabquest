import { finishWithUndo } from '@/actions/questActions';
import type { Quest } from '@/storage/records';

/** The flag from the logo, planted on the summit. Raising it finishes the quest. */
export const SummitFlag = ({ quest }: { quest: Quest | undefined }) => (
  <>
    <button
      type="button"
      disabled={!quest}
      onClick={() => quest && void finishWithUndo(quest)}
      title={quest && 'Finish this quest'}
      aria-label={quest && 'Finish quest'}
      className="group absolute bottom-0 left-0 -mb-1 -ml-1.5 flex flex-col text-(--flag) disabled:cursor-default"
    >
      <svg
        width="54"
        height="62"
        viewBox="0 0 54 62"
        aria-hidden="true"
        className="origin-bottom-left transition group-enabled:group-hover:scale-110"
      >
        <path stroke="var(--pole)" strokeWidth="4" strokeLinecap="round" d="M5 60V4" />
        <path fill="currentColor" d="M7 5c12-5 20 6 44 0l-9 14 9 14C27 39 19 28 7 33Z" />
      </svg>
    </button>
    {quest && (
      <span
        aria-hidden
        className="pointer-events-none absolute top-2 left-0 -translate-x-1/2 text-[15px] font-bold whitespace-nowrap"
      >
        Finish
      </span>
    )}
  </>
);
