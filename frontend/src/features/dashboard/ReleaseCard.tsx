import { ArrowUpRight } from 'lucide-react';
import type { Release } from '../../types/release';
import { formatShortDate, getDeliverableStats } from '../../utils/releaseUtils';
import { CoverMark, DueBadge, MediumTag, StatusBadge } from '../../components/ui';

interface ReleaseCardProps {
  release: Release;
  onSelect: (id: string) => void;
}

export function ReleaseCard({ release, onSelect }: ReleaseCardProps) {
  const { completed, total, percent, hasDeliverables } = getDeliverableStats(
    release.deliverables,
    release.status,
  );
  const visibleChannels = release.channels.slice(0, 2);
  const extraChannels = release.channels.length - visibleChannels.length;

  return (
    <button
      type="button"
      onClick={() => onSelect(release.id)}
      className="group flex w-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-colors duration-150 hover:border-[var(--border-strong)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      <div>
        {/* Top Row: Artwork + Meta + Status */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <CoverMark variant={release.coverVariant} medium={release.medium} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                  {release.catalogCode}
                </span>
                <span className="text-[var(--border-strong)]">·</span>
                <MediumTag medium={release.medium} />
              </div>
              {/* A span, not a heading: headings are not valid inside a button. */}
              <span className="mt-0.5 block truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                {release.title}
              </span>
            </div>
          </div>

          <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
        </div>

        {/* Status + Lead */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <StatusBadge status={release.status} compact />
          <span className="truncate text-xs text-[var(--text-secondary)]">
            {release.lead}
          </span>
        </div>

        {/* Deliverable Progress */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-muted)]">Deliverables</span>
            <span className="font-mono tabular-nums text-[var(--text-secondary)]">
              {hasDeliverables ? `${completed}/${total} (${percent}%)` : 'No checklist'}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                release.status === 'released' || (hasDeliverables && percent === 100)
                  ? 'bg-[#467A51] dark:bg-[#8CC096]'
                  : 'bg-[var(--accent-primary)]'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer: Date & Channels */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
            {formatShortDate(release.targetDate)}
          </span>
          <DueBadge targetDate={release.targetDate} status={release.status} />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {visibleChannels.map((ch) => (
            <span
              key={ch}
              className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
            >
              {ch}
            </span>
          ))}
          {extraChannels > 0 && (
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              +{extraChannels}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
