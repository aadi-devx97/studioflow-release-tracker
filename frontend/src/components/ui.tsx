import { AudioLines, Clapperboard, Disc3, Film } from 'lucide-react';
import React from 'react';
import {
  MEDIUM_SHORT_LABELS,
  type ReleaseMedium,
  type ReleaseStatus,
  STATUS_LABELS,
} from '../types/release';
import { getDueMeta } from '../utils/releaseUtils';

const STATUS_STYLES: Record<ReleaseStatus, string> = {
  concept:
    'bg-[#ECE8E1] text-[#534E47] border-[#DCD6CC] dark:bg-[#262420] dark:text-[#B5AEA4] dark:border-[#37332D]',
  'in-production':
    'bg-[#F4EAD8] text-[#85541A] border-[#E7D4B5] dark:bg-[#2E2417] dark:text-[#E5B475] dark:border-[#443521]',
  mastering:
    'bg-[#F5E4DC] text-[#9A4322] border-[#E7C9BA] dark:bg-[#312019] dark:text-[#EE9A7B] dark:border-[#492F24]',
  scheduled:
    'bg-[#E4ECE5] text-[#325E3B] border-[#C9DBC9] dark:bg-[#1B291E] dark:text-[#8CC096] dark:border-[#2A3F2F]',
  released:
    'bg-[#181715] text-[#F6F4F0] border-[#181715] dark:bg-[#EAE5DC] dark:text-[#141311] dark:border-[#EAE5DC]',
};

const STATUS_DOT_STYLES: Record<ReleaseStatus, string> = {
  concept: 'bg-[#7A7369] dark:bg-[#9E978E]',
  'in-production': 'bg-[#C47B2B] dark:bg-[#E5B475]',
  mastering: 'bg-[#C25934] dark:bg-[#EE9A7B]',
  scheduled: 'bg-[#467A51] dark:bg-[#8CC096]',
  released: 'bg-[#F6F4F0] dark:bg-[#141311]',
};

export function StatusBadge({
  status,
  compact = false,
}: {
  status: ReleaseStatus;
  compact?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      } ${STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_STYLES[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}

const MEDIUM_ICON_MAP: Record<ReleaseMedium, React.ComponentType<{ className?: string }>> = {
  film: Film,
  music: Disc3,
  'music-video': Clapperboard,
  soundtrack: AudioLines,
};

export function MediumTag({ medium }: { medium: ReleaseMedium }) {
  const Icon = MEDIUM_ICON_MAP[medium];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
      <Icon className="h-3.5 w-3.5 text-[var(--text-muted)]" />
      <span>{MEDIUM_SHORT_LABELS[medium]}</span>
    </span>
  );
}

export function DueBadge({
  targetDate,
  status,
}: {
  targetDate: string;
  status: ReleaseStatus;
}) {
  const { label, urgency } = getDueMeta(targetDate, status);

  const tone =
    urgency === 'overdue'
      ? 'text-[#A33B20] bg-[#F7E3DD] border-[#E8C4B9] dark:text-[#F29C85] dark:bg-[#341E18] dark:border-[#4D2D24]'
      : urgency === 'soon'
        ? 'text-[#8C5619] bg-[#F5EBD8] border-[#E6D3B3] dark:text-[#E7B678] dark:bg-[#2E2417] dark:border-[#463621]'
        : urgency === 'released'
          ? 'text-[var(--text-muted)] bg-[var(--bg-subtle)] border-transparent'
          : 'text-[var(--text-secondary)] bg-[var(--bg-subtle)] border-transparent';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] tabular-nums whitespace-nowrap ${tone}`}
    >
      {label}
    </span>
  );
}

interface CoverPalette {
  bg: string;
  fg: string;
  accent: string;
}

const COVER_PALETTES: CoverPalette[] = [
  { bg: '#262320', fg: '#EAE4DA', accent: '#C25934' },
  { bg: '#E6DFD3', fg: '#221F1C', accent: '#B44E2A' },
  { bg: '#342A24', fg: '#F1EAE0', accent: '#D9864E' },
  { bg: '#DDE2D9', fg: '#232B24', accent: '#526B56' },
  { bg: '#1B1C1E', fg: '#E6E4DF', accent: '#9E8D78' },
  { bg: '#EDE3D2', fg: '#282118', accent: '#B66A36' },
];

export function CoverMark({
  variant,
  medium,
  size = 'md',
}: {
  variant: number;
  medium: ReleaseMedium;
  size?: 'sm' | 'md' | 'lg';
}) {
  const palette = COVER_PALETTES[Math.abs(variant) % COVER_PALETTES.length];
  const dims =
    size === 'sm'
      ? 'h-9 w-9 rounded-md'
      : size === 'lg'
        ? 'h-14 w-14 rounded-lg'
        : 'h-11 w-11 rounded-lg';

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-black/10 dark:border-white/10 ${dims}`}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
        {medium === 'music' || medium === 'soundtrack' ? (
          <>
            <circle cx="24" cy="24" r="14" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.25" />
            <circle cx="24" cy="24" r="8" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.25" />
            <circle cx="24" cy="24" r="2.75" fill={palette.accent} />
          </>
        ) : (
          <>
            <rect
              x="9"
              y="12"
              width="30"
              height="24"
              rx="1.5"
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeWidth="1.25"
            />
            <path d="M9 18H39M9 30H39" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
            <circle cx="33" cy="17" r="2.5" fill={palette.accent} />
          </>
        )}
      </svg>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
