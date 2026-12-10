import { clubs } from './model.js';

export const metrics = [
  ['ballSpeed', 'Ball speed', 'mph', 1],
  ['speed', 'Club speed', 'mph', 1],
  ['smash', 'Smash factor', '', 2],
  ['path', 'Club path', '°', 1],
  ['faceToPath', 'Face to path', '°', 1],
  ['attack', 'Attack angle', '°', 1],
  ['launch', 'Horizontal launch', '°', 1],
  ['spin', 'Total spin', 'rpm', 0],
];

export function delivery(raw) {
  const { speed, ballSpeed, face, path } = raw;
  return {
    ...raw,
    smash: Number.isFinite(speed) && speed > 0 && Number.isFinite(ballSpeed) ? ballSpeed / speed : null,
    faceToPath: Number.isFinite(face) && Number.isFinite(path) ? face - path : null,
  };
}

export function sessionSummary(shots, club = '') {
  const selection = shots.filter((shot) => !shot.raw.invalid && (!club || shot.raw.club === club));
  const measured = selection.map(({ raw }) => delivery(raw));
  const averages = Object.fromEntries(metrics.map(([key]) => {
    const readings = measured.map((raw) => raw[key]).filter(Number.isFinite);
    const mean = readings.length ? readings.reduce((sum, value) => sum + value, 0) / readings.length : null;
    return [key, { mean, count: readings.length }];
  }));
  const shapes = new Map();
  for (const { shape } of selection) shapes.set(shape, (shapes.get(shape) ?? 0) + 1);
  return {
    count: selection.length,
    averages,
    latest: selection[0] ? { ...measured[0], shape: selection[0].shape } : null,
    distribution: [...shapes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    impact: measured.filter((raw) => Number.isFinite(raw.impactX) && Number.isFinite(raw.impactY))
      .map(({ impactX, impactY }) => [impactX, impactY]),
    trend: measured.slice(0, 24).reverse().map(({ path, faceToPath }) => ({ path, faceToPath })),
  };
}

const format = (number, places) => Number.isFinite(number) ? number.toFixed(places) : '—';
function node(tag, content, className) {
  const element = document.createElement(tag);
  element.textContent = content;
  if (className) element.className = className;
  return element;
}

function graph(root) {
  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = 240;
  canvas.setAttribute('aria-hidden', 'true');
  root.append(canvas);
  return canvas.getContext('2d');
}

function drawImpact(root, points) {
  if (!points.length) {
    root.append(node('p', 'Impact coordinates unavailable.', 'empty'));
    return;
  }
  const ctx = graph(root);
  ctx.fillStyle = '#242c21';
  ctx.beginPath();
  ctx.roundRect(40, 26, 460, 188, 46);
  ctx.fill();
  ctx.strokeStyle = '#60705a';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(40, 120);
  ctx.lineTo(500, 120);
  ctx.moveTo(270, 26);
  ctx.lineTo(270, 214);
  ctx.stroke();
  for (const [x, y] of points) {
    ctx.fillStyle = '#c7f39a99';
    ctx.beginPath();
    ctx.arc(270 + x * 3.5, 120 - y * 2.15, 5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = '#b4bfaf';
  ctx.font = '13px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('Lateral offset (mm)', 270, 235);
}

function drawTrend(root, series) {
  const keys = [['path', '#bdec8b'], ['faceToPath', '#f2b992']];
  const values = series.flatMap((row) => keys.map(([key]) => row[key])).filter(Number.isFinite);
  if (!values.length) {
    root.append(node('p', 'Delivery angles unavailable.', 'empty'));
    return;
  }
  const ctx = graph(root);
  const range = Math.max(4, ...values.map(Math.abs));
  ctx.strokeStyle = '#60705a';
  ctx.beginPath();
  ctx.moveTo(40, 120);
  ctx.lineTo(510, 120);
  ctx.stroke();
  ctx.fillStyle = '#b4bfaf';
  ctx.font = '13px system-ui';
  ctx.fillText('0°', 15, 124);
  for (const [key, color] of keys) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    let previous;
    for (const [i, row] of series.entries()) {
      if (!Number.isFinite(row[key])) {
        previous = undefined;
        continue;
      }
      const point = [series.length === 1 ? 270 : 45 + i * 460 / (series.length - 1), 120 - row[key] * 88 / range];
      if (previous) {
        ctx.beginPath();
        ctx.moveTo(...previous);
        ctx.lineTo(...point);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(...point, 4, 0, 2 * Math.PI);
      ctx.fill();
      previous = point;
    }
  }
}

export function renderAnalytics(root, summary) {
  root.replaceChildren();
  if (!summary?.count) {
    root.append(node('p', 'No shots match this view. Run a simulated shot in the studio.', 'empty'));
    return;
  }
  const tiles = node('div', '', 'analytics-tiles');
  for (const [key, label, units, digits] of metrics) {
    const latest = summary.latest[key];
    const { mean, count } = summary.averages[key];
    const tile = node('div', '', 'metric card');
    tile.append(node('span', label), node('strong', `${format(latest, digits)}${Number.isFinite(latest) && units ? ' ' + units : ''}`),
      node('small', count ? `Average ${format(mean, digits)} · ${count}` : 'Average unavailable'));
    tiles.append(tile);
  }
  const panels = node('div', '', 'analytics-panels');
  const section = (title, detail) => {
    const panel = node('section', '', 'card analytics-panel');
    panel.append(node('h2', title), node('p', detail));
    panels.append(panel);
    return panel;
  };
  drawTrend(section('Delivery trend', 'Club path in green · Face to path in peach'), summary.trend);
  drawImpact(section('Impact location', `${summary.impact.length} shots with both impact coordinates`), summary.impact);
  const shape = section('Shot shapes', 'Classified from simulated launch and spin axis');
  const distribution = document.createElement('ul');
  for (const [label, count] of summary.distribution) {
    const row = node('li', label);
    row.append(node('strong', count));
    distribution.append(row);
  }
  shape.append(distribution);
  const latest = `Latest · ${clubs[summary.latest.club][0]} · ${summary.latest.shape}`;
  root.append(node('p', `${summary.count} simulated ${summary.count === 1 ? 'shot' : 'shots'} · ${latest}`, 'analytics-count'), tiles, panels);
}
