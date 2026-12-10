import { clubs, defaultCorners, defaults, divotFor, initialState, presets, projectionMatrix, shotShape, surfaces, transition } from './model.js';
import { createRenderer } from './renderer.js';

const byId = (id) => document.getElementById(id);
const form = byId('shot-form');
const output = byId('output-form');
const preset = byId('preset');
const stage = byId('stage');
const canvas = byId('floor');
const project = byId('project');
const rangeSpecs = {
  length: ['Length', 0.25, 2], width: ['Width', 0.25, 2], depth: ['Apparent depth', 0, 2],
  debris: ['Debris', 0, 2], firmness: ['Firmness', 0, 1],
};
const settingsKey = 'golffx.projection.v1';
let state = initialState();
let tuning = { ...defaults };
let surface = 'fairway';
let blackout = false;
let storageStatus = 'Available';
let previousProjectionMode;
let outputWindow;
let channel;
let outputFrame;
const channelId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
const outputDefaults = { x: 0, y: 0, target: 0, darkZone: 2, guides: false, postOnly: false, calibrate: false, physicalWidth: 960 / 17, physicalHeight: 520 / 17 };
let settings = { ...outputDefaults, intensity: {}, corners: defaultCorners };

try {
  const saved = JSON.parse(localStorage.getItem(settingsKey));
  if (saved && typeof saved === 'object') settings = { ...settings, ...saved };
  if (!projectionMatrix(settings.corners)) settings.corners = defaultCorners;
  if (!settings.intensity || typeof settings.intensity !== 'object') settings.intensity = {};
} catch {
  storageStatus = 'Settings unavailable';
}

const cornerInputs = ['Top left', 'Top right', 'Bottom right', 'Bottom left'].map((name) => {
  return ['X', 'Y'].map((axis) => {
    const label = document.createElement('label');
    label.textContent = `${name} ${axis} (%)`;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = 0;
    input.max = 100;
    input.step = 0.1;
    input.required = true;
    input.addEventListener('input', () => cornerInputs[0][0].setCustomValidity(''));
    label.append(input);
    byId('corner-inputs').append(label);
    return input;
  });
});

function fillSelect(element, entries) {
  for (const [value, label] of entries) element.add(new Option(label, value));
}

fillSelect(byId('surface'), Object.entries(surfaces).map(([key, item]) => [key, item.label]));
fillSelect(byId('club'), Object.entries(clubs).map(([key, item]) => [key, item[0]]));
fillSelect(preset, [...Object.keys(presets).map((key) => [key, key]), ['custom', 'Custom']]);
for (const [key, [label, min, max]] of Object.entries(rangeSpecs)) {
  const element = document.createElement('label');
  element.className = 'slider';
  element.append(label);
  const value = document.createElement('output');
  const input = document.createElement('input');
  input.id = `tuning-${key}`;
  input.type = 'range';
  input.min = min;
  input.max = max;
  input.step = 0.05;
  value.htmlFor = input.id;
  element.append(value, input);
  byId('tuners').append(element);
  input.addEventListener('input', () => {
    tuning[key] = input.valueAsNumber;
    value.value = tuning[key].toFixed(2);
  });
}

function syncTuners() {
  for (const key of Object.keys(rangeSpecs)) {
    const input = byId(`tuning-${key}`);
    input.value = tuning[key];
    input.previousElementSibling.value = tuning[key].toFixed(2);
  }
}
syncTuners();

function intensityFor(key) {
  return settings.intensity[key] ?? surfaces[key].intensity;
}

function syncSettings() {
  for (const [key, fallback] of Object.entries(outputDefaults)) {
    const field = output.elements.namedItem(key);
    const value = settings[key] ?? fallback;
    if (field.type === 'checkbox') field.checked = value === true;
    else field.value = value;
  }
  cornerInputs.forEach((pair, i) => pair.forEach((input, axis) => { input.value = settings.corners[i][axis]; }));
  output.elements.namedItem('intensity').value = intensityFor(surface);
}

function changeSurface(key) {
  surface = key;
  state = transition(state, { type: 'reset' });
  syncSettings();
}

function loadPreset(key) {
  const shot = presets[key];
  if (!shot) return;
  for (const [name, value] of Object.entries(shot)) {
    const control = form.elements.namedItem(name);
    if (control) control.value = value ?? '';
  }
  if (surface !== shot.surface) changeSurface(shot.surface);
  refresh();
}

const render = createRenderer(canvas, (id) => dispatch({ type: 'settled', id }));
const format = (value, digits = 1) => Number.isFinite(value) ? value.toFixed(digits) : '—';
function dispatch(event) {
  state = transition(state, event);
  refresh();
}

