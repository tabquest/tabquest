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

const Page = ({ title, text, children }: { title: ReactNode; text: string; children: ReactNode }) => (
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

/** Save the first quest at the end so going back to edit it never creates a duplicate. */
export const WelcomeDialog = ({ onClose, onStartTour }: WelcomeDialogProps) => {
  const [page, setPage] = useState(0);
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const lastPage = page === PAGE_COUNT - 1;

  const finish = async (done: () => void) => {
    if (isSaving) return;
    setIsSaving(true);
    if (title.trim() && !(await bringToFront(createQuest({ title, step })))) {
      setIsSaving(false);
      return;
    }
    done();
  };
  const next = (event: SubmitEvent) => {
    event.preventDefault();
    if (lastPage) void finish(onClose);
    else setPage(page + 1);
  };
  return (
    <Dialog
      title="Welcome"
      hideHeader
      dimBackground={false}
      onClose={onClose}
      className="w-[min(35rem,calc(100vw-2rem))] border border-glass-edge"
    >
      <form onSubmit={next}>
        <div key={page} className="min-h-[22rem] animate-rise px-5 pt-6 sm:px-8 sm:pt-8">
          {page === 0 && (
            <Page
              title={
                <span className="flex items-center gap-2">
                  <img src="/images/summit.svg" alt="" className="size-10 shrink-0" />
                  Welcome to TabQuest
                </span>
              }
              text="Save your tabs and next step together as a quest. When you come back, Resume opens those tabs in one click."
            >
              <TabsToCard />
            </Page>
          )}
          {page === 1 && (
            <Page
              title="What are you working on?"
              text="Name your first quest, or leave it blank to start later."
            >
              <div className="grid gap-4">
                <Field label="Quest">
                  {(id) => (
                    <Input
                      id={id}
                      autoFocus
                      placeholder="e.g. Plan a trip to Kyoto"
                      required={Boolean(step.trim())}
                      pattern=".*\S.*"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                    />
                  )}
                </Field>
                <Field label="Next step">
                  {(id) => (
                    <Input
                      id={id}
                      placeholder="e.g. Compare train tickets"
                      value={step}
                      onChange={(event) => setStep(event.target.value)}
                    />
                  )}
                </Field>
              </div>
            </Page>
          )}
          {page === 2 && (
            <Page title="Pick a theme" text="You can change the colours, fonts and layout in Customise.">
              <ThemePicker withCustom={false} />
            </Page>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-5 pt-5 pb-6 sm:px-8 sm:pb-8">
          <Dots count={PAGE_COUNT} current={page} />
          <span className="flex-1" />
          <Button variant="ghost" disabled={isSaving} onClick={page ? () => setPage(page - 1) : onClose}>
            {page ? 'Back' : 'Skip'}
          </Button>
          {lastPage && (
            <Button disabled={isSaving} onClick={() => void finish(onStartTour)}>
              Show me around
            </Button>
          )}
          <Button type="submit" variant="default" disabled={isSaving}>
            {lastPage ? 'Finish setup' : 'Next'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
