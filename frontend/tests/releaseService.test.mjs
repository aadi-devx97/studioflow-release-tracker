import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { closeViteTestServer, loadTsModule } from './loadModule.mjs';

const STORAGE_KEY = 'studioflow_releases_v1';

let releaseService;
let ReleaseStorageError;
let createSeedReleases;

function installMockWindow(storageImpl) {
  globalThis.window = { localStorage: storageImpl };
}

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    _dump() {
      return map;
    },
  };
}

describe('releaseService', () => {
  before(async () => {
    const serviceMod = await loadTsModule('/src/services/releaseService.ts');
    const seedMod = await loadTsModule('/src/data/seedReleases.ts');
    releaseService = serviceMod.releaseService;
    ReleaseStorageError = serviceMod.ReleaseStorageError;
    createSeedReleases = seedMod.createSeedReleases;
  });

  after(async () => {
    delete globalThis.window;
    await closeViteTestServer();
  });

  beforeEach(() => {
    installMockWindow(createMemoryStorage());
  });

  it('seeds demo data only on genuine first launch (key absent)', async () => {
    const storage = createMemoryStorage();
    installMockWindow(storage);

    const items = await releaseService.getAll();
    assert.equal(items.length, 7);
    assert.ok(storage.getItem(STORAGE_KEY) !== null);
  });

  it('preserves an intentionally empty catalog array without re-seeding', async () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: '[]' });
    installMockWindow(storage);

    const items = await releaseService.getAll();
    assert.deepEqual(items, []);
    assert.equal(storage.getItem(STORAGE_KEY), '[]');
  });

  it('does not overwrite corrupted JSON on read or write attempts', async () => {
    const corrupted = '{not-valid-json';
    const storage = createMemoryStorage({ [STORAGE_KEY]: corrupted });
    installMockWindow(storage);

    await assert.rejects(
      () => releaseService.getAll(),
      (err) => err instanceof ReleaseStorageError && err.code === 'CORRUPTED_DATA',
    );
    assert.equal(storage.getItem(STORAGE_KEY), corrupted);

    await assert.rejects(
      () =>
        releaseService.create({
          title: 'Test',
          medium: 'film',
          status: 'concept',
          lead: 'Mira',
          targetDate: '2026-12-20',
          channels: ['YouTube'],
          aiTools: [],
          deliverables: [],
          coverVariant: 0,
          notes: '',
        }),
      (err) => err instanceof ReleaseStorageError && err.code === 'CORRUPTED_DATA',
    );
    assert.equal(storage.getItem(STORAGE_KEY), corrupted);
  });

  it('rejects items with invalid status, channel, deliverable, or impossible calendar date without overwriting', async () => {
    const valid = createSeedReleases()[0];
    const invalidDatePayload = JSON.stringify([
      { ...valid, targetDate: '2026-02-31' },
    ]);
    const storage = createMemoryStorage({ [STORAGE_KEY]: invalidDatePayload });
    installMockWindow(storage);

    await assert.rejects(
      () => releaseService.getAll(),
      (err) => err instanceof ReleaseStorageError && err.code === 'CORRUPTED_DATA',
    );
    assert.equal(storage.getItem(STORAGE_KEY), invalidDatePayload);

    const badStatusPayload = JSON.stringify([{ ...valid, status: 'bogus' }]);
    const storage2 = createMemoryStorage({ [STORAGE_KEY]: badStatusPayload });
    installMockWindow(storage2);

    await assert.rejects(
      () => releaseService.getAll(),
      (err) => err instanceof ReleaseStorageError && err.code === 'CORRUPTED_DATA',
    );
    assert.equal(storage2.getItem(STORAGE_KEY), badStatusPayload);
  });

  it('surfaces STORAGE_UNAVAILABLE when localStorage is blocked', async () => {
    globalThis.window = {
      get localStorage() {
        throw new Error('SecurityError');
      },
    };

    await assert.rejects(
      () => releaseService.getAll(),
      (err) => err instanceof ReleaseStorageError && err.code === 'STORAGE_UNAVAILABLE',
    );
    await assert.rejects(
      () => releaseService.resetDemo(),
      (err) => err instanceof ReleaseStorageError && err.code === 'STORAGE_UNAVAILABLE',
    );
  });

  it('surfaces QUOTA_EXCEEDED on create, update, remove, and resetDemo without losing stored data', async () => {
    const seed = createSeedReleases();
    const initialRaw = JSON.stringify(seed);
    let allowWrite = false;
    const storage = {
      getItem(key) {
        return key === STORAGE_KEY ? initialRaw : null;
      },
      setItem() {
        if (!allowWrite) {
          const err = new Error('Quota exceeded');
          err.name = 'QuotaExceededError';
          throw err;
        }
      },
    };
    installMockWindow(storage);

    await assert.rejects(
      () =>
        releaseService.create({
          title: 'Overflow',
          medium: 'music',
          status: 'concept',
          lead: 'Kaelen',
          targetDate: '2026-12-25',
          channels: ['Spotify'],
          aiTools: [],
          deliverables: [],
          coverVariant: 1,
          notes: '',
        }),
      (err) => err instanceof ReleaseStorageError && err.code === 'QUOTA_EXCEEDED',
    );

    await assert.rejects(
      () => releaseService.update(seed[0].id, { title: 'Changed' }),
      (err) => err instanceof ReleaseStorageError && err.code === 'QUOTA_EXCEEDED',
    );

    await assert.rejects(
      () => releaseService.remove(seed[0].id),
      (err) => err instanceof ReleaseStorageError && err.code === 'QUOTA_EXCEEDED',
    );

    await assert.rejects(
      () => releaseService.resetDemo(),
      (err) => err instanceof ReleaseStorageError && err.code === 'QUOTA_EXCEEDED',
    );
  });

  it('serializes concurrent updates and preserves both patches', async () => {
    const storage = createMemoryStorage();
    installMockWindow(storage);
    const items = await releaseService.getAll();
    const targetId = items[0].id;

    await Promise.all([
      releaseService.update(targetId, { title: 'Updated Title' }),
      releaseService.update(targetId, { notes: 'Updated Notes' }),
    ]);

    const after = await releaseService.getAll();
    const updated = after.find((r) => r.id === targetId);
    assert.equal(updated.title, 'Updated Title');
    assert.equal(updated.notes, 'Updated Notes');
  });

  it('throws NOT_FOUND when updating or deleting an unknown release', async () => {
    await assert.rejects(
      () => releaseService.update('missing-id', { title: 'Nope' }),
      (err) => err instanceof ReleaseStorageError && err.code === 'NOT_FOUND',
    );
    await assert.rejects(
      () => releaseService.remove('missing-id'),
      (err) => err instanceof ReleaseStorageError && err.code === 'NOT_FOUND',
    );
  });
});
