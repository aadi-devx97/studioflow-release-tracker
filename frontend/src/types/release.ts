export type ReleaseMedium = 'film' | 'music' | 'music-video' | 'soundtrack';

export type ReleaseStatus =
  | 'concept'
  | 'in-production'
  | 'mastering'
  | 'scheduled'
  | 'released';

export type DistributionChannel =
  | 'YouTube'
  | 'Spotify'
  | 'Apple Music'
  | 'Vimeo'
  | 'Festival'
  | 'Social';

export interface Deliverable {
  id: string;
  label: string;
  completed: boolean;
}

export interface Release {
  id: string;
  catalogCode: string;
  title: string;
  medium: ReleaseMedium;
  status: ReleaseStatus;
  lead: string;
  targetDate: string; // YYYY-MM-DD
  channels: DistributionChannel[];
  aiTools: string[];
  deliverables: Deliverable[];
  coverVariant: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type CreateReleaseInput = Omit<Release, 'id' | 'catalogCode' | 'createdAt' | 'updatedAt'> & {
  catalogCode?: string;
};

export type UpdateReleaseInput = Partial<Omit<Release, 'id' | 'createdAt'>>;

export type SortField = 'targetDate' | 'title' | 'status' | 'readiness';
export type SortDirection = 'asc' | 'desc';

export interface ReleaseFilterState {
  search: string;
  medium: ReleaseMedium | 'all';
  status: ReleaseStatus | 'all';
  timeframe: 'all' | 'upcoming' | 'past';
  sortBy: SortField;
  sortDir: SortDirection;
}

export const MEDIUM_LABELS: Record<ReleaseMedium, string> = {
  film: 'AI Short Film',
  music: 'Music Release',
  'music-video': 'Music Video',
  soundtrack: 'Soundtrack',
};

export const MEDIUM_SHORT_LABELS: Record<ReleaseMedium, string> = {
  film: 'Film',
  music: 'Music',
  'music-video': 'Video',
  soundtrack: 'Score',
};

export const STATUS_LABELS: Record<ReleaseStatus, string> = {
  concept: 'Concept',
  'in-production': 'In Production',
  mastering: 'Mastering',
  scheduled: 'Scheduled',
  released: 'Released',
};

export const STATUS_ORDER: ReleaseStatus[] = [
  'concept',
  'in-production',
  'mastering',
  'scheduled',
  'released',
];

export const ALL_CHANNELS: DistributionChannel[] = [
  'YouTube',
  'Spotify',
  'Apple Music',
  'Vimeo',
  'Festival',
  'Social',
];

export const DEFAULT_DELIVERABLES_BY_MEDIUM: Record<ReleaseMedium, string[]> = {
  film: ['Narrative Lock', '4K Upscale & Denoise', 'Spatial Sound Mix', 'Festival Cut & Captions'],
  music: ['Arrangement & Stems', 'Loudness Master (-14 LUFS)', 'Cover Artwork (3000px)', 'DSP Metadata'],
  'music-video': ['Audio Master Sync', 'Visual Generation Pass', 'Color Grade & Edit', 'Thumbnail & Teaser'],
  soundtrack: ['Cue Sheet Lock', 'Dynamic Stem Balance', 'Album Sequencing', 'Licensing Sheet'],
};
