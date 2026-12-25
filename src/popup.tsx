import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ParkForm } from './features/quests/ParkForm';
import { canSeeAllTabs, currentTab, windowTabs, type OpenTab } from './features/quests/tabs';
import { applyScene } from './features/settings/scene';
import { askPermission } from './platform/browser';
import { db } from './storage';
import { start } from './start';
import { Button } from './ui/kit';
import { ErrorBoundary, Recovery } from './ui/ErrorBoundary';
import { Toasts } from './ui/toast';

const Popup = () => {
  const [tabs, setTabs] = useState<OpenTab[] | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => void currentTab().then((t) => setTabs(t ? [t] : [])), []);

  const everyTab = async () => {
    // Ask first, straight from the click. The browser refuses after an await.
    if (!(await askPermission('tabs')) && !(await canSeeAllTabs())) return;
    setTabs(await windowTabs());
    setAll(true);
  };

  if (!tabs) return null;
  return (
    <main className="bg-card p-5">
      <h1 className="mb-3 text-lg font-extrabold">{all ? 'Save this window' : 'Save this tab'}</h1>
      {tabs.length ? (
        <ParkForm key={String(all)} tabs={tabs} onDone={() => window.close()} />
      ) : (
        <p className="mb-3 text-soft">This page cannot be saved. Open a website and try again.</p>
      )}
      {!all && (
        <div className="mt-3 border-t border-line pt-3">
          <Button look="quiet" onClick={() => void everyTab()} className="w-full">
            Save every tab in this window
          </Button>
          <p className="text-center text-sm text-soft">Your browser will ask about “browsing history”. TabQuest only sees which tabs are open.</p>
        </div>
      )}
      <Toasts />
    </main>
  );
};

const root = createRoot(document.getElementById('root')!);
try {
  await start();
  const { scene, accent } = db.getState().settings;
  applyScene(scene, new Date().getHours(), accent);
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <Popup />
      </ErrorBoundary>
    </StrictMode>,
  );
} catch (e) {
  root.render(<Recovery error={e as Error} />);
}
