export const surfaces = {
  fairway: { label: 'Fairway', intensity: 0, material: 'grass', color: [99, 137, 58] },
  tee: { label: 'Tee box', intensity: 0, material: 'grass', color: [83, 131, 58] },
  par3: { label: 'Par 3 tee', intensity: 0, material: 'grass', color: [83, 131, 58] },
  first: { label: 'First cut', intensity: 15, material: 'grass', color: [105, 135, 58] },
  second: { label: 'Second cut', intensity: 22, material: 'grass', color: [100, 130, 55] },
  rough: { label: 'Rough', intensity: 35, material: 'grass', color: [106, 134, 57] },
  deep: { label: 'Heavy rough', intensity: 50, material: 'grass', color: [81, 111, 46] },
  bunker: { label: 'Bunker', intensity: 85, material: 'sand', color: [194, 160, 110] },
  waste: { label: 'Waste area', intensity: 75, material: 'dirt', color: [134, 105, 75] },
  green: { label: 'Putting', intensity: 0, material: 'grass', color: [103, 149, 72] },
  fringe: { label: 'Fringe', intensity: 15, material: 'grass', color: [90, 128, 53] },
  dirt: { label: 'Dirt', intensity: 65, material: 'dirt', color: [112, 86, 57] },
};

export const clubs = {
  driver: ['Driver', 0, 0], wood: ['Fairway wood', 2, 2], hybrid: ['Hybrid', 4, 3],
  long: ['Long iron', 5, 3], mid: ['Mid iron', 7, 3.5], short: ['Short iron', 8, 4],
  wedge: ['Wedge', 10, 4], putter: ['Putter', 0, 0],
};

const fixture = (surface, club, attack, path, speed, ballSpeed, face, launch, spin, axis, impactX = 0, impactY = 0) =>
  ({ surface, club, attack, path, speed, ballSpeed, face, launch, spin, axis, impactX, impactY });

export const presets = {
  'Solid iron': fixture('fairway', 'mid', -5, 2.4, 86, 119, 0.8, 0.9, 5200, -5),
  'Thin iron': fixture('fairway', 'mid', -1, -2, 85, 113, 1, 1, 3600, 8, 0, -10),
  'Possible heavy iron': fixture('fairway', 'mid', -9, 2, 83, 92, 0, 0, 4800, -4),
  Driver: fixture('tee', 'driver', 4, 3, 106, 154, 1, 2, 2300, -8),
  Wedge: fixture('fairway', 'wedge', -8, -1, 70, 80, -1, -1, 8300, 1),
  Bunker: fixture('bunker', 'wedge', -7, 4, 60, 42, 4, 4, 2500, 5),
  Rough: fixture('rough', 'short', -6, -3, 81, 103, 0, 0, 4900, 9),
  'Deep rough': fixture('deep', 'short', -7, -3, 76, 90, 0, 0, 3800, 10),
  'Waste area': fixture('waste', 'mid', -4, 2, 82, 106, 0, 1, 4100, -6),
  Chip: fixture('fringe', 'wedge', -3, 1, 25, 22, 0, 0, 1500, 0),
  Putt: fixture('green', 'putter', 0, 0, 5, 7, 0, 0, 0, 0),
  'Invalid shot': { ...fixture('fairway', 'mid', null, null, null, null, null, null, null, null), invalid: true },
};

export const lieExamples = Object.freeze({
  fairway: 'Solid iron',
  rough: 'Rough',
  deep: 'Deep rough',
  bunker: 'Bunker',
  second: 'Rough',
  fringe: 'Chip',
  green: 'Putt',
});

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function randomFrom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function divotFor(shot, tuning, seed) {
  const attack = shot.attack;
  const [ , maxLength, maxWidth ] = clubs[shot.club] ?? ['', 0, 0];
  if (shot.invalid || !maxLength || !Number.isFinite(attack) || attack >= -1 || !Number.isFinite(shot.speed)) return null;

  const random = randomFrom(seed);
  const material = surfaces[shot.surface].material;
  const descent = clamp((-attack - 1) / 8, 0, 1);
  const velocity = clamp(shot.speed / 90, 0.12, 1);
  const lowStrike = shot.impactY < -7 ? 0.33 : 1;
  const interaction = descent * velocity * lowStrike;
  const yieldFactor = 1.25 - tuning.firmness * 0.5;
  const length = maxLength * interaction * tuning.length * yieldFactor * (0.85 + random() * 0.3);
  if (length < 0.28) return null;
  const width = maxWidth * Math.sqrt(interaction) * tuning.width * (material === 'sand' ? 1.25 : 1);
  const count = Math.round((material === 'sand' ? 210 : 95) * Math.sqrt(interaction) * tuning.debris);
  return {
    origin: { x: shot.x, y: shot.y },
    angle: (shot.target + (shot.path ?? 0)) * Math.PI / 180,
    length, width, material, seed,
    depth: clamp(interaction * tuning.depth * yieldFactor, 0, 1),
    edges: Array.from({ length: 24 }, () => 0.72 + random() * 0.5),
    particles: Array.from({ length: count }, () => ({
      x: (random() - 0.5) * (1 + width * 2),
      y: 1 + random() * (4 + length * 4),
      z: 4 + random() * 16,
      size: 0.8 + random() * (material === 'sand' ? 2 : 4),
      tone: random(),
    })),
  };
}

