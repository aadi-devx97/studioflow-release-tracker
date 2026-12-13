import { createSeedReleases } from '../data/seedReleases';
import {
  ALL_CHANNELS,
  type CreateReleaseInput,
  type Deliverable,
  MEDIUM_LABELS,
  type Release,
  STATUS_ORDER,
  type UpdateReleaseInput,
} from '../types/release';
import {
  createUniqueId,
  generateNextCatalogCode,
  isValidCalendarDate,
} from '../utils/releaseUtils';

const STORAGE_KEY = 'studioflow_releases_v1';

const VALID_MEDIUMS = new Set<string>(Object.keys(MEDIUM_LABELS));
const VALID_STATUSES = new Set<string>(STATUS_ORDER);
const VALID_CHANNELS = new Set<string>(ALL_CHANNELS);

export type ReleaseStorageErrorCode =
  | 'STORAGE_UNAVAILABLE'
  | 'CORRUPTED_DATA'
  | 'QUOTA_EXCEEDED'
  | 'WRITE_FAILED'
  | 'NOT_FOUND';

export class ReleaseStorageError extends Error {
  readonly code: ReleaseStorageErrorCode;

  constructor(code: ReleaseStorageErrorCode, message: string) {
    super(message);
    this.name = 'ReleaseStorageError';
    this.code = code;
  }
}

export interface ReleaseService {
  getAll(): Promise<Release[]>;
  create(input: CreateReleaseInput): Promise<Release>;
  update(id: string, patch: UpdateReleaseInput): Promise<Release>;
  remove(id: string): Promise<void>;
  resetDemo(): Promise<Release[]>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidDeliverable(value: unknown): value is Deliverable {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.label) &&
    typeof value.completed === 'boolean'
  );
}

export function isValidRelease(value: unknown): value is Release {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.catalogCode) &&
    isNonEmptyString(value.title) &&
    typeof value.medium === 'string' &&
    VALID_MEDIUMS.has(value.medium) &&
    typeof value.status === 'string' &&
    VALID_STATUSES.has(value.status) &&
    typeof value.lead === 'string' &&
    typeof value.targetDate === 'string' &&
    isValidCalendarDate(value.targetDate) &&
    Array.isArray(value.channels) &&
    value.channels.every((ch) => typeof ch === 'string' && VALID_CHANNELS.has(ch)) &&
    Array.isArray(value.aiTools) &&
    value.aiTools.every((tool) => typeof tool === 'string') &&
    Array.isArray(value.deliverables) &&
    value.deliverables.every(isValidDeliverable) &&
    typeof value.coverVariant === 'number' &&
    Number.isFinite(value.coverVariant) &&
    typeof value.notes === 'string' &&
    isNonEmptyString(value.createdAt) &&
    isNonEmptyString(value.updatedAt)
  );
}

function getStorage(): Storage {
  if (typeof window === 'undefined') {
    throw new ReleaseStorageError(
      'STORAGE_UNAVAILABLE',
      'LocalStorage is unavailable outside a browser environment.',
    );
  }
  try {
    const storage = window.localStorage;
    if (
      !storage ||
      typeof storage.getItem !== 'function' ||
      typeof storage.setItem !== 'function'
    ) {
      throw new Error('Missing Storage API');
    }
    return storage;
  } catch {
    throw new ReleaseStorageError(
      'STORAGE_UNAVAILABLE',
      'Browser LocalStorage is unavailable or blocked by privacy settings.',
    );
  }
}

function isQuotaExceededError(err: unknown): boolean {
  if (typeof DOMException !== 'undefined' && err instanceof DOMException) {
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    );
  }
  if (err && typeof err === 'object' && 'name' in err) {
    const name = (err as { name?: unknown }).name;
    return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  return false;
}

