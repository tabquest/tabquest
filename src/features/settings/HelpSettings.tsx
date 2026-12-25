import type { ReactNode } from 'react';
import { usageSummary } from '@/domain/usageSummary';
import { appVersion } from '@/platform/browser';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { attempt } from '@/ui/toastStore';
import { SettingsSection } from './SettingsSection';

const STORE_URL = {
  chrome:
    'https://chromewebstore.google.com/detail/tabquest-new-tab-for-prod/ccghcponodnglklmafecngphpilfijpd/reviews',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/tabquest-new-tab-for-pr/hjholpkdddnhaimhjmcfllmfmcihnhdb',
  firefox: 'https://addons.mozilla.org/firefox/addon/tabquest-productivity-tool/',
}[__BROWSER__];

const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 text-[15px] font-semibold hover:bg-well"
  >
    {children}
  </a>
);

export const HelpSettings = () => {
  const state = useAppState();
  const copyUsage = () =>
    attempt(
      navigator.clipboard.writeText(usageSummary(state, appVersion())),
      'Copied. It holds counts only, no names or addresses.',
    );
  return (
    <SettingsSection title="Help TabQuest">
      <p className="mb-3 text-soft">TabQuest does not track you, so it only knows what you tell it.</p>
      <div className="flex flex-wrap gap-2">
        <ExternalLink href="https://github.com/tabquest/tabquest/issues/new">Report a problem</ExternalLink>
        <ExternalLink href={STORE_URL}>Rate TabQuest</ExternalLink>
        <Button onClick={() => void copyUsage()}>Copy my usage counts</Button>
      </div>
    </SettingsSection>
  );
};
