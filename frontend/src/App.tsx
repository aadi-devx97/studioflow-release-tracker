import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell, type AppView } from './components/AppShell';
import { ResetDemoModal } from './components/ResetDemoModal';
import { DashboardView } from './features/dashboard/DashboardView';
import { LibraryView } from './features/library/LibraryView';
import { CreateReleaseModal } from './features/releases/CreateReleaseModal';
import { ReleaseDrawer } from './features/releases/ReleaseDrawer';
import { useReleases } from './hooks/useReleases';
import { useTheme } from './hooks/useTheme';
import {
  type CreateReleaseInput,
  type ReleaseFilterState,
  type ReleaseStatus,
  STATUS_LABELS,
  type UpdateReleaseInput,
} from './types/release';

const INITIAL_FILTERS: ReleaseFilterState = {
  search: '',
  medium: 'all',
  status: 'all',
  timeframe: 'all',
  sortBy: 'targetDate',
  sortDir: 'asc',
};

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    releases,
    isLoading,
    error,
    errorCode,
    actionError,
    clearActionError,
    reload,
    createRelease,
    updateRelease,
    deleteRelease,
    resetDemo,
  } = useReleases();

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [filters, setFilters] = useState<ReleaseFilterState>(INITIAL_FILTERS);
  const [selectedReleaseId, setSelectedReleaseId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetModalError, setResetModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: 'default' | 'error';
  } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const showFeedback = useCallback(
    (message: string, tone: 'default' | 'error' = 'default') => {
      setFeedback({ message, tone });
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
      }, 3200);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const selectedRelease = useMemo(
    () => releases.find((r) => r.id === selectedReleaseId) ?? null,
    [releases, selectedReleaseId],
  );

  const handleOpenLibrary = useCallback(
    (timeframe: 'all' | 'upcoming' | 'past' = 'all') => {
      setFilters({
        ...INITIAL_FILTERS,
        timeframe,
        sortBy: 'targetDate',
        sortDir: timeframe === 'past' ? 'desc' : 'asc',
      });
      setActiveView('library');
    },
    [],
  );

  const handleCreate = useCallback(
    async (input: CreateReleaseInput) => {
      const created = await createRelease(input);
      setIsCreateOpen(false);
      setSelectedReleaseId(created.id);
      showFeedback(`Created ${created.catalogCode} · ${created.title}`);
    },
    [createRelease, showFeedback],
  );

  const handleUpdate = useCallback(
    async (id: string, patch: UpdateReleaseInput) => {
      await updateRelease(id, patch);
      if (patch.status) {
        showFeedback(`Stage updated to ${STATUS_LABELS[patch.status]}`);
      }
    },
    [updateRelease, showFeedback],
  );

  const handleQuickStatusChange = useCallback(
    (id: string, status: ReleaseStatus) => {
      void handleUpdate(id, { status }).catch((err: unknown) => {
        showFeedback(getErrorMessage(err, 'Unable to update stage.'), 'error');
      });
    },
    [handleUpdate, showFeedback],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const target = releases.find((r) => r.id === id);
      await deleteRelease(id);
      setSelectedReleaseId(null);
      showFeedback(
        target ? `Deleted ${target.catalogCode} · ${target.title}` : 'Release deleted',
      );
    },
    [deleteRelease, releases, showFeedback],
  );

  const openResetConfirmation = useCallback(() => {
    setResetModalError(null);
    setIsResetModalOpen(true);
  }, []);

  const handleConfirmResetDemo = useCallback(async () => {
    if (isResetting) return;
    setIsResetting(true);
    setResetModalError(null);
    try {
      await resetDemo();
      setIsResetModalOpen(false);
      setSelectedReleaseId(null);
      setFilters(INITIAL_FILTERS);
      showFeedback('Demo studio catalog restored');
    } catch (err) {
      const message = getErrorMessage(err, 'Unable to restore demo catalog.');
      setResetModalError(message);
      showFeedback(message, 'error');
    } finally {
      setIsResetting(false);
    }
  }, [isResetting, resetDemo, showFeedback]);

  return (
    <AppShell
      activeView={activeView}
      onChangeView={setActiveView}
      totalCount={releases.length}
      theme={theme}
      onToggleTheme={toggleTheme}
      onOpenCreate={() => setIsCreateOpen(true)}
      onResetDemo={openResetConfirmation}
      feedbackMessage={feedback?.message ?? null}
      feedbackTone={feedback?.tone ?? 'default'}
    >
      {actionError && !error && (
        <div
          role="alert"
          className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-[#E8C4B9] bg-[#F7E3DD] px-4 py-3 text-xs text-[#A33B20] dark:border-[#4D2D24] dark:bg-[#341E18] dark:text-[#F29C85]"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={clearActionError}
            className="shrink-0 font-semibold underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error ? (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-[#E8C4B9] bg-[#F7E3DD] p-4 text-sm text-[#A33B20] dark:border-[#4D2D24] dark:bg-[#341E18] dark:text-[#F29C85]"
        >
          <p className="font-medium">{error}</p>
          {errorCode === 'CORRUPTED_DATA' ? (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span>
                You can inspect or back up the raw entry in browser storage, or explicitly reset to the default studio demo catalog.
              </span>
              <button
                type="button"
                disabled={isResetting}
                onClick={openResetConfirmation}
                className="rounded-lg bg-[#A33B20] px-3 py-1.5 font-semibold text-white hover:opacity-90 disabled:opacity-60 dark:bg-[#F29C85] dark:text-[#1A1917]"
              >
                Reset Demo Data
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span>
                Your saved releases were not changed. Retry loading the catalog, or
                check that this browser allows site storage.
              </span>
              <button
                type="button"
                onClick={() => void reload()}
                className="rounded-lg border border-[#A33B20] px-3 py-1.5 font-semibold text-[#A33B20] hover:bg-[#F7E3DD] dark:border-[#F29C85] dark:text-[#F29C85] dark:hover:bg-[#4D2D24]"
              >
                Try Again
              </button>
            </div>
          )}
          {actionError && (
            <p className="text-xs font-medium">{actionError}</p>
          )}
        </div>
      ) : isLoading ? (
        <div className="py-16 text-center text-xs text-[var(--text-muted)]">
          Loading studio catalog...
        </div>
      ) : activeView === 'dashboard' ? (
        <DashboardView
          releases={releases}
          onSelectRelease={setSelectedReleaseId}
          onOpenLibrary={handleOpenLibrary}
          onOpenCreate={() => setIsCreateOpen(true)}
        />
      ) : (
        <LibraryView
          releases={releases}
          filters={filters}
          onChangeFilters={setFilters}
          onSelectRelease={setSelectedReleaseId}
          onQuickStatusChange={handleQuickStatusChange}
          onOpenCreate={() => setIsCreateOpen(true)}
        />
      )}

      {selectedRelease && (
        <ReleaseDrawer
          key={selectedRelease.id}
          release={selectedRelease}
          onClose={() => setSelectedReleaseId(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}

      {isCreateOpen && (
        <CreateReleaseModal
          existingCount={releases.length}
          onClose={() => setIsCreateOpen(false)}
          onCreate={handleCreate}
        />
      )}

      {isResetModalOpen && (
        <ResetDemoModal
          releaseCount={releases.length}
          isSubmitting={isResetting}
          error={resetModalError}
          onClose={() => setIsResetModalOpen(false)}
          onConfirm={handleConfirmResetDemo}
        />
      )}
    </AppShell>
  );
}

export default App;
