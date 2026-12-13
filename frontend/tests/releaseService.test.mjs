import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { closeViteTestServer, loadTsModule } from './loadModule.mjs';

let releaseService;
let ReleaseStorageError;

const RELEASE = {
  id: '665f1c2ab1e4f3a4b5c6d7e8',
  catalogCode: 'SF-007',
  title: 'Glass Harbor',
  medium: 'film',
  status: 'scheduled',
  lead: 'Mira Solis',
  targetDate: '2026-12-20',
  channels: ['Vimeo', 'YouTube'],
  aiTools: ['Runway Gen-4'],
  deliverables: [{ id: 'd-1', label: 'Narrative Lock', completed: true }],
  coverVariant: 0,
  notes: 'Test release.',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

let calls;
let nextResponse;

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
  };
}

function installFetch(handler) {
  calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    return handler(String(url), init);
  };
}

describe('releaseService (HTTP)', () => {
  before(async () => {
    const serviceMod = await loadTsModule('/src/services/releaseService.ts');
    releaseService = serviceMod.releaseService;
    ReleaseStorageError = serviceMod.ReleaseStorageError;
  });

  after(async () => {
    delete globalThis.fetch;
    await closeViteTestServer();
  });

  beforeEach(() => {
    nextResponse = undefined;
    installFetch(() => nextResponse ?? jsonResponse(200, { data: [RELEASE] }));
  });

  it('loads all releases from GET /releases', async () => {
    const items = await releaseService.getAll();
    assert.equal(items.length, 1);
    assert.equal(items[0].catalogCode, 'SF-007');
    assert.match(calls[0].url, /\/api\/releases$/);
    assert.equal(calls[0].init.method, undefined);
  });

  it('creates a release with POST and returns the created record', async () => {
    nextResponse = jsonResponse(201, { data: RELEASE });
    const input = {
      title: 'Glass Harbor',
      medium: 'film',
      status: 'concept',
      lead: 'Mira Solis',
      targetDate: '2026-12-20',
      channels: ['Vimeo'],
      aiTools: [],
      deliverables: [],
      coverVariant: 0,
      notes: '',
    };

    const created = await releaseService.create(input);
    assert.equal(created.id, RELEASE.id);
    assert.equal(calls[0].init.method, 'POST');
    assert.deepEqual(JSON.parse(calls[0].init.body), input);
    assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
  });

  it('updates a release with PATCH on its id', async () => {
    nextResponse = jsonResponse(200, { data: { ...RELEASE, status: 'released' } });
    const updated = await releaseService.update(RELEASE.id, { status: 'released' });
    assert.equal(updated.status, 'released');
    assert.equal(calls[0].init.method, 'PATCH');
    assert.ok(calls[0].url.endsWith(`/api/releases/${RELEASE.id}`));
  });

  it('deletes a release with DELETE and accepts 204', async () => {
    nextResponse = jsonResponse(204, null);
    await releaseService.remove(RELEASE.id);
    assert.equal(calls[0].init.method, 'DELETE');
  });

  it('restores demo data with POST /releases/reset-demo', async () => {
    nextResponse = jsonResponse(200, { data: [RELEASE] });
    const restored = await releaseService.resetDemo();
    assert.equal(restored.length, 1);
    assert.ok(calls[0].url.endsWith('/api/releases/reset-demo'));
    assert.equal(calls[0].init.method, 'POST');
  });

  it('maps an API error envelope to a typed error', async () => {
    nextResponse = jsonResponse(404, {
      error: { code: 'NOT_FOUND', message: 'Release not found.' },
    });

    await assert.rejects(
      () => releaseService.update(RELEASE.id, { title: 'Changed' }),
      (err) => err instanceof ReleaseStorageError && err.code === 'NOT_FOUND',
    );
  });

  it('exposes validation details from a 400 response', async () => {
    nextResponse = jsonResponse(400, {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Release data is invalid.',
        details: ['title must be a non-empty string.'],
      },
    });

    await assert.rejects(
      () => releaseService.create({}),
      (err) =>
        err instanceof ReleaseStorageError &&
        err.code === 'VALIDATION_ERROR' &&
        err.details[0].includes('title'),
    );
  });

  it('surfaces NETWORK_ERROR when the API cannot be reached', async () => {
    installFetch(() => {
      throw new TypeError('Failed to fetch');
    });

    await assert.rejects(
      () => releaseService.getAll(),
      (err) => err instanceof ReleaseStorageError && err.code === 'NETWORK_ERROR',
    );
  });

  it('rejects a malformed API payload instead of returning bad data', async () => {
    nextResponse = jsonResponse(200, { data: [{ ...RELEASE, status: 'bogus' }] });

    await assert.rejects(
      () => releaseService.getAll(),
      (err) => err instanceof ReleaseStorageError && err.code === 'INVALID_RESPONSE',
    );
  });
});
