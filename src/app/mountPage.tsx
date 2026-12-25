import { type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/index.css';
import { applyScene } from '@/features/appearance/scene';
import { db } from '@/storage/store';
import { loadSavedData } from './bootstrap';
import { ErrorBoundary } from './ErrorBoundary';
import { RecoveryPage } from './RecoveryPage';

/** Shared by every page: load data, set the colours before the first paint, then draw. */
export const mountPage = async (render: (migrationProblem: Error | null) => ReactNode): Promise<void> => {
  const container = document.getElementById('root');
  if (!container) throw new Error('The page has no #root element.');
  const root = createRoot(container);
  try {
    const problem = await loadSavedData();
    const { scene, accent } = db.getState().settings;
    applyScene(scene, accent);
    root.render(
      <StrictMode>
        <ErrorBoundary>{render(problem)}</ErrorBoundary>
      </StrictMode>,
    );
  } catch (error) {
    root.render(<RecoveryPage error={error instanceof Error ? error : new Error(String(error))} />);
  }
};
