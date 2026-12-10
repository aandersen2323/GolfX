import { randomFrom, surfaces } from './model.js';

const width = 960;
const height = 520;
const inch = 17;
const palette = {
  grass: ['#27190b', '#593522', '#9c7043', '#6d843b', '#a1aa64'],
  sand: ['#725332', '#96714a', '#bd9360', '#d2aa75', '#f0c997'],
  dirt: ['#382a1e', '#785239', '#a98055', '#c5a272', '#dac49e'],
};

function texture(surfaceKey) {
  const { material, color } = surfaces[surfaceKey];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const random = randomFrom(62835);
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (x + y * width) * 4;
      const contours = Math.sin(x * 0.042 + y * 0.035) * 4 + Math.sin(x * 0.023 - y * 0.018) * 7
        + Math.sin(y * 0.016 + Math.sin(x * 0.009) * 2) * 8;
      const stripe = material === 'grass' ? Math.tanh(Math.sin((x + y * 0.55) / 96) * 6) * 8 : 0;
      const rake = material === 'sand' ? Math.sin(y * 0.38 + Math.sin(x * 0.016) * 2) * 7 : 0;
      const grain = (random() - 0.54) * 58;
      for (let c = 0; c < 3; c++) image.data[offset + c] = color[c] + contours + stripe + rake + grain;
      image.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  for (let i = 0; i < 24500; i++) {
    const x = random() * width;
    const y = random() * height;
    const size = random() * (surfaceKey === 'deep' ? 9 : surfaceKey === 'rough' ? 6 : 3) + 0.4;
    const noise = Math.sin(x * 0.027 + Math.cos(y * 0.021) * 3) * 0.1 + 0.15;
    ctx.fillStyle = random() > 0.53 ? `rgba(228,216,143,${noise})` : 'rgba(13,18,9,0.22)';
    if (material === 'grass') {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.25, x + size * 0.65, y - size);
      ctx.lineTo(x + 0.9, y);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, size * 0.8, size * 0.5);
    }
  }
  const vignette = ctx.createRadialGradient(480, 210, 35, 480, 240, 610);
  vignette.addColorStop(0, 'transparent');
  vignette.addColorStop(1, '#040804a8');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  return canvas;
}

function incision(ctx, mark) {
  const length = mark.length * inch;
  const half = mark.width * inch / 2;
  const colors = palette[mark.material];
  const points = [];
  for (let side = 0; side < 2; side++) {
    for (let n = 0; n < 12; n++) {
      const t = (side ? 11 - n : n) / 11;
      const taper = 0.12 + Math.sin(t * Math.PI) ** 0.55 * (0.82 + t * 0.18);
      points.push([(side ? -1 : 1) * half * taper * mark.edges[side * 12 + n], -length * t]);
    }
  }
  ctx.beginPath();
  for (const [i, point] of points.entries()) {
    if (i === 0) ctx.moveTo(...point);
    else ctx.lineTo(...point);
  }
  ctx.closePath();
  const gradient = ctx.createLinearGradient(-half, 0, half, -length * 0.55);
  gradient.addColorStop(0, colors[2]);
  gradient.addColorStop(0.4, colors[0]);
  gradient.addColorStop(0.78, colors[0]);
  gradient.addColorStop(1, colors[1]);
  ctx.fillStyle = gradient;
  ctx.shadowColor = '#181309';
  ctx.shadowBlur = 3 + mark.depth * 8;
  ctx.shadowOffsetY = 2;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = colors[2];
  ctx.lineWidth = 1 + mark.depth;
  ctx.stroke();
  ctx.clip();
  const random = randomFrom(mark.seed);
  for (let n = 0; n < length * half * 0.7; n++) {
    ctx.fillStyle = colors[Math.floor(random() * colors.length)];
    ctx.globalAlpha = 0.3 + random() * 0.4;
    const x = (random() * 2 - 1) * half;
    const y = -random() * length;
    ctx.fillRect(x, y, 0.6 + random() * 2, 0.5 + random() * 2);
  }
  ctx.globalAlpha = 1;
}

