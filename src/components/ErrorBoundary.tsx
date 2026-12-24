import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Uncaught UI error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      localStorage.removeItem('chaithu_theme_config_v1');
      localStorage.removeItem('chaithu_noc_chat_v1');
      localStorage.removeItem('chaithu_saved_reports_v1');
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-zinc-800 bg-zinc-900 p-7 space-y-4 text-center">
            <h1 className="text-xl font-semibold tracking-tight">Something interrupted the view</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Your workspace hit an unexpected browser state. Reloading usually clears it right
              away, or you can reset saved view settings.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-200 transition-colors"
              >
                Reset View Settings
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
