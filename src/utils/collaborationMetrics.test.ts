import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSquadCsvFilename,
  escapeCsvCell,
  filterPaletteCommands,
  getCollaborationSnapshot,
  serializeSquadRowsToCsv,
  sortSquadRows,
  type PaletteCommand,
} from './collaborationMetrics';

test('getCollaborationSnapshot returns timeframe and squad scoped metrics', () => {
  const all7d = getCollaborationSnapshot('7d', 'all');
  assert.equal(all7d.metrics.length, 4);
  assert.equal(all7d.squadRows.length, 3);
  assert.equal(all7d.velocitySeries.length, 7);

  const core90d = getCollaborationSnapshot('90d', 'core-api');
  assert.equal(core90d.squadRows.length, 1);
  assert.equal(core90d.squadRows[0].squad, 'Core API');
  assert.equal(core90d.velocitySeries.length, 3);
});

test('sortSquadRows sorts numeric and text squad columns cleanly', () => {
  const rows = getCollaborationSnapshot('7d', 'all').squadRows;
  assert.deepEqual(
    sortSquadRows(rows, 'prThroughput', 'desc').map((r) => r.squad),
    ['Web Application', 'Core API', 'Platform Infra']
  );
  assert.deepEqual(
    sortSquadRows(rows, 'medianReviewTime', 'asc').map((r) => r.squad),
    ['Platform Infra', 'Core API', 'Web Application']
  );
  assert.deepEqual(
    sortSquadRows(rows, 'ciPassRate', 'desc').map((r) => r.squad),
    ['Platform Infra', 'Web Application', 'Core API']
  );
  assert.deepEqual(
    sortSquadRows(rows, 'squad', 'asc').map((r) => r.squad),
    ['Core API', 'Platform Infra', 'Web Application']
  );
});

test('filterPaletteCommands filters by label, description, or keywords', () => {
  const sample: PaletteCommand[] = [
    {
      id: 'nav-analyzer',
      label: 'Go to Bottleneck Analyzer',
      description: 'Inspect CI slowdowns',
      group: 'Navigate',
      keywords: ['yaml', 'ci'],
    },
    {
      id: 'act-theme',
      label: 'Toggle Dark / Light Theme',
      description: 'Switch appearance',
      group: 'Actions',
      keywords: ['dark', 'light', 'appearance'],
    },
  ];

  assert.equal(filterPaletteCommands(sample, '').length, 2);
  assert.deepEqual(
    filterPaletteCommands(sample, 'yaml').map((c) => c.id),
    ['nav-analyzer']
  );
  assert.deepEqual(
    filterPaletteCommands(sample, 'dark').map((c) => c.id),
    ['act-theme']
  );
  assert.equal(filterPaletteCommands(sample, 'nonexistent').length, 0);
});

test('serializeSquadRowsToCsv formats current squad performance rows and escapes cells safely', () => {
  const snapshot = getCollaborationSnapshot('30d', 'all');
  const sorted = sortSquadRows(snapshot.squadRows, 'prThroughput', 'desc');
  const csv = serializeSquadRowsToCsv(sorted, '30d');
  const lines = csv.trim().split('\n');

  assert.equal(
    lines[0],
    'Engineering Squad,Timeframe,Merged PRs,Review Time,Deploy Freq,CI Pass Rate'
  );
  assert.equal(lines.length, 4);
  assert.equal(lines[1], 'Web Application,30d,374,22m,3.9 / day,99.0%');
  assert.equal(escapeCsvCell('Core, "API"'), '"Core, ""API"""');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(
    buildSquadCsvFilename('30d', 'core-api'),
    'pulsecode-squad-productivity-core-api-30d.csv'
  );
});

