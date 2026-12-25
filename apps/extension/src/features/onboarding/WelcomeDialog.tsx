import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input } from '@tabquest/ui/input';
import { cn } from '@tabquest/ui/lib/cn';
import { type ReactNode, type SubmitEvent, useState } from 'react';
import { bringToFront } from '@/actions/questActions';
import { createQuest } from '@/domain/quests';
import { ScenePicker } from '@/features/settings/ScenePicker';
import { Dialog } from '@/ui/Dialog';
import { TabsToCard } from './TabsToCard';

const Page = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <>
    <h2 className="text-[1.9rem] leading-[1.12] font-medium tracking-[-0.03em] text-balance">{title}</h2>
    <p className="mt-2 mb-6 text-[1.0625rem] text-muted-foreground">{text}</p>
    {children}
  </>
);

const Dots = ({ count, current }: { count: number; current: number }) => (
  <p className="flex items-center gap-1.5">
    <span className="sr-only">
      Step {current + 1} of {count}
    </span>
    {Array.from({ length: count }, (_, index) => (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: the dots never move.
        key={index}
        aria-hidden
        className={cn(
          'h-1.5 rounded-full transition-all duration-400 ease-spring',
          index === current ? 'w-6 bg-foreground' : 'w-1.5 bg-foreground/30',
        )}
      />
    ))}
  </p>
);

const PAGE_COUNT = 3;

export interface WelcomeDialogProps {
  onClose: () => void;
  onStartTour: () => void;
}

/** Three short pages for a new person. The second one makes their real first quest. */
export const WelcomeDialog = ({ onClose, onStartTour }: WelcomeDialogProps) => {
  const [page, setPage] = useState(0);
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');

  const next = async (event: SubmitEvent) => {
    event.preventDefault();
    if (page < PAGE_COUNT - 1) return setPage(page + 1);
    // Saved at the end, so going back and changing the words never makes two.
    if (title.trim() && !(await bringToFront(createQuest({ title, step })))) return;
    onStartTour();
  };
  return (
    <Dialog
      title="Welcome to TabQuest"
      hideHeader
      onClose={onClose}
      className="w-[min(35rem,calc(100vw-2rem))]"
    >
      <form onSubmit={(event) => void next(event)}>
        <div key={page} className="min-h-[22rem] animate-rise px-9 pt-9">
          {page === 0 && (
            <Page
              title="Close your tabs. Keep your place."
              text="TabQuest keeps the tabs you are working with on one card, next to what you do next. One click brings them back."
            >
              <TabsToCard />
            </Page>
          )}
          {page === 1 && (
            <Page
              title="What are you in the middle of?"
              text="We call it a quest: anything you want to finish. You can also leave this empty."
            >
              <div className="grid gap-4">
                <Field label="Quest">
                  {(id) => (
                    <Input
                      id={id}
                      autoFocus
                      placeholder="Send the client proposal"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                    />
                  )}
                </Field>
                <Field label="Next step">
                  {(id) => (
                    <Input
                      id={id}
                      placeholder="Add the pricing table"
                      value={step}
                      onChange={(event) => setStep(event.target.value)}
                    />
                  )}
                </Field>
              </div>
            </Page>
          )}
          {page === 2 && (
            <Page title="Pick your light" text="Auto follows the time of day. You can change it in Settings.">
              <ScenePicker />
            </Page>
          )}
        </div>
        <div className="flex items-center gap-2 px-9 pt-4 pb-8">
          <Dots count={PAGE_COUNT} current={page} />
          <span className="flex-1" />
          <Button variant="ghost" onClick={page ? () => setPage(page - 1) : onClose}>
            {page ? 'Back' : 'Skip'}
          </Button>
          <Button type="submit" variant="default">
            {page === PAGE_COUNT - 1 ? 'Show me around' : 'Next'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