function refresh() {
  const active = state.replay ? state.selected.raw : null;
  const shownSurface = active?.surface ?? surface;
  const usingProjector = project.checked || document.fullscreenElement === stage;
  stage.dataset.blackout = blackout;
  stage.dataset.output = usingProjector;
  stage.style.setProperty('--six-inch-width', `${600 / settings.physicalWidth}%`);
  const mode = usingProjector ? `Projector output · ${intensityFor(shownSurface)}%` : 'Physical turf preview';
  byId('preview-label').textContent = `${surfaces[shownSurface].label} · ${mode}`;
  byId('phase').textContent = (blackout ? 'Blackout' : state.phase).toUpperCase();
  byId('blackout').setAttribute('aria-pressed', blackout);
  const view = {
    ...settings,
    ...(active ? { x: active.x, y: active.y, target: active.target } : {}),
    surface: shownSurface, intensity: intensityFor(shownSurface), project: usingProjector, blackout,
  };
  render(view, state);
  outputFrame = { view: { ...view, project: true }, state: {
    phase: state.phase, marks: state.marks, animate: state.animate, selected: state.selected && { id: state.selected.id },
  } };
  channel?.postMessage({ type: 'frame', frame: outputFrame });
  updateMetrics();
  if (location.hash === '#history') updateHistory();
  if (location.hash === '#diagnostics') updateDiagnostics();
}

function updateMetrics() {
  const selected = state.selected;
  const values = [
    ['Club path', selected?.raw.path, '°'],
    ['Attack angle', selected?.raw.attack, '°'],
    ['Ball speed', selected?.raw.ballSpeed, ' mph'],
    ['Divot length', selected ? selected.divot?.length ?? 0 : null, ' in'],
  ];
  byId('shot-summary').textContent = selected
    ? `${state.replay ? 'Historical replay' : 'Simulated'} · ${clubs[selected.raw.club][0]} · ${surfaces[selected.raw.surface].label}`
    : 'Run a shot to see delivery and the estimated divot.';
  byId('shape').textContent = selected ? selected.shape : '—';
  byId('metrics').replaceChildren(...values.map(([label, amount, unit]) => {
    const box = document.createElement('div');
    box.className = 'metric';
    const title = document.createElement('span');
    title.textContent = label;
    const value = document.createElement('strong');
    value.textContent = format(amount);
    if (Number.isFinite(amount)) {
      const units = document.createElement('small');
      units.textContent = unit;
      value.append(units);
    }
    box.append(title, value);
    return box;
  }));
}

function updateHistory() {
  const count = state.shots.length;
  const paths = state.shots.map((shot) => shot.raw.path).filter(Number.isFinite);
  const average = paths.length ? paths.reduce((sum, value) => sum + value, 0) / paths.length : null;
  byId('session-stats').textContent = `${count} simulated ${count === 1 ? 'shot' : 'shots'} · Average club path ${format(average)}${paths.length ? '°' : ''}`;
  byId('download').disabled = !count;
  const rows = state.shots.map((shot) => {
    const row = document.createElement('div');
    row.className = 'history-row';
    const title = document.createElement('strong');
    title.textContent = clubs[shot.raw.club][0];
    const surfaceLabel = document.createElement('span');
    surfaceLabel.textContent = surfaces[shot.raw.surface].label;
    const shape = document.createElement('span');
    shape.textContent = shot.shape;
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.textContent = 'Replay';
    replay.addEventListener('click', () => {
      location.hash = 'simulation';
      dispatch({ type: 'replay', shot });
    });
    row.append(title, surfaceLabel, shape, replay);
    return row;
  });
  const empty = document.createElement('p');
  empty.className = 'empty';
  empty.textContent = 'No simulated shots in this session.';
  byId('history-list').replaceChildren(...(count ? rows : [empty]));
}

function updateDiagnostics() {
  const items = {
    'Event source': 'Local simulator', GSPro: 'Disconnected', Uneekor: 'Disconnected',
    'Output renderer': `Canvas 2D · ${canvas.width} × ${canvas.height}`,
    'Projection state': blackout ? 'Blacked out' : state.phase,
    'Settings storage': storageStatus, Calibration: 'User-configured footprint · physical accuracy unverified',
  };
  byId('diagnostic-list').replaceChildren(...Object.entries(items).map(([key, value]) => {
    const pair = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = key;
    description.textContent = value;
    pair.append(term, description);
    return pair;
  }));
}

