import { Component, type ReactNode } from 'react';
import { db } from '../storage';
import { download } from './download';

/** A crash shows a way out and a way to save your data. Never a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError = (error: Error) => ({ error });
  render() {
    return this.state.error ? <Recovery error={this.state.error} /> : this.props.children;
  }
}

export const Recovery = ({ error }: { error: Error }) => (
  <main className="grid min-h-screen place-items-center p-6">
    <div className="max-w-md rounded-2xl bg-card p-8">
      <h1 className="mb-2 text-2xl font-extrabold">Something broke on this page</h1>
      <p className="mb-4">Your saved data has not been changed. Reloading usually fixes it.</p>
      <p className="mb-6 font-mono text-sm break-words text-soft">{error.message}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="min-h-10 rounded-lg bg-accent px-5 font-bold text-on-accent" onClick={() => location.reload()}>
          Reload
        </button>
        <button
          type="button"
          className="min-h-10 rounded-lg border border-line px-4 font-semibold"
          onClick={async () => download('tabquest-raw-data.json', await db.area.getAll())}
        >
          Download my data
        </button>
      </div>
    </div>
  </main>
);
