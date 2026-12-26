import { Button } from '@tabquest/ui/button';
import { useEffect, useState } from 'react';
import { canSeeAllTabs, getActiveTab, getWindowTabs, type OpenTab } from '@/actions/tabActions';
import { SaveTabsForm } from '@/features/quests/SaveTabsForm';
import { askPermission } from '@/platform/browser';
import { Toasts } from '@/ui/Toasts';

export const PopupPage = () => {
  const [tabs, setTabs] = useState<OpenTab[] | null>(null);
  const [isWholeWindow, setIsWholeWindow] = useState(false);
  useEffect(() => {
    void getActiveTab().then((tab) => setTabs(tab ? [tab] : []));
  }, []);

  const chooseWholeWindow = async () => {
    // Ask first, straight from the click. The browser refuses after an await.
    if (!(await askPermission('tabs')) && !(await canSeeAllTabs())) return;
    setTabs(await getWindowTabs());
    setIsWholeWindow(true);
  };

  if (!tabs) return null;
  return (
    <main className="bg-popover p-5">
      <h1 className="mb-3 text-lg font-semibold">{isWholeWindow ? 'Save this window' : 'Save this tab'}</h1>
      {tabs.length ? (
        <SaveTabsForm key={String(isWholeWindow)} tabs={tabs} onDone={() => window.close()} />
      ) : (
        <p className="mb-3 text-muted-foreground">This page cannot be saved. Open a website and try again.</p>
      )}
      {!isWholeWindow && (
        <div className="mt-3">
          <Button variant="ghost" onClick={() => void chooseWholeWindow()} className="w-full">
            Save every tab in this window
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Your browser will ask about “browsing history”. TabQuest only sees which tabs are open.
          </p>
        </div>
      )}
      <Toasts />
    </main>
  );
};
