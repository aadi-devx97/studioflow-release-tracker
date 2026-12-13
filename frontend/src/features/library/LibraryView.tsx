import {
  ArrowDown,
  ArrowUp,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  CoverMark,
  DueBadge,
  EmptyState,
  MediumTag,
  StatusBadge,
} from '../../components/ui';
import {
  MEDIUM_SHORT_LABELS,
  type Release,
  type ReleaseFilterState,
  type ReleaseMedium,
  type ReleaseStatus,
  type SortField,
  STATUS_LABELS,
  STATUS_ORDER,
} from '../../types/release';
import {
  filterAndSortReleases,
  formatShortDate,
  getDeliverableStats,
} from '../../utils/releaseUtils';
import { ReleaseCard } from '../dashboard/ReleaseCard';

interface LibraryViewProps {
  releases: Release[];
  filters: ReleaseFilterState;
  onChangeFilters: (next: ReleaseFilterState) => void;
  onSelectRelease: (id: string) => void;
  onQuickStatusChange: (id: string, status: ReleaseStatus) => void;
  onOpenCreate: () => void;
}

const MEDIUM_OPTIONS: Array<{ value: ReleaseMedium | 'all'; label: string }> = [
  { value: 'all', label: 'All Formats' },
  { value: 'film', label: MEDIUM_SHORT_LABELS.film },
  { value: 'music', label: MEDIUM_SHORT_LABELS.music },
  { value: 'music-video', label: MEDIUM_SHORT_LABELS['music-video'] },
  { value: 'soundtrack', label: MEDIUM_SHORT_LABELS.soundtrack },
];

