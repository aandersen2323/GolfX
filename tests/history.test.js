import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeHistory, encodeHistory } from '../src/history.js';
import { defaults, divotFor, presets } from '../src/model.js';
import { delivery, sessionSummary } from '../src/analytics.js';

const raw = { ...presets['Solid iron'], x: 0, y: 0, target: 0, hand: 'right' };
const shot = { id: 'a', source: 'simulation', timestamp: '2026-12-10T00:00:00Z', seed: 12,
  raw, tuning: defaults, shape: 'draw', divot: divotFor(raw, defaults, 12) };

test('saved history preserves raw inputs and reconstructs the seeded render', () => {
  const saved = encodeHistory([shot]);
  assert.equal(JSON.parse(saved)[0].divot, undefined);
  assert.deepEqual(decodeHistory(saved), [shot]);
  assert.deepEqual(decodeHistory(encodeHistory([shot, shot, { ...shot, id: 'b', source: 'live' }])), [shot]);
  assert.deepEqual(decodeHistory(null), []);
});

test('missing values are excluded independently and club filtering preserves records', () => {
  const other = { ...shot, id: 'b', raw: { ...raw, path: null, ballSpeed: 90, speed: 0, impactX: null } };
  const wedge = { ...shot, id: 'c', raw: { ...raw, club: 'wedge', ballSpeed: 65 } };
  const report = sessionSummary([shot, other, wedge], 'mid');
  assert.equal(report.count, 2);
  assert.deepEqual(report.averages.path, { mean: 2.4, count: 1 });
  assert.deepEqual(report.averages.ballSpeed, { mean: 104.5, count: 2 });
  assert.equal(report.impact.length, 1);
  assert.equal(delivery(other.raw).smash, null);
  assert.equal(delivery(other.raw).faceToPath, null);
  assert.deepEqual(report.distribution, [['draw', 2]]);
});
