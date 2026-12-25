import { Pencil } from 'lucide-react';
import { db, useDb } from '../../storage';
import type { Quest } from '../../storage/schema';
import { Button, IconButton } from '../../ui/kit';
import { act, attempt } from '../../ui/toast';
import { useNow } from '../../ui/useNow';
import * as M from '../quests/model';
import { resume } from '../quests/tabs';

const Focus = ({ quest }: { quest: Quest }) => {
  const { focus } = useDb();
  const now = useNow('second').getTime();
  if (focus?.questId !== quest.id)
    return (
      <Button className="min-h-12" onClick={() => void act(M.startFocus(quest.id))}>
        Focus {M.FOCUS_MINUTES} min
      </Button>
    );
  const left = Math.max(0, Math.ceil((focus.endsAt - now) / 1000));
  return (
    <Button className="min-h-12" onClick={() => void act(M.stopFocus())} title={left ? 'Stop focus' : 'Clear'}>
      <span className="tabular-nums">{left ? `Stop ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Focus done'}</span>
    </Button>
  );
};

/** What you were doing and the one button that takes you back to it. */
export const QuestHero = ({ quest, onEdit }: { quest: Quest; onEdit: () => void }) => {
  const next = M.nextStep(quest);
  return (
    <section aria-label="Current quest">
      <div className="flex items-center gap-1">
        <p className="line-clamp-1 text-lg font-semibold text-soft">{quest.title}</p>
        <IconButton label="Edit quest" onClick={onEdit}>
          <Pencil size={16} />
        </IconButton>
      </div>
      <h1 className="mt-1 mb-5 line-clamp-3 text-4xl leading-[1.08] font-extrabold text-balance tall:text-5xl">{next?.text ?? 'What is the next step?'}</h1>
      <div className="flex flex-wrap items-center gap-2">
        {quest.tabs.length > 0 && (
          <Button look="main" className="min-h-12 px-6 text-lg" onClick={() => void attempt(resume(db, quest))}>
            Resume {quest.tabs.length} {quest.tabs.length === 1 ? 'tab' : 'tabs'}
          </Button>
        )}
        <Focus quest={quest} />
      </div>
      {quest.note && <p className="mt-4 line-clamp-2 max-w-[60ch] text-soft">{quest.note}</p>}
    </section>
  );
};
