import { initialState, projectionMatrix } from './model.js';
import { createRenderer } from './renderer.js';

const canvas = document.getElementById('output-floor');
const blank = { blackout: true, project: true };
let lastSignal = 0;
let frame;

function paint() {
  if (!frame) return;
  const { view, state } = frame;
  fitProjection(view.corners);
  render(view, state);
}

function fitProjection(corners) {
  const transform = projectionMatrix(corners);
  if (!transform) return;
  const [a, b, c, d, e, f, g, h] = transform;
  const w = canvas.offsetWidth;
  const height = canvas.offsetHeight;
  if (!w || !height) return;
  canvas.style.transform = `matrix3d(${[
    a, d * height / w, 0, g / w,
    b * w / height, e, 0, h / height,
    0, 0, 1, 0,
    c * w, f * height, 0, 1,
  ].join(',')})`;
}
new ResizeObserver(() => {
  if (frame) fitProjection(frame.view.corners);
}).observe(canvas);

const render = createRenderer(canvas, () => {
  frame.state.animate = false;
  render(frame.view, frame.state);
});
render(blank, initialState());

const session = new URLSearchParams(location.search).get('session');
const channel = session && new BroadcastChannel(`golffx-output-${session}`);
if (channel) {
  channel.onmessage = ({ data }) => {
    if (data.type === 'heartbeat') {
      if (!frame) channel.postMessage({ type: 'ready' });
      lastSignal = performance.now();
    }
    if (data.type === 'frame') {
      lastSignal = performance.now();
      frame = data.frame;
      paint();
    }
  };
  channel.postMessage({ type: 'ready' });
  setInterval(() => {
    if (frame && performance.now() - lastSignal > 2500) {
      frame = undefined;
      render(blank, initialState());
    }
  }, 250);
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    document.getElementById('output-fullscreen').textContent = 'Fullscreen unavailable';
  }
}

document.getElementById('output-fullscreen').addEventListener('click', toggleFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey) return;
  if (event.code === 'KeyF') toggleFullscreen();
  if (event.code === 'KeyB') channel?.postMessage({ type: 'blackout' });
});
