// Deterministic 1080x1920 30fps Canvas 2D Entry Point (window.setTime(t))

import { renderTimelineScene } from './scenes.js';
import { drawSyncedCaptions } from './captions.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });

let captionsData = null;
let manualControlled = false;
let currentT = 0;

function renderFrameAt(t) {
  currentT = Math.max(0, Number(t) || 0);
  ctx.clearRect(0, 0, 1080, 1920);
  renderTimelineScene(ctx, currentT);
  drawSyncedCaptions(ctx, captionsData, currentT);
}

window.setTime = (t) => {
  manualControlled = true;
  renderFrameAt(t);
};

window.getDuration = () => captionsData?.duration ?? 49.1829;

async function init() {
  try {
    const res = await fetch('./captions.json', { cache: 'no-store' });
    if (res.ok) captionsData = await res.json();
  } catch (_) {}

  if (document.fonts) {
    try {
      await Promise.race([
        Promise.all([
          document.fonts.load("900 54px 'Inter'"),
          document.fonts.load("800 22px 'JetBrains Mono'"),
          document.fonts.ready,
        ]),
        new Promise((resolve) => setTimeout(resolve, 3500)),
      ]);
    } catch (_) {}
  }

  renderFrameAt(0);
  window.__READY__ = true;

  const params = new URLSearchParams(window.location.search);
  if (!params.has('headless')) {
    const t0 = performance.now();
    const loop = (now) => {
      if (manualControlled) return;
      renderFrameAt(((now - t0) / 1000) % window.getDuration());
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

init();