function drawMark(ctx, mark, age) {
  ctx.save();
  ctx.translate(width / 2 + mark.origin.x * inch, height * 0.62 - mark.origin.y * inch);
  ctx.rotate(mark.angle);
  ctx.save();
  incision(ctx, mark);
  ctx.restore();
  for (const particle of mark.particles) {
    const flight = Math.min(age, particle.z / 22);
    const x = particle.x * flight * inch;
    const y = -(particle.y * flight * inch);
    const z = Math.max(0, particle.z * flight - 22 * flight ** 2);
    ctx.fillStyle = 'rgba(10,7,4,0.23)';
    ctx.fillRect(x + z * 0.8, y + 1, particle.size, particle.size);
    ctx.fillStyle = palette[mark.material][Math.floor(particle.tone * 5)];
    ctx.save();
    ctx.translate(x, y - z * 3.8);
    ctx.rotate(particle.tone * 7 + flight);
    ctx.fillRect(0, 0, particle.size, particle.size * (mark.material === 'grass' ? 0.55 : 0.85));
    ctx.restore();
  }
  if (mark.material !== 'grass' && age < 0.75) {
    const dust = ctx.createRadialGradient(0, -age * 75, 1, 0, -age * 75, 16 + age * 58);
    dust.addColorStop(0, `rgba(217,176,107,${0.29 * (1 - age / 0.75)})`);
    dust.addColorStop(1, 'transparent');
    ctx.fillStyle = dust;
    ctx.fillRect(-90, -175, 180, 260);
  }
  ctx.restore();
}

function drawDelivery(ctx, shot) {
  ctx.save();
  ctx.translate(width / 2 + shot.x * inch, height * 0.62 - shot.y * inch);
  ctx.rotate(shot.target * Math.PI / 180);
  for (const [key, label, color, distance] of [
    ['path', 'PATH', '#d7ffa2', 11], ['face', 'FACE', '#ffd0a1', 8],
  ]) {
    if (!Number.isFinite(shot[key])) continue;
    const angle = shot[key] * Math.PI / 180;
    const x = Math.sin(angle) * distance * inch;
    const y = -Math.cos(angle) * distance * inch;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(key === 'face' ? [4, 5] : []);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 13px system-ui';
    ctx.fillText(`${label} ${shot[key] > 0 ? '+' : ''}${shot[key].toFixed(1)}°`, x + 7, y - 4);
  }
  ctx.restore();
}

export function createRenderer(canvas, onSettled) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const textures = new Map();
  let frame = 0;
  let animationKey;
  let start;

  return function render(view, state) {
    cancelAnimationFrame(frame);
    const mark = state.marks.at(-1);
    const key = state.animate ? mark : null;
    if (key !== animationKey) {
      animationKey = key;
      start = performance.now();
    }

    function paint(now) {
      const elapsed = (now - start) / 1000;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
      if (!view.blackout) {
        const opacity = view.project ? view.intensity / 100 : 1;
        const afterImpact = ['Impact animation', 'Shot analysis', 'Historical replay', 'Replay complete'].includes(state.phase);
        if (opacity > 0 && (!view.project || !view.postOnly || afterImpact)) {
          if (!textures.has(view.surface)) textures.set(view.surface, texture(view.surface));
          ctx.globalAlpha = opacity;
          ctx.drawImage(textures.get(view.surface), 0, 0);
          ctx.globalAlpha = 1;
        }
        const scaleX = width / (inch * (view.physicalWidth ?? width / inch));
        const scaleY = height / (inch * (view.physicalHeight ?? height / inch));
        ctx.save();
        ctx.translate(width / 2, height * 0.62);
        ctx.scale(scaleX, scaleY);
        ctx.translate(-width / 2, -height * 0.62);
        state.marks.forEach((item) => drawMark(ctx, item, item === key ? elapsed : 1));
        if (view.deliveryGuides && state.selected?.raw && ['Shot analysis', 'Replay complete'].includes(state.phase)) {
          drawDelivery(ctx, state.selected.raw);
        }
        const x = width / 2 + view.x * inch;
        const y = height * 0.62 - view.y * inch;
        if (view.project && view.darkZone > 0) {
          ctx.fillStyle = '#000';
          ctx.beginPath();
          ctx.arc(x, y, view.darkZone * inch, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!view.project || view.guides) {
          const target = view.target * Math.PI / 180;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(target);
          ctx.strokeStyle = '#e4f6c99a';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 7]);
          ctx.beginPath();
          ctx.moveTo(0, -200);
          ctx.lineTo(0, 130);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        if (view.calibrate) {
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#d7ffa1';
          for (const x of [4, width - 4]) for (const y of [4, height - 4]) {
            ctx.beginPath();
            ctx.moveTo(x, y + (y === 4 ? 20 : -20));
            ctx.lineTo(x, y);
            ctx.lineTo(x + (x === 4 ? 20 : -20), y);
            ctx.stroke();
          }
          ctx.strokeStyle = '#d7ffa1';
          ctx.lineWidth = 2;
          for (const [i, size] of [1, 3, 6].entries()) {
            ctx.strokeRect(35, 34 + i * 32, size * inch * scaleX, 11);
            ctx.fillStyle = '#fff';
            ctx.font = '14px monospace';
            ctx.fillText(`${size} in`, 44 + size * inch * scaleX, 44 + i * 32);
          }
        }
      }
      if (state.animate && elapsed < 0.95) frame = requestAnimationFrame(paint);
      else if (state.animate) onSettled(state.selected.id);
    }

    paint(performance.now());
  };
}
