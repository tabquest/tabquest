import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { Home } from './features/home/Home';
import { applyScene } from './features/settings/scene';
import { db } from './storage';
import { start } from './start';
import { ErrorBoundary, Recovery } from './ui/ErrorBoundary';

const root = createRoot(document.getElementById('root')!);

try {
  const problem = await start();
  const { scene, accent } = db.getState().settings;
  applyScene(scene, new Date().getHours(), accent);
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <Home problem={problem} />
      </ErrorBoundary>
    </StrictMode>,
  );
} catch (e) {
  root.render(<Recovery error={e as Error} />);
}
