import { Tabs, TabsContent, TabsList, TabsTrigger } from '@tabquest/ui/tabs';
import { Database, LifeBuoy, Link2, SlidersHorizontal } from 'lucide-react';
import type { TourStop } from '@/domain/tour';
import { Dialog } from '@/ui/Dialog';
import { DataSettings } from './DataSettings';
import { GeneralSettings } from './GeneralSettings';
import { HelpSettings } from './HelpSettings';
import { ProfileSettings } from './ProfileSettings';

const SECTIONS = [
  { id: 'general', name: 'General', Icon: SlidersHorizontal },
  { id: 'links', name: 'My links', Icon: Link2 },
  { id: 'data', name: 'Your data', Icon: Database },
  { id: 'help', name: 'Help', Icon: LifeBuoy },
] as const;
export type SettingsTab = (typeof SECTIONS)[number]['id'];

export interface SettingsDialogProps {
  startTab?: SettingsTab | undefined;
  onClose: () => void;
  onStartTour: (stops?: readonly TourStop[]) => void;
}

/** One short page per topic, so nobody scrolls past what they do not need. */
export const SettingsDialog = ({ startTab = 'general', onClose, onStartTour }: SettingsDialogProps) => (
  <Dialog
    title="Settings"
    onClose={onClose}
    closesOutside
    data-tour="settings"
    className="h-[min(35rem,88vh)] w-[min(49rem,calc(100vw-2rem))]"
  >
    <Tabs
      defaultValue={startTab}
      orientation="vertical"
      className="grid grid-cols-1 gap-4 md:grid-cols-[168px_minmax(0,1fr)] md:gap-8"
    >
      <TabsList className="content-start max-md:grid max-md:grid-cols-2 md:-ml-4 md:flex-col">
        {SECTIONS.map(({ id, name, Icon }) => (
          <TabsTrigger key={id} value={id}>
            <Icon size={18} /> {name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="general">
        <GeneralSettings />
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
