import React from 'react';
import { createStarterState } from '../data/seedData';
import { STORAGE_KEY } from '../store/storage';

interface State {
  hasError: boolean;
  errorMessage: string | null;
}

function sanitizeErrorText(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]+/gi, 'Bearer [REDACTED]')
    .replace(/(token|api[_-]?key|secret|password|authorization)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .slice(0, 300);
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, errorMessage: null };

  static getDerivedStateFromError(error: unknown): State {
    const rawMessage =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : 'Unexpected rendering error';
    return {
      hasError: true,
      errorMessage: sanitizeErrorText(rawMessage || 'Unexpected rendering error'),
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    const safeMessage = sanitizeErrorText(error?.message || 'Unknown error');
    const safeName = error?.name || 'Error';
    const stack = errorInfo?.componentStack ? sanitizeErrorText(errorInfo.componentStack) : '';
    console.error('[RADAA HQ ErrorBoundary]', `${safeName}: ${safeMessage}`, stack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleSafeReset = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(createStarterState()));
    } catch {
      // ignore storage errors during recovery
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#F6F6F4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4E4E0] rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-bold text-[#141517]">Something went wrong</h1>
            <p className="text-sm text-[#4B5058] leading-relaxed">
              Radaa Growth HQ hit an unexpected error while rendering this screen. You can reload the page, or reset saved data back to the starter workspace.
            </p>
            {this.state.errorMessage && (
              <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#991B1B] font-mono break-words">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="min-h-[42px] px-4 rounded-lg bg-[#EA580C] text-white text-sm font-medium cursor-pointer"
              >
                Reload app
              </button>
              <button
                type="button"
                onClick={this.handleSafeReset}
                className="min-h-[42px] px-4 rounded-lg border border-[#E4E4E0] text-sm font-medium text-[#141517] cursor-pointer"
              >
                Reset starter data
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
