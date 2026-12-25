import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { db, useDb } from '../../storage';
import type { Quest } from '../../storage/schema';
import { Button, IconButton, Input } from '../../ui/kit';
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
  // The page's clock can lag the button by up to a second.
  const left = Math.min(M.FOCUS_MINUTES * 60, Math.max(0, Math.ceil((focus.endsAt - now) / 1000)));
  return (
    <>
      <Button className="min-h-12" onClick={() => void act(M.stopFocus())} title={left ? 'Stop focus' : 'Clear'}>
        <span className="tabular-nums">{left ? `Stop ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Focus done'}</span>
      </Button>
      {left > 0 && <span className="text-[15px] text-soft">The toolbar icon shows ✓ when time is up.</span>}
    </>
  );
};

/** Asked when nothing is left to do, so the page never has to invent a step. */
const AskStep = ({ quest }: { quest: Quest }) => {
  const [text, setText] = useState('');
  return (
    <form
      className="flex min-w-72 flex-1 gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void act(M.addStep(quest.id, text));
      }}
    >
      <Input aria-label="Next step" className="min-h-12" value={text} onChange={(e) => setText(e.target.value)} placeholder="The smallest thing you can do" required />
      <Button type="submit" className="min-h-12">
        Add
      </Button>
    </form>
  );
};

/** What you were doing and the one button that takes you back to it. */
export const QuestHero = ({ quest, onEdit, onSaveTabs }: { quest: Quest; onEdit: () => void; onSaveTabs: () => void }) => {
  const next = M.nextStep(quest);
  return (
    <section aria-label="Current quest">
      <div className="flex items-center gap-1">
        <p className="line-clamp-1 text-lg font-semibold text-soft">{quest.title}</p>
        <IconButton label="Edit quest" onClick={onEdit}>
          <Pencil size={16} />
        </IconButton>
      </div>
      <h1 className="mt-1 mb-5 line-clamp-3 text-4xl leading-[1.08] font-extrabold text-balance tall:text-5xl">
        {next?.text ?? (quest.steps.length ? 'All steps done. Raise the flag, or go on?' : 'What is the next step?')}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        {!next && <AskStep quest={quest} />}
        {quest.tabs.length > 0 ? (
          <Button look="main" className="min-h-12 px-6 text-lg" onClick={() => void attempt(resume(db, quest))}>
            Resume {quest.tabs.length} {quest.tabs.length === 1 ? 'tab' : 'tabs'}
          </Button>
        ) : (
          <Button look="main" className="min-h-12 px-6 text-lg" onClick={onSaveTabs}>
            Save open tabs here
          </Button>
        )}
        {next && <Focus quest={quest} />}
      </div>
      {quest.note && <p className="mt-4 line-clamp-2 max-w-[60ch] text-soft">{quest.note}</p>}
    </section>
  );
};