function writeReleasesToStorage(releases: Release[]): void {
  const storage = getStorage();
  let serialized: string;
  try {
    serialized = JSON.stringify(releases);
  } catch {
    throw new ReleaseStorageError(
      'WRITE_FAILED',
      'Unable to serialize release data for storage.',
    );
  }

  try {
    storage.setItem(STORAGE_KEY, serialized);
  } catch (err) {
    if (isQuotaExceededError(err)) {
      throw new ReleaseStorageError(
        'QUOTA_EXCEEDED',
        'LocalStorage quota exceeded. Delete unused releases or clear site storage.',
      );
    }
    throw new ReleaseStorageError(
      'WRITE_FAILED',
      'Unable to save changes to LocalStorage. Check browser storage permissions.',
    );
  }
}

function readReleasesFromStorage(): Release[] {
  const storage = getStorage();
  let raw: string | null;

  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    throw new ReleaseStorageError(
      'STORAGE_UNAVAILABLE',
      'Unable to read from browser LocalStorage.',
    );
  }

  // Genuine first launch (key absent): initialize with demo data.
  if (raw === null) {
    const seeded = createSeedReleases();
    writeReleasesToStorage(seeded);
    return seeded;
  }

  // Existing key present: never overwrite on parse or validation failure.
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ReleaseStorageError(
      'CORRUPTED_DATA',
      'Stored release data is corrupted and could not be parsed. Your existing LocalStorage entry was preserved.',
    );
  }

  if (!Array.isArray(parsed) || !parsed.every(isValidRelease)) {
    throw new ReleaseStorageError(
      'CORRUPTED_DATA',
      'Stored release data failed validation. Your existing LocalStorage entry was preserved.',
    );
  }

  return parsed;
}

// Serialize write operations so concurrent async mutations cannot interleave stale reads.
let writeQueue: Promise<void> = Promise.resolve();

function enqueueMutation<T>(task: () => T | Promise<T>): Promise<T> {
  const result = writeQueue.then(() => task());
  writeQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

/**
 * LocalStorage implementation of ReleaseService.
 * Swap this object for an HTTP/fetch implementation when connecting an Express/MongoDB backend.
 */
export const releaseService: ReleaseService = {
  async getAll(): Promise<Release[]> {
    return readReleasesFromStorage();
  },

  create(input: CreateReleaseInput): Promise<Release> {
    return enqueueMutation(() => {
      const existing = readReleasesFromStorage();
      const now = new Date().toISOString();
      const newRelease: Release = {
        ...input,
        id: createUniqueId('rel'),
        catalogCode: input.catalogCode?.trim() || generateNextCatalogCode(existing),
        createdAt: now,
        updatedAt: now,
      };
      if (!isValidRelease(newRelease)) {
        throw new ReleaseStorageError(
          'WRITE_FAILED',
          'Cannot save release because required release fields are invalid.',
        );
      }
      const updated = [newRelease, ...existing];
      writeReleasesToStorage(updated);
      return newRelease;
    });
  },

  update(id: string, patch: UpdateReleaseInput): Promise<Release> {
    return enqueueMutation(() => {
      const existing = readReleasesFromStorage();
      const index = existing.findIndex((r) => r.id === id);
      if (index === -1) {
        throw new ReleaseStorageError('NOT_FOUND', `Release not found: ${id}`);
      }
      const updatedRelease: Release = {
        ...existing[index],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      if (!isValidRelease(updatedRelease)) {
        throw new ReleaseStorageError(
          'WRITE_FAILED',
          'Cannot update release because resulting release fields are invalid.',
        );
      }
      const next = [...existing];
      next[index] = updatedRelease;
      writeReleasesToStorage(next);
      return updatedRelease;
    });
  },

  remove(id: string): Promise<void> {
    return enqueueMutation(() => {
      const existing = readReleasesFromStorage();
      const exists = existing.some((r) => r.id === id);
      if (!exists) {
        throw new ReleaseStorageError('NOT_FOUND', `Release not found: ${id}`);
      }
      const next = existing.filter((r) => r.id !== id);
      writeReleasesToStorage(next);
    });
  },

  resetDemo(): Promise<Release[]> {
    return enqueueMutation(() => {
      const seeded = createSeedReleases();
      writeReleasesToStorage(seeded);
      return seeded;
    });
  },
};
