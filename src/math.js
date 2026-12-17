// Deterministic easing, organic motion, gravity-grounded 2-bone IK, and Canvas 2D helpers

export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (a === b ? 0 : clamp((v - a) / (b - a), 0, 1));

export const easeInOutCubic = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const easeOutBack = (t, s = 1.45) => {
  const x = clamp(t, 0, 1) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};

export const smoothRange = (e0, e1, v) => easeInOutCubic(invLerp(e0, e1, v));
export const popRange = (e0, e1, v, overshoot = 1.4) => easeOutBack(invLerp(e0, e1, v), overshoot);

export function hash11(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function hexToRgba(hex, alpha = 1) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export function lerpColor(hexA, hexB, t) {
  const amt = clamp(t, 0, 1);
  const a = parseInt(hexA.replace('#', ''), 16);
  const b = parseInt(hexB.replace('#', ''), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const rr = Math.round(ar + (br - ar) * amt).toString(16).padStart(2, '0');
  const rg = Math.round(ag + (bg - ag) * amt).toString(16).padStart(2, '0');
  const rb = Math.round(ab + (bb - ab) * amt).toString(16).padStart(2, '0');
  return `#${rr}${rg}${rb}`;
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

export function resetShadow(ctx) {
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = 'transparent';
}

export function solveTwoBoneIK(sx, sy, tx, ty, len1, len2, outwardSign = 0) {
  let dx = tx - sx;
  let dy = ty - sy;
  let dist = Math.hypot(dx, dy) || 0.001;
  const maxReach = Math.max(1, len1 + len2 - 1);
  const minReach = Math.abs(len1 - len2) + 1;
  if (dist > maxReach) {
    dx = (dx / dist) * maxReach;
    dy = (dy / dist) * maxReach;
    dist = maxReach;
  } else if (dist < minReach) {
    dx = (dx / dist) * minReach;
    dy = (dy / dist) * minReach;
    dist = minReach;
  }

  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const delta = Math.acos(cosA);

  const a1 = baseAngle + delta;
  const a2 = baseAngle - delta;
  const e1 = { x: sx + Math.cos(a1) * len1, y: sy + Math.sin(a1) * len1, a: a1 };
  const e2 = { x: sx + Math.cos(a2) * len1, y: sy + Math.sin(a2) * len1, a: a2 };

  let chosen;
  if (outwardSign !== 0) {
    const out1 = (e1.x - sx) * outwardSign;
    const out2 = (e2.x - sx) * outwardSign;
    chosen = out1 >= out2 ? e1 : e2;
  } else {
    chosen = e1.y >= e2.y ? e1 : e2;
  }

  const wx = sx + dx;
  const wy = sy + dy;

  return {
    elbowX: chosen.x,
    elbowY: chosen.y,
    wristX: wx,
    wristY: wy,
    upperAngle: chosen.a,
    foreAngle: Math.atan2(wy - chosen.y, wx - chosen.x),
  };
}

export function getOrganicBlink(t, seed = 0) {
  const local = (t + seed * 1.43) % 3.7;
  if (local > 3.52) {
    return Math.sin(((local - 3.52) / 0.18) * Math.PI);
  }
  return 0;
}
