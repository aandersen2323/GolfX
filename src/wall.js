import { renderAnalytics } from './analytics.js';

const session = new URLSearchParams(location.search).get('session');
const status = document.getElementById('wall-status');
const root = document.getElementById('wall-metrics');
const fullscreen = document.getElementById('wall-fullscreen');
let lastSignal = 0;
let connected = false;

if (session) {
  const channel = new BroadcastChannel(`golffx-output-${session}`);
  channel.onmessage = ({ data }) => {
    if (data.type === 'heartbeat') {
      if (!connected) channel.postMessage({ type: 'ready', display: 'wall' });
      lastSignal = performance.now();
    }
    if (data.type === 'analytics') {
      lastSignal = performance.now();
      connected = true;
      status.textContent = 'Simulation mode';
      renderAnalytics(root, data.summary);
    }
  };
  channel.postMessage({ type: 'ready', display: 'wall' });
  setInterval(() => {
    if (connected && performance.now() - lastSignal > 3500) {
      connected = false;
      status.textContent = 'Studio disconnected · Last received data';
    }
  }, 500);
}
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.textContent = 'Fullscreen unavailable';
  }
});
