import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input } from '@tabquest/ui/input';
import { cn } from '@tabquest/ui/lib/cn';
import { type ReactNode, type SubmitEvent, useState } from 'react';
import { bringToFront } from '@/actions/questActions';
import { createQuest } from '@/domain/quests';
import { ThemePicker } from '@/features/settings/ThemePicker';
import { Dialog } from '@/ui/Dialog';
import { TabsToCard } from './TabsToCard';

const Page = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <>
    <h2 className="text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.02em] text-balance">{title}</h2>
    <p className="mt-2 mb-6 text-muted-foreground">{text}</p>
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

/** Three short pages for a new person. The second one makes their first quest. */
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
    <Dialog title="Welcome" hideHeader onClose={onClose} className="w-[min(35rem,calc(100vw-2rem))]">
      <form onSubmit={(event) => void next(event)}>
        <div key={page} className="min-h-[22rem] animate-rise px-9 pt-9">
          {page === 0 && (
            <Page
              title="Welcome to TabQuest"
              text="Save the tabs of something you are working on, close them, and open them again with one click."
            >
              <TabsToCard />
            </Page>
          )}
          {page === 1 && (
            <Page title="What are you working on?" text="Your first quest. You can also skip this.">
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
            <Page
              title="Pick a theme"
              text="Colours, fonts and layout can all be changed later in Customise."
            >
              <ThemePicker withCustom={false} />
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
