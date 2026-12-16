import React from 'react';
import { createStarterState } from '../data/seedData';
import { STORAGE_KEY } from '../store/storage';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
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
