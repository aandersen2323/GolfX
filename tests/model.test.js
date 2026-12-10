import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultCorners, defaults, divotFor, initialState, presets, projectionMatrix, shotShape, surfaces, transition } from '../src/model.js';

const makeShot = (preset, id = 1) => {
  const raw = { ...presets[preset], x: 1, y: -2, target: 15, hand: 'right' };
  return { id, raw, divot: divotFor(raw, defaults, 123) };
};

test('a seed produces repeatable geometry and material-specific debris', () => {
  const sand = makeShot('Bunker').divot;
  assert.deepEqual(sand, makeShot('Bunker').divot);
  assert.equal(sand.material, 'sand');
  assert.deepEqual(sand.origin, { x: 1, y: -2 });
  assert.equal(sand.angle, 19 * Math.PI / 180);
  assert.ok(sand.particles.length > 0);
  assert.ok(sand.length > 0);
  assert.notDeepEqual(sand, divotFor(makeShot('Bunker').raw, defaults, 124));
});

test('driver, putt, invalid and missing readings produce no divot', () => {
  for (const preset of ['Driver', 'Putt', 'Invalid shot', 'Thin iron']) assert.equal(makeShot(preset).divot, null);
  assert.equal(divotFor({ ...makeShot('Solid iron').raw, speed: null }, defaults, 123), null);
});

test('zero-intensity defaults for natural turf', () => {
  for (const surface of ['tee', 'par3', 'green', 'fairway']) assert.equal(surfaces[surface].intensity, 0);
});

test('shape reverses for mirrored handedness and missing data remains unavailable', () => {
  assert.equal(shotShape({ launch: 3, axis: -7, hand: 'right' }), 'Push draw');
  assert.equal(shotShape({ launch: -3, axis: 7, hand: 'left' }), 'Push draw');
  assert.equal(shotShape({ launch: null, axis: 0 }), 'Unavailable');
});

test('a duplicate or stale completion cannot change the active animation', () => {
  const shot = makeShot('Solid iron');
  const first = transition(initialState(), { type: 'shot', shot });
  assert.equal(transition(first, { type: 'shot', shot }), first);
  assert.equal(transition(first, { type: 'settled', id: 2 }), first);
  assert.equal(transition(first, { type: 'settled', id: 1 }).phase, 'Shot analysis');
});

test('practice accumulates marks and replay stays out of shot counts', () => {
  let state = transition(initialState(), { type: 'mode', mode: 'Practice' });
  for (let id = 1; id <= 2; id++) {
    state = transition(state, { type: 'shot', shot: makeShot('Solid iron', id) });
    state = transition(state, { type: 'ready' });
  }
  assert.equal(state.marks.length, 2);
  state = transition(state, { type: 'replay', shot: state.shots[0] });
  assert.equal(state.marks.length, 1);
  assert.equal(state.shots.length, 2);
  assert.equal(transition(state, { type: 'ready' }).marks.length, 0);
});

test('four-corner homography maps all four physical footprint corners', () => {
  assert.deepEqual(projectionMatrix(defaultCorners).map((n) => n || 0), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const corners = [[15, 10], [64, 5], [88, 91], [20, 75]];
  const [a, b, c, d, e, f, g, h] = projectionMatrix(corners);
  const points = [[0, 0], [1, 0], [1, 1], [0, 1]];
  points.forEach(([x, y], index) => {
    const divisor = g * x + h * y + 1;
    assert.ok(Math.abs((a * x + b * y + c) / divisor - corners[index][0] / 100) < 1e-10);
    assert.ok(Math.abs((d * x + e * y + f) / divisor - corners[index][1] / 100) < 1e-10);
  });
  assert.equal(projectionMatrix([[0, 0], [100, 100], [0, 100], [100, 0]]), null);
});
