import { ArrowRight, CalendarClock, CheckCircle2, Film, Layers, Plus } from 'lucide-react';
import { useMemo } from 'react';
import type { Release } from '../../types/release';
import {
  getDeliverableStats,
  isDueWithinDays,
  isOverdue,
} from '../../utils/releaseUtils';
import { EmptyState } from '../../components/ui';
import { ReleaseCard } from './ReleaseCard';

interface DashboardViewProps {
  releases: Release[];
  onSelectRelease: (id: string) => void;
  onOpenLibrary: (timeframe?: 'all' | 'upcoming' | 'past') => void;
  onOpenCreate: () => void;
}

export function DashboardView({
  releases,
  onSelectRelease,
  onOpenLibrary,
  onOpenCreate,
}: DashboardViewProps) {
  const { upcoming, past, stats } = useMemo(() => {
    const activeItems = releases
      .filter((r) => r.status !== 'released')
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));

    const releasedItems = releases
      .filter((r) => r.status === 'released')
      .sort((a, b) => b.targetDate.localeCompare(a.targetDate));

    const dueSoonCount = activeItems.filter((r) => isDueWithinDays(r, 14)).length;
    const overdueCount = activeItems.filter((r) => isOverdue(r)).length;
    const scheduledCount = activeItems.filter((r) => r.status === 'scheduled').length;

    const activeWithChecklist = activeItems.filter((item) => item.deliverables.length > 0);
    const avgReadiness =
      activeWithChecklist.length === 0
        ? 0
        : Math.round(
            activeWithChecklist.reduce(
              (acc, item) =>
                acc + getDeliverableStats(item.deliverables, item.status).percent,
              0,
            ) / activeWithChecklist.length,
          );

    return {
      upcoming: activeItems,
      past: releasedItems,
      stats: {
        activeCount: activeItems.length,
        scheduledCount,
        dueSoonCount,
        overdueCount,
        avgReadiness,
        releasedCount: releasedItems.length,
      },
    };
  }, [releases]);

  if (releases.length === 0) {
    return (
      <EmptyState
        icon={<Film className="h-5 w-5" />}
        title="Your studio slate is empty"
        description="Add your first AI film, music release, or soundtrack to start tracking production milestones and distribution readiness."
        action={
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create First Release
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Editorial Page Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Studio Overview
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Active production slate, upcoming premieres, and shipped catalog history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenLibrary('all')}
          className="inline-flex items-center gap-1 self-start text-xs font-medium text-[var(--accent-text)] hover:underline sm:self-auto"
        >
          <span>Open full release library</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 4-Card KPI Strip */}
      <section aria-label="Studio metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Pipeline</span>
            <Layers className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            {stats.activeCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {stats.scheduledCount} locked &amp; scheduled
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Due Within 14d</span>
            <CalendarClock className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            {stats.dueSoonCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {stats.overdueCount > 0 ? (
              <span className="font-medium text-[var(--accent-text)]">
                {stats.overdueCount} overdue · review slate
              </span>
            ) : (
              'On schedule across slate'
            )}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Avg. Readiness</span>
            <span className="font-mono text-[10px] uppercase tracking-wider">Slate</span>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            {stats.avgReadiness}%
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Deliverables completed
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Released</span>
            <CheckCircle2 className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            {stats.releasedCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            In shipped catalog
          </p>
        </div>
      </section>

      {/* Upcoming & Active Releases */}
      <section aria-labelledby="upcoming-heading" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="upcoming-heading"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Upcoming &amp; In Production
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {upcoming.length}
            </span>
          </div>
          {upcoming.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenLibrary('upcoming')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Filter in library
            </button>
          )}
        </div>

        {upcoming.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((release) => (
              <ReleaseCard
                key={release.id}
                release={release}
                onSelect={onSelectRelease}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5" />}
            title="No active releases in pipeline"
            description="Every release in your catalog has been shipped. Start a new project when ready."
            action={
              <button
                type="button"
                onClick={onOpenCreate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                New Release
              </button>
            }
          />
        )}
      </section>

      {/* Past / Released Catalog */}
      <section aria-labelledby="past-heading" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="past-heading"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Recently Released
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {past.length > 3 ? `Latest 3 of ${past.length}` : past.length}
            </span>
          </div>
          {past.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenLibrary('past')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              View past catalog
            </button>
          )}
        </div>

        {past.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {past.slice(0, 3).map((release) => (
              <ReleaseCard
                key={release.id}
                release={release}
                onSelect={onSelectRelease}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
            No shipped releases yet. Mark a scheduled release as Released once published.
          </div>
        )}
      </section>
    </div>
  );
}
