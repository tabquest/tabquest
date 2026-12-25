import { Button, buttonVariants } from '@tabquest/ui/button';
import type { ReactNode } from 'react';
import { CHAPTERS, chapterStops, type TourStop } from '@/domain/tour';
import { appVersion } from '@/platform/browser';
import { env } from '@/platform/env';
import { ActionRow } from './ActionRow';

const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className={buttonVariants({ size: 'sm' })}>
    {children}
  </a>
);

export const HelpSettings = ({ onStartTour }: { onStartTour: (stops?: readonly TourStop[]) => void }) => {
  return (
    <>
      <ActionRow title="Tour" hint="Everything TabQuest does, or one part of it.">
        <Button size="sm" onClick={() => onStartTour()}>
          Start the tour
        </Button>
      </ActionRow>
      <div className="mb-3 flex flex-wrap gap-2">
        {CHAPTERS.map((chapter) => (
          <Button key={chapter} size="sm" onClick={() => onStartTour(chapterStops(chapter))}>
            {chapter}
          </Button>
        ))}
      </div>
      <ActionRow title="Something wrong?">
        <ExternalLink href={`${env.repositoryUrl}/issues/new`}>Report a problem</ExternalLink>
      </ActionRow>
      <ActionRow title="Enjoying it?" hint="A review helps other people find TabQuest.">
        <ExternalLink href={env.storeUrl}>Rate TabQuest</ExternalLink>
      </ActionRow>
      <p className="mt-4 text-[0.9375rem] text-muted-foreground">
        TabQuest {appVersion()}.{' '}
        <a className="underline underline-offset-4" href={env.repositoryUrl} target="_blank" rel="noreferrer">
          Open source on GitHub
        </a>
      </p>
    </>
  );
};
