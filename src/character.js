// Editorial 2.5D Layered Vector Character Rigs (HTML5 Canvas 2D / SVG Path2D — Zero 3D spheres/blobs)
// - Protagonist: Deep teal tailored overcoat + warm amber turtleneck, flush facial anatomy, articulated IK arms
// - Provoker: Deep burgundy overcoat + charcoal shirt, smug/judge/cornered expressions, optional judge wig & gavel
// - Jury/Crowd: Dimly lit onlookers in the room shifting their gaze toward whoever holds the frame

import {
  clamp,
  lerp,
  lerpColor,
  hexToRgba,
  solveTwoBoneIK,
  drawRoundedRect,
  resetShadow,
  getOrganicBlink,
} from './math.js';

const THEMES = {
  protagonist: {
    skinLight: '#f1c5a6',
    skinMid: '#e2ae8c',
    skinDark: '#c48a68',
    hairLight: '#3c2923',
    hairDark: '#1f1512',
    coatLight: '#287075',
    coatMid: '#1d565a',
    coatDark: '#12383b',
    lapel: '#164448',
    innerNeck: '#d99838',
  },
  provoker: {
    skinLight: '#eed6be',
    skinMid: '#dfc0a3',
    skinDark: '#be9a7b',
    hairLight: '#2c2528',
    hairDark: '#151113',
    coatLight: '#852536',
    coatMid: '#681b28',
    coatDark: '#421019',
    lapel: '#4f141f',
    innerNeck: '#24262e',
  },
};

