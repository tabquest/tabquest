import { Button } from '@tabquest/ui/button';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

/** Placeholder: proves the website and the extension share one design system. */
const container = document.getElementById('root');
if (container)
  createRoot(container).render(
    <StrictMode>
      <main className="grid min-h-screen place-content-center gap-6 p-8">
        <h1 className="text-5xl font-medium tracking-tight">TabQuest</h1>
        <Button variant="default" size="lg">
          The website comes after 2.0
        </Button>
      </main>
    </StrictMode>,
  );
