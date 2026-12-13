import { Moon, Plus, RotateCcw, Sun } from 'lucide-react';
import React from 'react';
import type { Theme } from '../hooks/useTheme';

export type AppView = 'dashboard' | 'library';

interface AppShellProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  totalCount: number;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenCreate: () => void;
  onResetDemo: () => void;
  feedbackMessage: string | null;
  feedbackTone?: 'default' | 'error';
  children: React.ReactNode;
}

export function AppShell({
  activeView,
  onChangeView,
  totalCount,
  theme,
  onToggleTheme,
  onOpenCreate,
  onResetDemo,
  feedbackMessage,
  feedbackTone = 'default',
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-150">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand + Desktop Tabs */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onChangeView('dashboard')}
              className="flex items-center gap-2.5 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--text-primary)] font-mono text-xs font-medium text-[var(--bg-surface)]">
                SF
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)] leading-none">
                  StudioFlow
                </span>
                <span className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-[var(--text-muted)] leading-none">
                  Release Console
                </span>
              </span>
            </button>

            <nav
              aria-label="Primary"
              className="hidden sm:flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] p-1"
            >
              <button
                type="button"
                onClick={() => onChangeView('dashboard')}
                aria-current={activeView === 'dashboard' ? 'page' : undefined}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeView === 'dashboard'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => onChangeView('library')}
                aria-current={activeView === 'library' ? 'page' : undefined}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeView === 'library'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <span>Library</span>
                <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                  {totalCount}
                </span>
              </button>
            </nav>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetDemo}
              aria-label="Reset demo data"
              title="Restore default studio demo releases"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset Demo</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Release</span>
            </button>
          </div>
        </div>

        {/* Mobile Segmented Nav (clean at 375px) */}
        <div className="border-t border-[var(--border-subtle)] px-4 py-2 sm:hidden">
          <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => onChangeView('dashboard')}
              aria-current={activeView === 'dashboard' ? 'page' : undefined}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                activeView === 'dashboard'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] border border-transparent'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => onChangeView('library')}
              aria-current={activeView === 'library' ? 'page' : undefined}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
                activeView === 'library'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] border border-transparent'
              }`}
            >
              <span>Library</span>
              <span className="font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                ({totalCount})
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      {/* Subtle Bottom Feedback Pill. The live region stays mounted so screen
          readers announce each new message, and it fits a 375px viewport. */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:inset-x-auto sm:right-4"
      >
        {feedbackMessage && (
          <div
            role={feedbackTone === 'error' ? 'alert' : 'status'}
            className={`max-w-full rounded-lg border px-3.5 py-2 text-xs font-medium shadow-md sm:max-w-sm ${
              feedbackTone === 'error'
                ? 'border-[#C86A54] bg-[#A33B20] text-white dark:border-[#6A392C] dark:bg-[#3A1E17] dark:text-[#F7B7A6]'
                : 'border-[var(--border-strong)] bg-[var(--text-primary)] text-[var(--bg-surface)]'
            }`}
          >
            {feedbackMessage}
          </div>
        )}
      </div>
    </div>
  );
}