export function drawEditorialPerson(ctx, opts = {}) {
  const {
    role = 'protagonist', // 'protagonist' | 'provoker'
    x = 540,
    y = 1480,
    scale = 1,
    time = 0,
    facing = 0, // -1 left, 0 front, +1 right
    expression = 'calm',
    // 'calm' | 'uneasy' | 'defensive' | 'angry' | 'forcedLaugh' | 'speakCalm' | 'smirk' | 'shocked' | 'cornered'
    angerFlush = 0, // 0..1 crimson face tint
    sweatDrops = 0, // 0..1 nervous sweat drops
    judgeWig = false,
    showLegs = true,
    viewerLeftHand = null,
    viewerRightHand = null,
    leftProp = null,  // 'coffee' | 'gavel' | null (attached to viewerRightHand or viewerLeftHand)
    rightProp = null,
    rimColor = '#f6c453',
    rimAlpha = 0.55,
    seed = 0,
  } = opts;

  const pal = THEMES[role] || THEMES.protagonist;
  const breath = Math.sin(time * 2.1 + seed) * 4.0 * scale;
  const swayX = Math.sin(time * 1.35 + seed * 1.7) * 5.0 * scale;
  const tremor =
    expression === 'angry' || expression === 'cornered'
      ? Math.sin(time * 36) * 2.2 * scale
      : 0;
  const headTilt =
    Math.sin(time * 1.15 + seed) * 0.028 +
    (expression === 'smirk' ? -0.05 : expression === 'cornered' ? 0.06 : 0);
  const blink = getOrganicBlink(time, seed + (role === 'provoker' ? 1.4 : 0.2));

  const hipX = x + swayX * 0.4 + tremor;
  const hipY = y;
  const chestX = x + swayX + tremor;
  const chestY = y - 230 * scale + breath;
  const headX = chestX + facing * 5 * scale;
  const headY = chestY - 142 * scale;

  ctx.save();

  // 1. Tailored Trousers & Shoes
  if (showLegs) {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.scale(scale, scale);
    for (const dir of [-1, 1]) {
      const lx = dir * 42;
      ctx.strokeStyle = dir === -1 ? '#171920' : '#222530';
      ctx.lineWidth = 44;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, 10);
      ctx.lineTo(lx + dir * 3, 255);
      ctx.stroke();

      ctx.fillStyle = '#111318';
      drawRoundedRect(ctx, lx - 22 + dir * 4, 252, 48, 22, 9);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Tailored Overcoat Torso, Turtleneck / Shirt & Notched Lapels
  ctx.save();
  ctx.translate(chestX, hipY);
  ctx.scale(scale, scale);
  const bOff = breath / scale;

  const coatGrad = ctx.createLinearGradient(-95, -265 + bOff, 95, 65);
  coatGrad.addColorStop(0, pal.coatLight);
  coatGrad.addColorStop(0.55, pal.coatMid);
  coatGrad.addColorStop(1, pal.coatDark);

  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-96, 62);
  ctx.bezierCurveTo(-102, -65, -106, -210 + bOff, -60, -258 + bOff);
  ctx.quadraticCurveTo(0, -272 + bOff, 60, -258 + bOff);
  ctx.bezierCurveTo(106, -210 + bOff, 102, -65, 96, 62);
  ctx.closePath();
  ctx.fill();

  // Warm spotlight rim along coat edge
  if (rimAlpha > 0.04) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = hexToRgba(rimColor, 0.42 * rimAlpha);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(56, -258 + bOff);
    ctx.bezierCurveTo(104, -210 + bOff, 100, -65, 95, 62);
    ctx.stroke();
    ctx.restore();
  }

  // Inner Turtleneck / Shirt V-Wedge
  ctx.fillStyle = pal.innerNeck;
  ctx.beginPath();
  ctx.moveTo(-34, -256 + bOff);
  ctx.lineTo(34, -256 + bOff);
  ctx.lineTo(0, -142 + bOff);
  ctx.closePath();
  ctx.fill();

  // Sculpted Overcoat Notched Lapels & Center Seam
  ctx.fillStyle = pal.lapel;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 34, -256 + bOff);
    ctx.lineTo(dir * 62, -232 + bOff);
    ctx.lineTo(dir * 44, -198 + bOff);
    ctx.lineTo(dir * 54, -184 + bOff);
    ctx.lineTo(0, -138 + bOff);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.32)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -138 + bOff);
  ctx.lineTo(0, 62);
  ctx.stroke();

  // Overcoat buttons
  ctx.fillStyle = role === 'protagonist' ? '#d89b3c' : '#3a1018';
  for (const by of [-98, -42, 14]) {
    ctx.beginPath();
    ctx.arc(12, by + bOff * 0.4, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck + Chin Cast Shadow + High Collar
  ctx.fillStyle = pal.skinMid;
  drawRoundedRect(ctx, -22, -304 + bOff, 44, 56, 16);
  ctx.fill();
  ctx.fillStyle = 'rgba(110, 58, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -272 + bOff, 22, 12, 0, 0, Math.PI);
  ctx.fill();

  ctx.fillStyle = pal.innerNeck;
  drawRoundedRect(ctx, -28, -270 + bOff, 56, 22, 8);
  ctx.fill();

  ctx.restore(); // end torso

  // 3. Sculpted 2.5D Head & Flush Facial Anatomy (ZERO sphere heads, ZERO white eyeball rings!)
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headTilt);
  ctx.scale(scale, scale);

  // Back Hair Base
  ctx.fillStyle = pal.hairDark;
  ctx.beginPath();
  ctx.ellipse(0, -12, 72, 80, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  const skinTop = lerpColor(pal.skinLight, '#ef6461', angerFlush * 0.62);
  const skinMid = lerpColor(pal.skinMid, '#dc2626', angerFlush * 0.58);
  const skinBot = lerpColor(pal.skinDark, '#991b1b', angerFlush * 0.55);

  ctx.fillStyle = skinBot;
  ctx.beginPath();
  ctx.ellipse(-65, 8, 10, 18, -0.12, 0, Math.PI * 2);
  ctx.ellipse(65, 8, 10, 18, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Tapered Editorial Jawline & Cheekbones
  const faceGrad = ctx.createLinearGradient(-52, -70, 52, 84);
  faceGrad.addColorStop(0, skinTop);
  faceGrad.addColorStop(0.6, skinMid);
  faceGrad.addColorStop(1, skinBot);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(-63, -22);
  ctx.bezierCurveTo(-65, -72, -35, -86, 0, -86);
  ctx.bezierCurveTo(35, -86, 65, -72, 63, -22);
  ctx.bezierCurveTo(61, 24, 47, 62, 18, 79);
  ctx.quadraticCurveTo(0, 86, -18, 79);
  ctx.bezierCurveTo(-47, 62, -61, 24, -63, -22);
  ctx.closePath();
  ctx.fill();

  // Flush Facial Features
  const shiftX = facing * 6;

  // Small crisp dark eyes (NO white sclera rings!) + thin expressive brows
  for (const dir of [-1, 1]) {
    const ex = dir * 23 + shiftX;
    const ey = 0;

    if (expression === 'forcedLaugh') {
      // Tightly squinted nervous-laugh crescents
      ctx.strokeStyle = '#1d1310';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 9, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 6, ex + 9, ey + 2);
      ctx.stroke();
    } else if (blink > 0.75) {
      ctx.strokeStyle = '#1d1310';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey + 1);
      ctx.quadraticCurveTo(ex, ey + 4, ex + 8, ey + 1);
      ctx.stroke();
    } else {
      const eyeScale = expression === 'shocked' || expression === 'cornered' ? 1.24 : 1 - blink * 0.6;
      ctx.strokeStyle = 'rgba(115, 66, 48, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ex - 7.5, ey - 6);
      ctx.quadraticCurveTo(ex, ey - 8.5, ex + 7.5, ey - 6);
      ctx.stroke();

      ctx.fillStyle = '#1c120f';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.6 * eyeScale, 4.3 * eyeScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9f0';
      ctx.beginPath();
      ctx.arc(ex + 1.3, ey - 1.4, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive Brows
    ctx.strokeStyle = pal.hairDark;
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expression === 'angry') {
      // Furrowed V-brows
      ctx.moveTo(ex - dir * 11, ey - 9);
      ctx.lineTo(ex + dir * 11, ey - 17);
    } else if (expression === 'uneasy' || expression === 'cornered' || expression === 'forcedLaugh') {
      // Worried outer-sloping brows
      ctx.moveTo(ex - dir * 10, ey - 17);
      ctx.quadraticCurveTo(ex, ey - 15, ex + dir * 11, ey - 11);
    } else if (expression === 'smirk') {
      const lift = dir === 1 ? -4 : 0;
      ctx.moveTo(ex - 11, ey - 13 + lift);
      ctx.quadraticCurveTo(ex, ey - 18 + lift, ex + 11, ey - 13 + lift);
    } else if (expression === 'shocked') {
      ctx.moveTo(ex - 11, ey - 18);
      ctx.quadraticCurveTo(ex, ey - 23, ex + 11, ey - 18);
    } else {
      // Calm, grounded authoritative brows
      ctx.moveTo(ex - 11, ey - 13);
      ctx.quadraticCurveTo(ex, ey - 17, ex + 11, ey - 13);
    }
    ctx.stroke();
  }

  // Understated flush nose bridge
  ctx.strokeStyle = 'rgba(130, 74, 54, 0.58)';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shiftX + facing * 1.5, 3);
  ctx.lineTo(shiftX + facing * 4.5, 23);
  ctx.quadraticCurveTo(shiftX + facing * 1.5, 26, shiftX - facing * 2.5, 24);
  ctx.stroke();

  // Flush Mouth Expressions
  const mx = shiftX;
  const my = 46;
  ctx.lineCap = 'round';
  if (expression === 'angry') {
    ctx.fillStyle = '#4c1111';
    drawRoundedRect(ctx, mx - 16, my - 7, 32, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mx - 12, my - 5, 24, 5);
  } else if (expression === 'defensive') {
    const open = 5 + Math.abs(Math.sin(time * 10)) * 5;
    ctx.fillStyle = '#57201b';
    ctx.beginPath();
    ctx.ellipse(mx, my, 12, open, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'forcedLaugh') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#7c362c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(mx - 16, my - 3);
    ctx.quadraticCurveTo(mx, my + 16, mx + 16, my - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'speakCalm') {
    const open = 2.2 + Math.abs(Math.sin(time * 7.5)) * 4.8;
    ctx.fillStyle = '#5c2620';
    ctx.beginPath();
    ctx.ellipse(mx, my, 9.5, open, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'smirk') {
    ctx.strokeStyle = '#7a3b32';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(mx - 11, my + 2);
    ctx.quadraticCurveTo(mx + 3, my + 5, mx + 14, my - 5);
    ctx.stroke();
  } else if (expression === 'shocked' || expression === 'cornered' || expression === 'uneasy') {
    ctx.strokeStyle = '#7a3b32';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (expression === 'shocked') {
      ctx.fillStyle = '#4c1d1a';
      ctx.ellipse(mx, my + 2, 7.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(mx - 11, my + 4);
      ctx.quadraticCurveTo(mx, my - 3, mx + 11, my + 4);
      ctx.stroke();
    }
  } else {
    // Calm dignified composure
    ctx.strokeStyle = '#8b463a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mx - 11, my);
    ctx.quadraticCurveTo(mx, my + 5, mx + 11, my - 0.5);
    ctx.stroke();
  }

  // Hair Crown OR White Barrister/Judge Wig!
  if (judgeWig) {
    drawJudgeWig(ctx);
  } else {
    const hGrad = ctx.createLinearGradient(-65, -92, 65, -18);
    hGrad.addColorStop(0, pal.hairLight);
    hGrad.addColorStop(1, pal.hairDark);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(-65, -16);
    ctx.bezierCurveTo(-72, -68, -36, -96, 6, -94);
    ctx.bezierCurveTo(46, -92, 72, -66, 65, -16);
    if (role === 'protagonist') {
      // Textured side-part wave
      ctx.bezierCurveTo(46, -42, 12, -48, -22, -56);
      ctx.bezierCurveTo(-36, -40, -52, -32, -65, -16);
    } else {
      // Slicked sharp hairline
      ctx.bezierCurveTo(42, -52, -42, -52, -65, -16);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Optional Crisp Vector Nervous Sweat Drops
  if (sweatDrops > 0.05) {
    ctx.save();
    ctx.globalAlpha = clamp(sweatDrops, 0, 1);
    const dropY = -18 + ((time * 24) % 16);
    drawSweatDrop(ctx, 48, dropY, 1.0);
    drawSweatDrop(ctx, -50, dropY + 14, 0.82);
    ctx.restore();
  }

  ctx.restore(); // end head

  // 4. Articulated 2-Bone IK Overcoat Arms & Sculpted Hands
  const sLeftX = chestX - 78 * scale;
  const sLeftY = chestY - 22 * scale;
  const sRightX = chestX + 78 * scale;
  const sRightY = chestY - 22 * scale;

  const idle = Math.sin(time * 2.1 + seed) * 6 * scale;
  const tL = viewerLeftHand || { x: chestX - 96 * scale, y: hipY + 8 * scale + idle };
  const tR = viewerRightHand || { x: chestX + 96 * scale, y: hipY + 8 * scale - idle };

  drawCoatArm(ctx, {
    sx: sLeftX,
    sy: sLeftY,
    tx: tL.x,
    ty: tL.y,
    scale,
    outwardSign: -1,
    pal,
    prop: leftProp,
    time,
  });

  drawCoatArm(ctx, {
    sx: sRightX,
    sy: sRightY,
    tx: tR.x,
    ty: tR.y,
    scale,
    outwardSign: 1,
    pal,
    prop: rightProp,
    time,
  });

  ctx.restore();

  return { headX, headY, chestX, chestY };
}

function drawCoatArm(ctx, { sx, sy, tx, ty, scale, outwardSign, pal, prop, time }) {
  const dist = Math.hypot(tx - sx, ty - sy);
  const seg = Math.max(96 * scale, Math.min(132 * scale, dist * 0.58));
  const ik = solveTwoBoneIK(sx, sy, tx, ty, seg, seg * 0.98, outwardSign);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = 'rgba(0,0,0,0.26)';
  ctx.lineWidth = 36 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, sy + 7 * scale);
  ctx.lineTo(ik.elbowX, ik.elbowY + 7 * scale);
  ctx.lineTo(ik.wristX, ik.wristY + 5 * scale);
  ctx.stroke();

  ctx.strokeStyle = pal.coatDark;
  ctx.lineWidth = 38 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ik.elbowX, ik.elbowY);
  ctx.lineTo(ik.wristX, ik.wristY);
  ctx.stroke();

  ctx.strokeStyle = pal.coatLight;
  ctx.lineWidth = 31 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 2 * scale);
  ctx.lineTo(ik.elbowX, ik.elbowY - 2 * scale);
  ctx.lineTo(ik.wristX, ik.wristY - 1.5 * scale);
  ctx.stroke();

  // Sculpted Hand at Wrist
  ctx.save();
  ctx.translate(ik.wristX, ik.wristY);
  ctx.rotate(ik.foreAngle);
  ctx.fillStyle = pal.skinLight;
  ctx.beginPath();
  ctx.ellipse(14 * scale, 0, 16 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Held Props ('coffee' mug or wooden 'gavel')
  if (prop === 'coffee') {
    ctx.save();
    ctx.translate(ik.wristX + 8 * scale, ik.wristY - 12 * scale);
    // Mug handle
    ctx.strokeStyle = '#e7dfd3';
    ctx.lineWidth = 6 * scale;
    ctx.beginPath();
    ctx.arc(24 * scale, 4 * scale, 13 * scale, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Ceramic mug body
    ctx.fillStyle = '#f5efe6';
    drawRoundedRect(ctx, -22 * scale, -22 * scale, 46 * scale, 52 * scale, 8 * scale);
    ctx.fill();
    // Rising warm steam wisps
    ctx.strokeStyle = 'rgba(255, 243, 214, 0.45)';
    ctx.lineWidth = 2.6 * scale;
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(s * 9 * scale, -28 * scale);
      ctx.quadraticCurveTo(
        (s * 9 + Math.sin(time * 2.6 + s) * 8) * scale,
        -52 * scale,
        s * 6 * scale,
        -76 * scale
      );
      ctx.stroke();
    }
    ctx.restore();
  } else if (prop === 'gavel') {
    ctx.save();
    const rap = Math.sin(time * 7.0) * 0.38 - 0.35;
    ctx.translate(ik.wristX, ik.wristY);
    ctx.rotate(rap);
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 8 * scale;
    ctx.beginPath();
    ctx.moveTo(-10 * scale, 0);
    ctx.lineTo(76 * scale, -34 * scale);
    ctx.stroke();

    ctx.translate(76 * scale, -34 * scale);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 2 * scale;
    drawRoundedRect(ctx, -18 * scale, -28 * scale, 36 * scale, 56 * scale, 8 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawJudgeWig(ctx) {
  ctx.save();
  ctx.fillStyle = '#f1ece1';
  ctx.strokeStyle = '#cbbfa8';
  ctx.lineWidth = 2.2;

  // Top powdered dome
  ctx.beginPath();
  ctx.moveTo(-68, -18);
  ctx.bezierCurveTo(-78, -76, -40, -104, 0, -104);
  ctx.bezierCurveTo(40, -104, 78, -76, 68, -18);
  ctx.bezierCurveTo(42, -56, -42, -56, -68, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiered side curls hanging past ears
  for (const dir of [-1, 1]) {
    for (let r = 0; r < 4; r++) {
      const cx = dir * (67 + (r % 2) * 3);
      const cy = -12 + r * 23;
      ctx.fillStyle = r % 2 === 0 ? '#f5f0e6' : '#e4dccb';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 17, 12, dir * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSweatDrop(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.bezierCurveTo(10, 0, 10, 13, 0, 13);
  ctx.bezierCurveTo(-10, 13, -10, 0, 0, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Muted Background Crowd / "The Room Is the Jury" Onlookers.
 */
export function drawJuryCrowdRow(ctx, { y = 1280, count = 5, time = 0, lookDir = 0, alpha = 0.72 } = {}) {
  const coats = ['#2b303c', '#3a2a38', '#2a3633', '#382e29', '#252b38'];
  ctx.save();
  ctx.globalAlpha = alpha;

  for (let i = 0; i < count; i++) {
    const u = count === 1 ? 0.5 : i / (count - 1);
    const cx = lerp(135, 945, u);
    const bob = Math.sin(time * 1.6 + i * 1.3) * 3;
    const cy = y + (i % 2 === 0 ? 0 : -24) + bob;

    // Dim silhouette coat
    ctx.fillStyle = coats[i % coats.length];
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy + 160);
    ctx.bezierCurveTo(cx - 60, cy + 30, cx - 44, cy - 20, cx, cy - 24);
    ctx.bezierCurveTo(cx + 44, cy - 20, cx + 60, cy + 30, cx + 56, cy + 160);
    ctx.closePath();
    ctx.fill();

    // Head + hair + subtle watching eyes shifted by `lookDir`
    ctx.fillStyle = '#201816';
    ctx.beginPath();
    ctx.arc(cx, cy - 72, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#bfa08a';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 66, 32, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b1310';
    ctx.beginPath();
    ctx.arc(cx, cy - 92, 33, Math.PI, 0);
    ctx.fill();

    for (const d of [-1, 1]) {
      ctx.fillStyle = '#18110e';
      ctx.beginPath();
      ctx.arc(cx + d * 11 + lookDir * 4, cy - 68, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
