import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { closeViteTestServer, loadTsModule } from './loadModule.mjs';

let utils;

function offsetISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

describe('releaseUtils', () => {
  before(async () => {
    utils = await loadTsModule('/src/utils/releaseUtils.ts');
  });

  after(async () => {
    await closeViteTestServer();
  });

  it('generates distinct deliverable IDs across rapid consecutive calls', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i += 1) {
      ids.add(utils.createUniqueId('del'));
    }
    assert.equal(ids.size, 100);
  });

  it('validates real calendar dates and rejects impossible dates', () => {
    assert.equal(utils.isValidCalendarDate('2024-02-29'), true);
    assert.equal(utils.isValidCalendarDate('2026-12-12'), true);
    assert.equal(utils.isValidCalendarDate('2026-02-29'), false);
    assert.equal(utils.isValidCalendarDate('2026-02-31'), false);
    assert.equal(utils.isValidCalendarDate('2026-13-01'), false);
    assert.equal(utils.isValidCalendarDate(''), false);
  });

  it('calculates deliverable readiness consistently for zero deliverables', () => {
    assert.deepEqual(utils.getDeliverableStats([], 'concept'), {
      completed: 0,
      total: 0,
      percent: 0,
      hasDeliverables: false,
    });
    assert.deepEqual(utils.getDeliverableStats([], 'released'), {
      completed: 0,
      total: 0,
      percent: 100,
      hasDeliverables: false,
    });
    assert.deepEqual(
      utils.getDeliverableStats(
        [
          { id: '1', label: 'A', completed: true },
          { id: '2', label: 'B', completed: false },
          { id: '3', label: 'C', completed: true },
        ],
        'in-production',
      ),
      {
        completed: 2,
        total: 3,
        percent: 67,
        hasDeliverables: true,
      },
    );
  });

  it('computes due metadata and overdue flags accurately', () => {
    assert.deepEqual(utils.getDueMeta(offsetISO(-2), 'in-production'), {
      label: 'Overdue 2d',
      urgency: 'overdue',
    });
    assert.deepEqual(utils.getDueMeta(offsetISO(0), 'scheduled'), {
      label: 'Due today',
      urgency: 'soon',
    });
    assert.deepEqual(utils.getDueMeta(offsetISO(-5), 'released'), {
      label: 'Shipped',
      urgency: 'released',
    });
    assert.equal(
      utils.isDueWithinDays({ status: 'scheduled', targetDate: offsetISO(10) }, 14),
      true,
    );
    assert.equal(
      utils.isDueWithinDays({ status: 'released', targetDate: offsetISO(2) }, 14),
      false,
    );
    assert.equal(
      utils.isOverdue({ status: 'in-production', targetDate: offsetISO(-1) }),
      true,
    );
  });

  it('generates next sequential SF catalog code', () => {
    const code = utils.generateNextCatalogCode([
      { catalogCode: 'SF-004' },
      { catalogCode: 'SF-011' },
    ]);
    assert.equal(code, 'SF-012');
  });

  it('filters and sorts releases across search, medium, status, and timeframe', () => {
    const sample = [
      {
        id: '1',
        catalogCode: 'SF-001',
        title: 'Beta Film',
        medium: 'film',
        status: 'in-production',
        lead: 'Mira',
        targetDate: '2026-12-20',
        channels: ['Vimeo'],
        aiTools: ['Runway Gen-4'],
        deliverables: [{ id: 'd1', label: 'Lock', completed: false }],
      },
      {
        id: '2',
        catalogCode: 'SF-002',
        title: 'Alpha Track',
        medium: 'music',
        status: 'released',
        lead: 'Kaelen',
        targetDate: '2026-12-01',
        channels: ['Spotify'],
        aiTools: ['Suno'],
        deliverables: [{ id: 'd2', label: 'Master', completed: true }],
      },
    ];

    const bySearch = utils.filterAndSortReleases(sample, {
      search: 'runway',
      medium: 'all',
      status: 'all',
      timeframe: 'all',
      sortBy: 'targetDate',
      sortDir: 'asc',
    });
    assert.deepEqual(
      bySearch.map((r) => r.id),
      ['1'],
    );

    const pastOnly = utils.filterAndSortReleases(sample, {
      search: '',
      medium: 'all',
      status: 'all',
      timeframe: 'past',
      sortBy: 'title',
      sortDir: 'asc',
    });
    assert.deepEqual(
      pastOnly.map((r) => r.id),
      ['2'],
    );
  });
});
