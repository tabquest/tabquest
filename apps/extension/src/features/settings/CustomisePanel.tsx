import { Button } from '@tabquest/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@tabquest/ui/tabs';
import { useState } from 'react';
import { updateSettings } from '@/actions/applyChange';
import { DEFAULT_SETTINGS } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Dialog } from '@/ui/Dialog';
import { showToast } from '@/ui/toastStore';
import { PageTab } from './PageTab';
import { StyleTab } from './StyleTab';
import { ThemeTab } from './ThemeTab';

export type CustomiseTab = 'theme' | 'style' | 'page';

export interface CustomisePanelProps {
  startTab?: CustomiseTab | undefined;
  onClose: () => void;
}

/** Every choice of taste in one place, beside the page so each change is seen at once. */
export const CustomisePanel = ({ startTab = 'theme', onClose }: CustomisePanelProps) => {
  const { settings } = useAppState();
  const [tab, setTab] = useState<string>(startTab);
  const reset = async () => {
    const { scene, accent, look, showProgress } = settings;
    const { scene: s, accent: a, look: l, showProgress: p } = DEFAULT_SETTINGS;
    if (await updateSettings({ scene: s, accent: a, look: l, showProgress: p }))
      showToast(
        'Back to the original look',
        () => void updateSettings({ scene, accent, look, showProgress }),
      );
  };
  return (
    <Dialog
      title="Customise"
      look="panel"
      onClose={onClose}
      data-tour="customise"
      actions={
        <Button variant="ghost" size="sm" onClick={() => void reset()}>
          Reset
        </Button>
      }
    >
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-5 -ml-3">
          <TabsTrigger value="theme">Theme</TabsTrigger>
          <TabsTrigger value="style">Style</TabsTrigger>
          <TabsTrigger value="page">Page</TabsTrigger>
        </TabsList>
        <TabsContent value="theme">
          <ThemeTab />
        </TabsContent>
        <TabsContent value="style">
          <StyleTab />
        </TabsContent>
        <TabsContent value="page">
          <PageTab />
        </TabsContent>
      </Tabs>
    </Dialog>
  );
};
