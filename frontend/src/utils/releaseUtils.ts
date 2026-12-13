import {
  type Deliverable,
  type Release,
  type ReleaseFilterState,
  type ReleaseStatus,
  STATUS_ORDER,
} from '../types/release';

let idSequence = 0;

export function createUniqueId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  idSequence = (idSequence + 1) % 100000;
  return `${prefix}-${Date.now().toString(36)}-${idSequence.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function isValidCalendarDate(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [y, m, d] = isoDate.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}

export function getDeliverableStats(
  deliverables: Deliverable[],
  status?: ReleaseStatus,
) {
  const total = deliverables.length;
  const completed = deliverables.filter((d) => d.completed).length;
  const hasDeliverables = total > 0;
  const percent = hasDeliverables
    ? Math.round((completed / total) * 100)
    : status === 'released'
      ? 100
      : 0;
  return { completed, total, percent, hasDeliverables };
}

function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getTodayMidnight(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate || !isValidCalendarDate(isoDate)) return isoDate || 'TBD';
  const date = parseLocalDate(isoDate);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDayDiffFromToday(isoDate: string): number {
  const target = parseLocalDate(isoDate);
  const today = getTodayMidnight();
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export type DueUrgency = 'overdue' | 'soon' | 'normal' | 'released';

export function getDueMeta(
  isoDate: string,
  status: ReleaseStatus,
): { label: string; urgency: DueUrgency } {
  if (status === 'released') {
    return { label: 'Shipped', urgency: 'released' };
  }
  if (!isValidCalendarDate(isoDate)) {
    return { label: 'Invalid date', urgency: 'normal' };
  }
  const diff = getDayDiffFromToday(isoDate);
  if (diff < 0) {
    return { label: `Overdue ${Math.abs(diff)}d`, urgency: 'overdue' };
  }
  if (diff === 0) {
    return { label: 'Due today', urgency: 'soon' };
  }
  if (diff <= 7) {
    return { label: `In ${diff}d`, urgency: 'soon' };
  }
  if (diff <= 30) {
    return { label: `In ${diff}d`, urgency: 'normal' };
  }
  return { label: formatShortDate(isoDate), urgency: 'normal' };
}

export function isDueWithinDays(release: Release, days: number): boolean {
  if (release.status === 'released' || !isValidCalendarDate(release.targetDate)) {
    return false;
  }
  const diff = getDayDiffFromToday(release.targetDate);
  return diff >= 0 && diff <= days;
}

export function isOverdue(release: Release): boolean {
  if (release.status === 'released' || !isValidCalendarDate(release.targetDate)) {
    return false;
  }
  return getDayDiffFromToday(release.targetDate) < 0;
}

export function generateNextCatalogCode(releases: Release[]): string {
  const maxNum = releases.reduce((max, item) => {
    const match = item.catalogCode.match(/SF-(\d+)/i);
    if (!match) return max;
    const num = Number.parseInt(match[1], 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `SF-${String(maxNum + 1).padStart(3, '0')}`;
}

export function filterAndSortReleases(
  releases: Release[],
  filters: ReleaseFilterState,
): Release[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = releases.filter((release) => {
    if (filters.medium !== 'all' && release.medium !== filters.medium) {
      return false;
    }
    if (filters.status !== 'all' && release.status !== filters.status) {
      return false;
    }
    if (filters.timeframe === 'upcoming' && release.status === 'released') {
      return false;
    }
    if (filters.timeframe === 'past' && release.status !== 'released') {
      return false;
    }
    if (query) {
      const haystack = [
        release.catalogCode,
        release.title,
        release.lead,
        ...release.aiTools,
        ...release.channels,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const dir = filters.sortDir === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'title':
        return a.title.localeCompare(b.title) * dir;
      case 'status':
        return (STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)) * dir;
      case 'readiness':
        return (
          (getDeliverableStats(a.deliverables, a.status).percent -
            getDeliverableStats(b.deliverables, b.status).percent) *
          dir
        );
      case 'targetDate':
      default:
        return a.targetDate.localeCompare(b.targetDate) * dir;
    }
  });
}
