import { createSeedReleases } from '../data/seedReleases';
import type {
  CreateReleaseInput,
  Release,
  UpdateReleaseInput,
} from '../types/release';
import { generateNextCatalogCode } from '../utils/releaseUtils';

const STORAGE_KEY = 'studioflow_releases_v1';

export interface ReleaseService {
  getAll(): Promise<Release[]>;
  create(input: CreateReleaseInput): Promise<Release>;
  update(id: string, patch: UpdateReleaseInput): Promise<Release>;
  remove(id: string): Promise<void>;
  resetDemo(): Promise<Release[]>;
}

function readReleasesFromStorage(): Release[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedReleases();
      writeReleasesToStorage(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Invalid release payload');
    }
    return parsed as Release[];
  } catch {
    const seeded = createSeedReleases();
    writeReleasesToStorage(seeded);
    return seeded;
  }
}

function writeReleasesToStorage(releases: Release[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(releases));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `rel-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `rel-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * LocalStorage implementation of ReleaseService.
 * Swap this object for an HTTP/fetch implementation when connecting an Express/MongoDB backend.
 */
export const releaseService: ReleaseService = {
  async getAll(): Promise<Release[]> {
    return readReleasesFromStorage();
  },

  async create(input: CreateReleaseInput): Promise<Release> {
    const existing = readReleasesFromStorage();
    const now = new Date().toISOString();
    const newRelease: Release = {
      ...input,
      id: createId(),
      catalogCode: input.catalogCode?.trim() || generateNextCatalogCode(existing),
      createdAt: now,
      updatedAt: now,
    };
    const updated = [newRelease, ...existing];
    writeReleasesToStorage(updated);
    return newRelease;
  },

  async update(id: string, patch: UpdateReleaseInput): Promise<Release> {
    const existing = readReleasesFromStorage();
    const index = existing.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new Error(`Release not found: ${id}`);
    }
    const updatedRelease: Release = {
      ...existing[index],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const next = [...existing];
    next[index] = updatedRelease;
    writeReleasesToStorage(next);
    return updatedRelease;
  },

  async remove(id: string): Promise<void> {
    const existing = readReleasesFromStorage();
    const next = existing.filter((r) => r.id !== id);
    writeReleasesToStorage(next);
  },

  async resetDemo(): Promise<Release[]> {
    const seeded = createSeedReleases();
    writeReleasesToStorage(seeded);
    return seeded;
  },
};