export function shotShape(shot) {
  if (shot.invalid || !Number.isFinite(shot.launch) || !Number.isFinite(shot.axis)) return 'Unavailable';
  const hand = shot.hand === 'left' ? -1 : 1;
  const start = shot.launch * hand;
  const curve = shot.axis * hand;
  const direction = start > 1.5 ? 'Push' : start < -1.5 ? 'Pull' : '';
  const magnitude = Math.abs(curve);
  const shape = magnitude < 3 ? '' : magnitude >= 22 ? (curve > 0 ? 'slice' : 'hook')
    : magnitude >= 12 ? (curve > 0 ? 'power fade' : 'strong draw') : (curve > 0 ? 'fade' : 'draw');
  return [direction, shape].filter(Boolean).join(' ') || 'Straight';
}

export const defaults = Object.freeze({ length: 1, width: 1, depth: 1, debris: 1, firmness: 0.5 });
export const initialState = () => ({ phase: 'Ball ready', marks: [], shots: [], selected: null, animate: false, mode: 'Hybrid', replay: false });

export function transition(state, event) {
  switch (event.type) {
    case 'ready':
      return { ...state, phase: 'Ball ready', marks: state.mode === 'Practice' && !state.replay ? state.marks : [], animate: false, replay: false };
    case 'reset':
      return { ...state, phase: 'Ball ready', marks: [], animate: false, replay: false };
    case 'mode':
      return { ...state, mode: event.mode };
    case 'settled':
      return state.selected?.id === event.id && state.animate
        ? { ...state, phase: state.replay ? 'Replay complete' : 'Shot analysis', animate: false } : state;
    case 'shot': {
      if (state.shots.some((shot) => shot.id === event.shot.id)) return state;
      if (event.shot.raw.invalid) return { ...state, phase: 'Invalid shot', animate: false, replay: false };
      const old = state.mode === 'Practice' && !state.replay ? state.marks : [];
      const marks = event.shot.divot ? [...old.slice(-49), event.shot.divot] : old;
      return { ...state, phase: event.shot.divot ? 'Impact animation' : 'Shot analysis', marks,
        shots: [event.shot, ...state.shots], selected: event.shot, animate: Boolean(event.shot.divot), replay: false };
    }
    case 'replay':
      return { ...state, phase: 'Historical replay', marks: event.shot.divot ? [event.shot.divot] : [],
        selected: event.shot, animate: Boolean(event.shot.divot), replay: true };
    default:
      return state;
  }
}

export const defaultCorners = Object.freeze([
  Object.freeze([0, 0]), Object.freeze([100, 0]), Object.freeze([100, 100]), Object.freeze([0, 100]),
]);

// Returns the unit-square-to-quadrilateral homography, in row-major order.
export function projectionMatrix(corners) {
  if (!Array.isArray(corners) || corners.length !== 4 || corners.some((point) =>
    !Array.isArray(point) || point.length !== 2 || point.some((n) => !Number.isFinite(n) || n < 0 || n > 100))) return null;
  const points = corners.map(([x, y]) => [x / 100, y / 100]);
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % 4];
    const [cx, cy] = points[(i + 2) % 4];
    if ((bx - ax) * (cy - by) - (by - ay) * (cx - bx) < 0.005) return null;
  }
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / determinant;
  const h = (dx1 * dy3 - dx3 * dy1) / determinant;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0,
    y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
