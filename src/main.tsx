import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { Home } from './features/home/Home';
import { start } from './start';
import { ErrorBoundary, Recovery } from './ui/ErrorBoundary';

const root = createRoot(document.getElementById('root')!);

try {
  const problem = await start();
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
