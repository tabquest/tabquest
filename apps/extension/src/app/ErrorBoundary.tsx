import { Component, type ReactNode } from 'react';
import { RecoveryPage } from './RecoveryPage';

interface State {
  error: Error | null;
}

/** A crash shows the recovery page. Never a blank one. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override render(): ReactNode {
    return this.state.error ? <RecoveryPage error={this.state.error} /> : this.props.children;
  }
}