function navigate() {
  const pages = [...document.querySelectorAll('nav a[data-page]')];
  const active = pages.find((link) => location.hash === link.getAttribute('href')) ?? pages[0];
  for (const link of pages) {
    const selected = link === active;
    byId(link.dataset.page).hidden = !selected;
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  byId('breadcrumb').textContent = active.lastChild.textContent.trim();
  refresh();
}

preset.addEventListener('change', () => loadPreset(preset.value));
form.addEventListener('input', (event) => {
  if (event.target === preset) return;
  if (event.target.name !== 'seed') preset.value = 'custom';
  if (event.target.name === 'surface') {
    changeSurface(event.target.value);
    refresh();
  }
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const raw = { x: settings.x, y: settings.y, target: settings.target, invalid: preset.value === 'Invalid shot' };
  for (const name of ['surface', 'club', 'hand']) raw[name] = form.elements.namedItem(name).value;
  for (const name of ['attack', 'path', 'speed', 'ballSpeed', 'face', 'launch', 'spin', 'axis', 'impactX', 'impactY']) {
    const value = form.elements.namedItem(name).valueAsNumber;
    raw[name] = Number.isFinite(value) ? value : null;
  }
  const suppliedSeed = form.elements.namedItem('seed').valueAsNumber;
  const seed = Number.isFinite(suppliedSeed) ? suppliedSeed : crypto.getRandomValues(new Uint32Array(1))[0];
  const shot = {
    id: globalThis.crypto.randomUUID?.() ?? `simulation-${Date.now()}-${state.shots.length}`,
    timestamp: new Date().toISOString(), source: 'simulation', raw, seed, tuning: { ...tuning },
    shape: shotShape(raw), divot: divotFor(raw, tuning, seed),
  };
  dispatch({ type: 'shot', shot });
});

byId('mode').addEventListener('change', (event) => dispatch({ type: 'mode', mode: event.target.value }));
byId('ready').addEventListener('click', () => dispatch({ type: 'ready' }));
byId('clear').addEventListener('click', () => dispatch({ type: 'reset' }));
byId('reset-tuning').addEventListener('click', () => { tuning = { ...defaults }; syncTuners(); });
project.addEventListener('change', refresh);

function setBlackout(value) {
  blackout = value;
  refresh();
}
function toggleBlackout() {
  setBlackout(!blackout);
}
byId('blackout').addEventListener('click', toggleBlackout);
document.addEventListener('keydown', (event) => {
  if (event.code === 'KeyB' && !event.repeat && !event.ctrlKey && !event.metaKey &&
      !['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) setBlackout(true);
});

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }
  previousProjectionMode = project.checked;
  try {
    await stage.requestFullscreen();
    canvas.focus({ preventScroll: true });
  } catch {
    previousProjectionMode = undefined;
    project.checked = true;
    refresh();
  }
}
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && previousProjectionMode !== undefined) {
    project.checked = previousProjectionMode;
    previousProjectionMode = undefined;
  }
  refresh();
});
byId('fullscreen').addEventListener('click', toggleFullscreen);
byId('open-output').addEventListener('click', () => {
  if (typeof BroadcastChannel !== 'function') {
    byId('output-status').textContent = 'Use fullscreen from the Floor preview on this browser.';
    return;
  }
  channel ??= new BroadcastChannel(`golffx-output-${channelId}`);
  channel.onmessage = ({ data }) => {
    if (data.type === 'ready') channel.postMessage({ type: 'frame', frame: outputFrame });
    if (data.type === 'blackout') setBlackout(true);
  };
  if (!outputWindow || outputWindow.closed) {
    outputWindow = window.open(`/output?session=${channelId}`, `golffx-output-${channelId}`, 'popup,width=1000,height=600');
  }
  byId('output-status').textContent = outputWindow ? 'Output window opened.' : 'Allow pop-ups for GolfFX and try again.';
  outputWindow?.focus();
});
setInterval(() => {
  if (outputWindow && !outputWindow.closed) channel.postMessage({ type: 'heartbeat' });
}, 500);

output.addEventListener('submit', (event) => {
  event.preventDefault();
  const corners = cornerInputs.map((pair) => pair.map((input) => input.valueAsNumber));
  if (!projectionMatrix(corners)) {
    cornerInputs[0][0].setCustomValidity('Use four corners in clockwise order with a clear area between them.');
    byId('save-status').textContent = 'Corner positions must form a valid projection footprint.';
    return;
  }
  settings.corners = corners;
  for (const [key, fallback] of Object.entries(outputDefaults)) {
    const input = output.elements.namedItem(key);
    settings[key] = input.type === 'checkbox' ? input.checked : input.value === '' ? fallback : input.valueAsNumber;
  }
  settings.intensity[surface] = output.elements.namedItem('intensity').valueAsNumber;
  if (!Number.isFinite(settings.intensity[surface])) delete settings.intensity[surface];
  try {
    localStorage.setItem(settingsKey, JSON.stringify(settings));
    storageStatus = 'Settings saved locally';
  } catch {
    storageStatus = 'Settings retained for this page only';
  }
  byId('save-status').textContent = storageStatus;
  refresh();
});
byId('download').addEventListener('click', () => {
  const body = new Blob([JSON.stringify(state.shots, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(body);
  link.download = 'golffx-simulated-shots.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
window.addEventListener('hashchange', navigate);
syncSettings();
loadPreset('Solid iron');
navigate();
