import { Button, buttonVariants } from '@tabquest/ui/button';
import type { ReactNode } from 'react';
import { usageSummary } from '@/domain/usageSummary';
import { appVersion } from '@/platform/browser';
import { env } from '@/platform/env';
import { useAppState } from '@/storage/useAppState';
import { attempt } from '@/ui/toastStore';
import { ActionRow } from './ActionRow';

const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className={buttonVariants({ size: 'sm' })}>
    {children}
  </a>
);

export const HelpSettings = ({ onStartTour }: { onStartTour: () => void }) => {
  const state = useAppState();
  const copyUsage = () =>
    attempt(
      navigator.clipboard.writeText(usageSummary(state, appVersion())),
      'Copied. It holds counts only, no names or addresses.',
    );
  return (
    <>
      <ActionRow title="How the page works" hint="Four stops, under a minute.">
        <Button size="sm" onClick={onStartTour}>
          Show me around
        </Button>
      </ActionRow>
      <ActionRow title="Something wrong?">
        <ExternalLink href={`${env.repositoryUrl}/issues/new`}>Report a problem</ExternalLink>
      </ActionRow>
      <ActionRow title="Enjoying it?" hint="A review helps other people find TabQuest.">
        <ExternalLink href={env.storeUrl}>Rate TabQuest</ExternalLink>
      </ActionRow>
      <ActionRow
        title="Usage counts"
        hint="TabQuest does not track you. Copy these if you want to share them."
      >
        <Button size="sm" onClick={() => void copyUsage()}>
          Copy counts
        </Button>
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
