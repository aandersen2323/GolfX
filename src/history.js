import { clubs, defaults, divotFor, shotShape, surfaces } from './model.js';

export const historyKey = 'golffx.history.v1';
export const historyLimit = 500;

export function encodeHistory(shots) {
  return JSON.stringify(shots.slice(0, historyLimit).map(({ id, raw, timestamp, source, seed, tuning }) =>
    ({ id, raw, timestamp, source, seed, tuning })));
}

export function decodeHistory(serialized) {
  if (serialized === null) return [];
  const records = JSON.parse(serialized);
  if (!Array.isArray(records)) throw new TypeError('Shot history is not a list');
  const seen = new Set();
  const shots = [];
  for (const record of records.slice(0, historyLimit)) {
    if (!record || record.source !== 'simulation' || typeof record.id !== 'string' ||
        seen.has(record.id) || !Number.isInteger(record.seed) || record.seed < 0 || record.seed > 0xffffffff ||
        !record.raw || !Object.hasOwn(clubs, record.raw.club) || !Object.hasOwn(surfaces, record.raw.surface) || record.raw.invalid ||
        !['x', 'y', 'target'].every((key) => Number.isFinite(record.raw[key]))) continue;
    seen.add(record.id);
    const tuning = Object.fromEntries(Object.entries(defaults).map(([key, value]) => {
      const saved = record.tuning?.[key];
      return [key, Number.isFinite(saved) && saved >= 0 && saved <= 2 ? saved : value];
    }));
    shots.push({ ...record, tuning, shape: shotShape(record.raw), divot: divotFor(record.raw, tuning, record.seed) });
  }
  return shots;
}
