import { Tabs, TabsContent, TabsList, TabsTrigger } from '@tabquest/ui/tabs';
import { Database, LayoutPanelTop, LifeBuoy, Link2, SunMedium } from 'lucide-react';
import { Dialog } from '@/ui/Dialog';
import { DataSettings } from './DataSettings';
import { HelpSettings } from './HelpSettings';
import { LookSettings } from './LookSettings';
import { PageSettings } from './PageSettings';
import { ProfileSettings } from './ProfileSettings';

const SECTIONS = [
  { id: 'look', name: 'Look', Icon: SunMedium },
  { id: 'page', name: 'Page', Icon: LayoutPanelTop },
  { id: 'links', name: 'My links', Icon: Link2 },
  { id: 'data', name: 'Your data', Icon: Database },
  { id: 'help', name: 'Help', Icon: LifeBuoy },
];

export interface SettingsDialogProps {
  onClose: () => void;
  onStartTour: () => void;
}

/** One short page per topic, so nobody scrolls past what they do not need. */
export const SettingsDialog = ({ onClose, onStartTour }: SettingsDialogProps) => (
  <Dialog
    title="Settings"
    onClose={onClose}
    closesOutside
    className="h-[min(35rem,88vh)] w-[min(49rem,calc(100vw-2rem))]"
  >
    <Tabs defaultValue="look" orientation="vertical" className="grid gap-8 sm:grid-cols-[168px_1fr]">
      <TabsList className="-ml-4 flex-wrap content-start sm:flex-col">
        {SECTIONS.map(({ id, name, Icon }) => (
          <TabsTrigger key={id} value={id}>
            <Icon size={18} /> {name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="look">
        <LookSettings />
      </TabsContent>
      <TabsContent value="page">
        <PageSettings />
      </TabsContent>
      <TabsContent value="links">
        <ProfileSettings />
      </TabsContent>
      <TabsContent value="data">
        <DataSettings />
      </TabsContent>
      <TabsContent value="help">
        <HelpSettings onStartTour={onStartTour} />
      </TabsContent>
    </Tabs>
  </Dialog>
);