export function LibraryView({
  releases,
  filters,
  onChangeFilters,
  onSelectRelease,
  onQuickStatusChange,
  onOpenCreate,
}: LibraryViewProps) {
  const filteredReleases = useMemo(
    () => filterAndSortReleases(releases, filters),
    [releases, filters],
  );

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.medium !== 'all' ||
    filters.status !== 'all' ||
    filters.timeframe !== 'all';

  const resetFilters = () => {
    onChangeFilters({
      ...filters,
      search: '',
      medium: 'all',
      status: 'all',
      timeframe: 'all',
    });
  };

  const toggleSort = (field: SortField) => {
    if (filters.sortBy === field) {
      onChangeFilters({
        ...filters,
        sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc',
      });
    } else {
      onChangeFilters({
        ...filters,
        sortBy: field,
        sortDir: field === 'readiness' ? 'desc' : 'asc',
      });
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (filters.sortBy !== field) return null;
    return filters.sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3" />
    ) : (
      <ArrowDown className="h-3 w-3" />
    );
  };

  const ariaSortFor = (field: SortField): 'ascending' | 'descending' | 'none' =>
    filters.sortBy !== field
      ? 'none'
      : filters.sortDir === 'asc'
        ? 'ascending'
        : 'descending';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Release Library
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Complete studio catalog across films, music, videos, and scores.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          Showing {filteredReleases.length} of {releases.length} releases
        </span>
      </div>

      {/* Filter & Search Bar */}
      <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4">
        {/* Top Controls: Search + Dropdowns */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) =>
                onChangeFilters({ ...filters, search: e.target.value })
              }
              placeholder="Search title, SF code, lead, or AI tool (e.g. Runway, Suno)..."
              aria-label="Search releases"
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, search: '' })}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <select
              aria-label="Filter by timeframe"
              value={filters.timeframe}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  timeframe: e.target.value as ReleaseFilterState['timeframe'],
                })
              }
              className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              <option value="all">All Timeframes</option>
              <option value="upcoming">Upcoming &amp; Active</option>
              <option value="past">Past / Released</option>
            </select>

            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  status: e.target.value as ReleaseStatus | 'all',
                })
              }
              className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {STATUS_ORDER.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>

            <div className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
              <select
                aria-label="Sort releases by"
                value={filters.sortBy}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    sortBy: e.target.value as SortField,
                  })
                }
                className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="targetDate">Sort: Release Date</option>
                <option value="status">Sort: Stage</option>
                <option value="readiness">Sort: Readiness</option>
                <option value="title">Sort: Title</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc',
                  })
                }
                aria-label={`Sort direction: ${filters.sortDir === 'asc' ? 'Ascending' : 'Descending'}`}
                title={filters.sortDir === 'asc' ? 'Ascending' : 'Descending'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                {filters.sortDir === 'asc' ? (
                  <ArrowUp className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Format Pills + Clear Action */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {MEDIUM_OPTIONS.map((opt) => {
              const active = filters.medium === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeFilters({ ...filters, medium: opt.value })}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
            >
              <X className="h-3 w-3" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results Area */}
      {releases.length === 0 ? (
        <EmptyState
          icon={<Plus className="h-5 w-5" />}
          title="No releases in catalog"
          description="Create your first release to start organizing your studio's upcoming films, tracks, and deliverables."
          action={
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Release
            </button>
          }
        />
      ) : filteredReleases.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="h-5 w-5" />}
          title="No releases match these filters"
          description="Try clearing your search query or switching format and status filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Reset all filters
            </button>
          }
        />
      ) : (
        <>
          {/* Desktop Structured Table (md+) */}
          <div className="hidden overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th aria-sort={ariaSortFor('title')} className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('title')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        Release {renderSortIcon('title')}
                      </button>
                    </th>
                    <th className="px-3 py-3">Format</th>
                    <th aria-sort={ariaSortFor('status')} className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        Stage {renderSortIcon('status')}
                      </button>
                    </th>
                    <th aria-sort={ariaSortFor('targetDate')} className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('targetDate')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        Target Date {renderSortIcon('targetDate')}
                      </button>
                    </th>
                    <th aria-sort={ariaSortFor('readiness')} className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('readiness')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        Readiness {renderSortIcon('readiness')}
                      </button>
                    </th>
                    <th className="px-4 py-3">Channels</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredReleases.map((release) => {
                    const { completed, total, percent, hasDeliverables } =
                      getDeliverableStats(release.deliverables, release.status);
                    return (
                      <tr
                        key={release.id}
                        onClick={() => onSelectRelease(release.id)}
                        className="group cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]/50"
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRelease(release.id);
                            }}
                            aria-label={`Open details for ${release.catalogCode} ${release.title}`}
                            className="flex w-full items-center gap-3 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]"
                          >
                            <CoverMark
                              variant={release.coverVariant}
                              medium={release.medium}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                                  {release.catalogCode}
                                </span>
                                <span className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                                  {release.title}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                                {release.lead}
                                {release.aiTools.length > 0 && (
                                  <span className="text-[var(--text-muted)]">
                                    {' '}
                                    · {release.aiTools.slice(0, 2).join(', ')}
                                  </span>
                                )}
                              </p>
                            </div>
                          </button>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <MediumTag medium={release.medium} />
                        </td>

                        <td
                          className="px-3 py-3 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative inline-flex items-center rounded-full focus-within:ring-2 focus-within:ring-[var(--accent-primary)] focus-within:ring-offset-1 focus-within:ring-offset-[var(--bg-surface)]">
                            <StatusBadge status={release.status} compact />
                            <select
                              aria-label={`Change status for ${release.title}`}
                              value={release.status}
                              onChange={(e) =>
                                onQuickStatusChange(
                                  release.id,
                                  e.target.value as ReleaseStatus,
                                )
                              }
                              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            >
                              {STATUS_ORDER.map((status) => (
                                <option key={status} value={status}>
                                  {STATUS_LABELS[status]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                              {formatShortDate(release.targetDate)}
                            </span>
                            <DueBadge
                              targetDate={release.targetDate}
                              status={release.status}
                            />
                          </div>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="w-24">
                            <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                              {hasDeliverables ? (
                                <>
                                  <span>
                                    {completed}/{total}
                                  </span>
                                  <span>{percent}%</span>
                                </>
                              ) : (
                                <span className="text-[var(--text-muted)]">No checklist</span>
                              )}
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                              <div
                                className={`h-full rounded-full ${
                                  release.status === 'released' ||
                                  (hasDeliverables && percent === 100)
                                    ? 'bg-[#467A51] dark:bg-[#8CC096]'
                                    : 'bg-[var(--accent-primary)]'
                                }`}
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {release.channels.slice(0, 2).map((ch) => (
                              <span
                                key={ch}
                                className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
                              >
                                {ch}
                              </span>
                            ))}
                            {release.channels.length > 2 && (
                              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                +{release.channels.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Responsive Card List (< md) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredReleases.map((release) => (
              <ReleaseCard
                key={release.id}
                release={release}
                onSelect={onSelectRelease}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
