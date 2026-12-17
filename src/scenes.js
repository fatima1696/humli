// 10-Beat 2.5D Psychological Spotlight Timeline (1080x1920, 30fps, HTML5 Canvas 2D)
// Exact timestamp synchronization with audio/voiceover.mp3 (49.1829s) & captions.json

import {
  clamp,
  lerp,
  easeInOutCubic,
  easeOutBack,
  smoothRange,
  popRange,
  hash11,
  hexToRgba,
  drawRoundedRect,
  resetShadow,
} from './math.js';
import { drawEditorialPerson, drawJuryCrowdRow } from './character.js';

export function renderTimelineScene(ctx, t) {
  ctx.save();

  if (t < 5.80) {
    renderBeat1_HookQuestion(ctx, t);
  } else if (t < 9.75) {
    whipCut(ctx, t, 5.80, (c) => renderBeat1_HookQuestion(c, 5.78), (c) => renderBeat2_ChessboardTrap(c, t), 'horizontal');
  } else if (t < 14.15) {
    whipCut(ctx, t, 9.75, (c) => renderBeat2_ChessboardTrap(c, 9.73), (c) => renderBeat3_Courtroom(c, t), 'vertical');
  } else if (t < 17.28) {
    whipCut(ctx, t, 14.15, (c) => renderBeat3_Courtroom(c, 14.13), (c) => renderBeat4_AngryTrap(c, t), 'horizontal');
  } else if (t < 20.85) {
    whipCut(ctx, t, 17.28, (c) => renderBeat4_AngryTrap(c, 17.26), (c) => renderBeat5_LaughAllowedTrap(c, t), 'horizontal');
  } else if (t < 28.95) {
    fadeThroughBlack(ctx, t, 20.85, 0.52, (c) => renderBeat5_LaughAllowedTrap(c, 20.83), (c) => renderBeat6_TwoSecondWait(c, t));
  } else if (t < 32.25) {
    whipCut(ctx, t, 28.95, (c) => renderBeat6_TwoSecondWait(c, 28.93), (c) => renderBeat7_TheQuestion(c, t), 'zoom');
  } else if (t < 40.35) {
    whipCut(ctx, t, 32.25, (c) => renderBeat7_TheQuestion(c, 32.23), (c) => renderBeat8_TwoDoors(c, t), 'horizontal');
  } else if (t < 45.65) {
    whipCut(ctx, t, 40.35, (c) => renderBeat8_TwoDoors(c, 40.33), (c) => renderBeat9_ShrinkingProvoker(c, t), 'horizontal');
  } else {
    whipCut(ctx, t, 45.65, (c) => renderBeat9_ShrinkingProvoker(c, 45.63), (c) => renderBeat10_DignifiedFinale(c, t), 'zoom');
  }

  // Atmospheric dark edge vignette
  const vig = ctx.createRadialGradient(540, 960, 440, 540, 960, 1180);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.75, 'rgba(8,6,5,0.25)');
  vig.addColorStop(1, 'rgba(5,4,3,0.68)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1080, 1920);

  ctx.restore();
}

function whipCut(ctx, t, cutT, drawA, drawB, dir = 'horizontal') {
  const dur = 0.22;
  const dt = t - cutT;
  if (dt >= dur) {
    drawB(ctx);
    return;
  }
  const p = easeInOutCubic(clamp(dt / dur, 0, 1));
  if (dir === 'zoom') {
    if (p < 0.5) {
      const s = lerp(1, 1.15, p * 2);
      ctx.save();
      ctx.translate(540, 960);
      ctx.scale(s, s);
      ctx.translate(-540, -960);
      drawA(ctx);
      ctx.restore();
    } else {
      const s = lerp(0.88, 1, (p - 0.5) * 2);
      ctx.save();
      ctx.translate(540, 960);
      ctx.scale(s, s);
      ctx.translate(-540, -960);
      drawB(ctx);
      ctx.restore();
    }
    return;
  }
  const dx = dir === 'horizontal' ? -1080 * p : 0;
  const dy = dir === 'vertical' ? -1920 * p : 0;
  ctx.save();
  ctx.translate(dx, dy);
  drawA(ctx);
  ctx.restore();
  ctx.save();
  ctx.translate(dir === 'horizontal' ? dx + 1080 : 0, dir === 'vertical' ? dy + 1920 : 0);
  drawB(ctx);
  ctx.restore();
}

function fadeThroughBlack(ctx, t, cutT, dur, drawA, drawB) {
  const dt = t - cutT;
  if (dt >= dur) {
    drawB(ctx);
    return;
  }
  const p = clamp(dt / dur, 0, 1);
  if (p < 0.45) {
    drawA(ctx);
    ctx.fillStyle = `rgba(10, 8, 7, ${easeInOutCubic(p / 0.45)})`;
    ctx.fillRect(0, 0, 1080, 1920);
  } else {
    drawB(ctx);
    ctx.fillStyle = `rgba(10, 8, 7, ${1 - easeInOutCubic((p - 0.45) / 0.55)})`;
    ctx.fillRect(0, 0, 1080, 1920);
  }
}

/**
 * Shared Dark Library / Study Lounge Backdrop + Volumetric Spotlight Cone + Drifting Dust Motes.
 */
function drawLibrarySpotlightStage(ctx, {
  time = 0,
  spotX = 540,
  spotTopW = 130,
  spotBotW = 620,
  spotColor = '#f6c453',
  spotAlpha = 0.34,
  showBooks = true,
  floorY = 1710,
} = {}) {
  ctx.save();

  const bg = ctx.createRadialGradient(spotX, 920, 90, 540, 960, 1200);
  bg.addColorStop(0, '#201915');
  bg.addColorStop(0.6, '#14100d');
  bg.addColorStop(1, '#0b0907');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);

  if (showBooks) {
    // Stylized dark library bookcases in background parallax
    ctx.save();
    ctx.globalAlpha = 0.32;
    for (let col = 0; col < 3; col++) {
      const bx = 75 + col * 335;
      ctx.fillStyle = '#1b130e';
      drawRoundedRect(ctx, bx, 460, 275, 760, 10);
      ctx.fill();
      ctx.strokeStyle = '#38261b';
      ctx.lineWidth = 3;
      ctx.stroke();

      const bookPalette = ['#4b2e22', '#26453e', '#5c3c24', '#2e3648', '#54262c'];
      for (let row = 0; row < 4; row++) {
        const sy = 610 + row * 175;
        ctx.fillStyle = '#362318';
        ctx.fillRect(bx + 8, sy, 259, 12);
        for (let b = 0; b < 8; b++) {
          const bw = 22 + ((b * 7 + row * 3) % 9);
          const bh = 92 + ((b * 13 + col * 5) % 38);
          ctx.fillStyle = bookPalette[(b + row + col) % bookPalette.length];
          drawRoundedRect(ctx, bx + 18 + b * 30, sy - bh, bw, bh, 3);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Dark hardwood floor plane
  const fg = ctx.createLinearGradient(0, floorY - 30, 0, 1920);
  fg.addColorStop(0, '#231711');
  fg.addColorStop(1, '#0d0907');
  ctx.fillStyle = fg;
  ctx.fillRect(0, floorY - 25, 1080, 1920 - floorY + 35);

  // Volumetric Overhead Spotlight Cone
  if (spotAlpha > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const cone = ctx.createLinearGradient(spotX, 260, spotX, floorY + 40);
    cone.addColorStop(0, hexToRgba(spotColor, spotAlpha * 1.15));
    cone.addColorStop(0.6, hexToRgba(spotColor, spotAlpha * 0.52));
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(spotX - spotTopW / 2, 260);
    ctx.lineTo(spotX + spotTopW / 2, 260);
    ctx.lineTo(spotX + spotBotW / 2, floorY + 30);
    ctx.lineTo(spotX - spotBotW / 2, floorY + 30);
    ctx.closePath();
    ctx.fill();

    // Floor ellipse pool
    const pool = ctx.createRadialGradient(spotX, floorY, 10, spotX, floorY, spotBotW * 0.52);
    pool.addColorStop(0, hexToRgba(spotColor, spotAlpha * 0.85));
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(spotX, floorY, spotBotW * 0.52, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Drifting dust motes
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const sx = hash11(i * 3.71);
    const sy = hash11(i * 8.19);
    const spd = 0.35 + hash11(i * 5.3) * 0.6;
    const px = 140 + ((sx * 800 + Math.sin(time * spd + i) * 24) % 800);
    const py = 360 + ((sy * 1240 - time * 13 * spd + 9000) % 1240);
    ctx.fillStyle = hexToRgba(spotColor, 0.28 * (0.4 + 0.6 * Math.sin(time * 2 + i)));
    ctx.beginPath();
    ctx.arc(px, py, 1.8 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

// ============================================================================
// BEAT 1 (0.00s - 5.80s): Public Humiliation -> "Ask one question." (?)
// ============================================================================
function renderBeat1_HookQuestion(ctx, t) {
  const askPhase = smoothRange(3.95, 4.75, t);
  const camZoom = lerp(1.0, 1.2, askPhase);
  const camX = lerp(540, 445, askPhase);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: lerp(520, 445, askPhase),
    spotBotW: 660,
    spotColor: '#f6c453',
    spotAlpha: 0.36,
  });

  ctx.save();
  ctx.translate(540, 1100);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-camX, -1100);

  drawJuryCrowdRow(ctx, { y: 1215, count: 5, time: t, lookDir: -0.6, alpha: 0.65 });

  // Smug Provoker on Right pointing/mocking inward toward Protagonist
  drawEditorialPerson(ctx, {
    role: 'provoker',
    x: 755,
    y: 1475,
    scale: 0.96,
    time: t,
    facing: -1,
    expression: 'smirk',
    viewerLeftHand: { x: 585, y: 1295 + Math.sin(t * 4) * 8 },
    rimColor: '#f6c453',
    rimAlpha: 0.35,
    seed: 1.5,
  });

  // Protagonist under Spotlight (sweat drops fade out at 3.9s as he composes himself!)
  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 435,
    y: 1485,
    scale: 1.04,
    time: t,
    facing: 0,
    expression: askPhase > 0.35 ? 'calm' : 'uneasy',
    sweatDrops: 1 - smoothRange(3.5, 4.1, t),
    rimColor: '#f6c453',
    rimAlpha: 0.85,
  });

  // Gleaming Golden '?' Emblem pops above Protagonist on "Ask one question." (t >= 4.15s)
  if (t >= 4.12) {
    const qPop = popRange(4.12, 4.62, t, 1.45);
    const floatY = Math.sin(t * 3.4) * 7;
    ctx.save();
    ctx.translate(435, 865 + floatY);
    ctx.scale(qPop, qPop);

    const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 115);
    halo.addColorStop(0, 'rgba(246, 196, 83, 0.55)');
    halo.addColorStop(1, 'rgba(246, 196, 83, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 115, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f6c453';
    ctx.shadowColor = '#f6c453';
    ctx.shadowBlur = 24;
    ctx.font = `900 138px 'Inter', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 0);
    resetShadow(ctx);
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// BEAT 2 (5.80s - 9.75s): "THAT'S NOT TRUE!" -> Perspective Chessboard Game Trap
// ============================================================================
function renderBeat2_ChessboardTrap(ctx, t) {
  const gameBlend = smoothRange(8.15, 8.95, t);
  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotBotW: 760,
    spotColor: gameBlend > 0.4 ? '#ef4444' : '#f6c453',
    spotAlpha: 0.34,
    showBooks: false,
  });

  // Perspective Crimson & Ivory Chessboard Floor unfolding at "accepted the game"!
  if (gameBlend > 0.02) {
    ctx.save();
    ctx.globalAlpha = gameBlend;
    const topY = 1430;
    const botY = 1860;
    const rows = 6;
    const cols = 8;
    for (let r = 0; r < rows; r++) {
      const v0 = r / rows;
      const v1 = (r + 1) / rows;
      const y0 = lerp(topY, botY, v0 * v0 * 0.45 + v0 * 0.55);
      const y1 = lerp(topY, botY, v1 * v1 * 0.45 + v1 * 0.55);
      const w0 = lerp(580, 1340, v0);
      const w1 = lerp(580, 1340, v1);

      for (let c = 0; c < cols; c++) {
        const u0 = c / cols - 0.5;
        const u1 = (c + 1) / cols - 0.5;
        ctx.fillStyle = (r + c) % 2 === 0 ? '#7f1d1d' : '#e7dcc8';
        ctx.beginPath();
        ctx.moveTo(540 + u0 * w0, y0);
        ctx.lineTo(540 + u1 * w0, y0);
        ctx.lineTo(540 + u1 * w1, y1);
        ctx.lineTo(540 + u0 * w1, y1);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Protagonist shrinks defensively on left while Provoker looms larger on right!
  const protScale = lerp(0.98, 0.82, gameBlend);
  const provScale = lerp(0.98, 1.22, gameBlend);

  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 335,
    y: lerp(1490, 1525, gameBlend),
    scale: protScale,
    time: t,
    facing: 1,
    expression: t >= 6.9 && t < 8.3 ? 'defensive' : 'uneasy',
    sweatDrops: 0.9,
  });

  drawEditorialPerson(ctx, {
    role: 'provoker',
    x: 745,
    y: lerp(1490, 1450, gameBlend),
    scale: provScale,
    time: t,
    facing: -1,
    expression: 'smirk',
    rimColor: '#ef4444',
    rimAlpha: 0.7,
  });

  // Defensive White Speech Bubble: "THAT'S NOT TRUE!"
  if (t >= 6.85 && t < 8.85) {
    const bIn = popRange(6.85, 7.25, t, 1.35);
    const bOut = 1 - smoothRange(8.25, 8.8, t);
    const s = bIn * bOut;
    if (s > 0.03) {
      ctx.save();
      ctx.translate(335, 845);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#fff9f0';
      drawRoundedRect(ctx, -205, -95, 410, 170, 32);
      ctx.fill();
      // Speech tail
      ctx.beginPath();
      ctx.moveTo(-35, 72);
      ctx.lineTo(15, 72);
      ctx.lineTo(-18, 132);
      ctx.closePath();
      ctx.fill();
      resetShadow(ctx);

      ctx.fillStyle = '#991b1b';
      ctx.font = `900 40px 'Inter', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('“THAT’S', 0, -24);
      ctx.fillText('NOT TRUE!”', 0, 28);
      ctx.restore();
    }
  }
}

// ============================================================================
// BEAT 3 (9.75s - 14.15s): Courtroom — Judge / Defendant / Jury
// ============================================================================
function renderBeat3_Courtroom(ctx, t) {
  // Smooth vertical pedestal pan down from high Judge's Bench to Defendant Dock & Jury!
  const panDown = smoothRange(10.95, 12.15, t);
  const juryFade = smoothRange(12.25, 13.0, t);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotBotW: 780,
    spotColor: '#f6c453',
    spotAlpha: 0.3,
    showBooks: false,
  });

  ctx.save();
  const camY = lerp(820, 1060, panDown);
  ctx.translate(540, 960);
  ctx.scale(lerp(1.12, 0.96, panDown), lerp(1.12, 0.96, panDown));
  ctx.translate(-540, -camY);

  // Tilting Golden Scales of Justice Emblem behind Judge's Bench
  drawScalesOfJustice(ctx, 540, 465, 1.0, t);

  // Jury Onlookers flanking left and right ("And the room is the jury")
  if (juryFade > 0.02) {
    drawJuryCrowdRow(ctx, { y: 1385, count: 6, time: t, lookDir: 0, alpha: juryFade * 0.78 });
  }

  // Judge Provoker in White Barrister Wig rapping Wooden Gavel!
  drawEditorialPerson(ctx, {
    role: 'provoker',
    x: 540,
    y: 965,
    scale: 0.96,
    time: t,
    facing: 0,
    expression: 'smirk',
    judgeWig: true,
    showLegs: false,
    viewerRightHand: { x: 675, y: 835 },
    rightProp: 'gavel',
  });

  // High Mahogany Judge's Bench
  const benchGrad = ctx.createLinearGradient(0, 855, 0, 1210);
  benchGrad.addColorStop(0, '#59321f');
  benchGrad.addColorStop(1, '#26130b');
  ctx.fillStyle = benchGrad;
  drawRoundedRect(ctx, 175, 865, 730, 320, 14);
  ctx.fill();
  ctx.strokeStyle = '#925d36';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Recessed wood panels on bench
  ctx.strokeStyle = 'rgba(246, 196, 83, 0.25)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 225, 910, 285, 230, 8);
  ctx.stroke();
  drawRoundedRect(ctx, 570, 910, 285, 230, 8);
  ctx.stroke();

  // Protagonist shrunk inside Wooden Defendant Dock below!
  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 540,
    y: 1625,
    scale: 0.76,
    time: t,
    facing: 0,
    expression: 'uneasy',
    sweatDrops: 0.85,
    showLegs: false,
  });

  // Wooden Defendant Railing Box
  ctx.fillStyle = '#3b2014';
  drawRoundedRect(ctx, 330, 1515, 420, 240, 10);
  ctx.fill();
  ctx.strokeStyle = '#7c4a2d';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let b = 0; b < 7; b++) {
    ctx.fillStyle = '#21110a';
    ctx.fillRect(362 + b * 54, 1545, 24, 180);
  }

  ctx.restore();
}

function drawScalesOfJustice(ctx, x, y, scale, time) {
  const tilt = Math.sin(time * 2.2) * 0.14 + 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = 'rgba(246, 196, 83, 0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -90);
  ctx.lineTo(0, 130);
  ctx.stroke();

  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.moveTo(-175, -65);
  ctx.lineTo(175, -65);
  ctx.stroke();

  for (const sx of [-175, 175]) {
    ctx.beginPath();
    ctx.moveTo(sx, -65);
    ctx.lineTo(sx - 34, 15);
    ctx.moveTo(sx, -65);
    ctx.lineTo(sx + 34, 15);
    ctx.stroke();

    ctx.fillStyle = 'rgba(246, 196, 83, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, 15, 38, 0, Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// BEAT 4 (14.15s - 17.28s): Trap #1 — Getting Angry ("Can't take a joke")
// ============================================================================
function renderBeat4_AngryTrap(ctx, t) {
  const localT = t - 14.15;
  const crackAppear = smoothRange(15.85, 16.25, t);
  const angerAmt = smoothRange(0.2, 1.4, localT);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotBotW: 680,
    spotColor: '#ef4444',
    spotAlpha: 0.45,
    showBooks: false,
  });

  drawJuryCrowdRow(ctx, { y: 1210, count: 5, time: t, alpha: 0.55 });

  // Protagonist raising clenched fists as face flushes red
  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 540,
    y: 1560,
    scale: 1.12,
    time: t,
    facing: 0,
    expression: 'angry',
    angerFlush: angerAmt,
    viewerLeftHand: { x: 355, y: 1120 - angerAmt * 45 },
    viewerRightHand: { x: 725, y: 1120 - angerAmt * 45 },
    rimColor: '#ef4444',
    rimAlpha: 0.9,
  });

  // Shattered-Glass White Stress Fracture Lines radiating from head!
  if (crackAppear > 0.02) {
    drawRadialStressCracks(ctx, 540, 1110, crackAppear, '#f8fafc');
  }
}

// ============================================================================
// BEAT 5 (17.28s - 20.85s): Trap #2 — Laughing Along ("ALLOWED" Red Stamp)
// ============================================================================
function renderBeat5_LaughAllowedTrap(ctx, t) {
  const stampP = popRange(19.72, 20.08, t, 1.55);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotBotW: 680,
    spotColor: '#eab308',
    spotAlpha: 0.42,
    showBooks: false,
  });

  drawJuryCrowdRow(ctx, { y: 1210, count: 5, time: t, alpha: 0.6 });

  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 540,
    y: 1560,
    scale: 1.12,
    time: t,
    facing: 0,
    expression: 'forcedLaugh',
    sweatDrops: 1.0,
    rimColor: '#facc15',
    rimAlpha: 0.85,
  });

  if (t >= 19.55) {
    drawRadialStressCracks(ctx, 540, 1110, smoothRange(19.55, 19.9, t), 'rgba(255,255,255,0.75)');
  }

  // Heavy Rotated Crimson Rubber Stamp: "ALLOWED"
  if (stampP > 0.02) {
    ctx.save();
    ctx.translate(540, 1460);
    ctx.rotate(-0.14);
    ctx.scale(lerp(1.8, 1.0, clamp(stampP, 0, 1.15)), lerp(1.8, 1.0, clamp(stampP, 0, 1.15)));

    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = 'rgba(24, 10, 10, 0.92)';
    drawRoundedRect(ctx, -265, -72, 530, 144, 18);
    ctx.fill();
    resetShadow(ctx);

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.font = `900 76px 'Inter', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ALLOWED', 0, 4);
    ctx.restore();
  }
}

function drawRadialStressCracks(ctx, cx, cy, alpha, color) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  const rays = 14;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + 0.19;
    const len = 260 + (i % 3) * 125;
    const mx = cx + Math.cos(a + 0.06) * (len * 0.52);
    const my = cy + Math.sin(a + 0.06) * (len * 0.52);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(mx, my);
    ctx.lineTo(cx + Math.cos(a - 0.04) * len, cy + Math.sin(a - 0.04) * len);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// BEAT 6 (20.85s - 28.95s): "So you do neither. You wait two seconds (1 -> 2)..."
// ============================================================================
function renderBeat6_TwoSecondWait(ctx, t) {
  // Slow authoritative dolly push-in from 25.2s ("You look right at him...") to 28.95s!
  const lookZoom = smoothRange(25.2, 28.85, t);
  const camScale = lerp(1.04, 1.48, lookZoom);
  const camY = lerp(1160, 1035, lookZoom);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotBotW: 580,
    spotColor: '#f6c453',
    spotAlpha: 0.4,
  });

  ctx.save();
  ctx.translate(540, 1100);
  ctx.scale(camScale, camScale);
  ctx.translate(-540, -camY);

  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 540,
    y: 1525,
    scale: 1.08,
    time: t,
    facing: 0,
    expression: t >= 28.5 ? 'speakCalm' : 'calm',
    rimColor: '#f6c453',
    rimAlpha: 0.92,
  });

  ctx.restore();

  // Golden Circular 2-Second Pause Ring ("1" -> "2") between 22.85s and 25.35s!
  if (t >= 22.85 && t < 25.45) {
    const waitElapsed = clamp((t - 23.25) / 1.9, 0, 1);
    const num = waitElapsed < 0.5 ? '1' : '2';
    const fade = clamp((25.45 - t) / 0.28, 0, 1);

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(540, 745);

    ctx.fillStyle = 'rgba(18, 14, 11, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 82, -Math.PI / 2, -Math.PI / 2 + waitElapsed * Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 84px 'Inter', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, 0, 4);
    ctx.restore();
  }
}

// ============================================================================
// BEAT 7 (28.95s - 32.25s): "What did you want to happen when you said that?"
// ============================================================================
function renderBeat7_TheQuestion(ctx, t) {
  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotBotW: 780,
    spotColor: '#f6c453',
    spotAlpha: 0.36,
  });

  drawJuryCrowdRow(ctx, { y: 1235, count: 4, time: t, lookDir: 0.85, alpha: 0.55 });

  // Calm Protagonist on Left
  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 325,
    y: 1545,
    scale: 1.0,
    time: t,
    facing: 1,
    expression: t < 31.6 ? 'speakCalm' : 'calm',
    rimColor: '#f6c453',
    rimAlpha: 0.9,
  });

  // Provoker on Right suddenly rattled, wide-eyed & sweating as the question lands!
  const rattled = smoothRange(30.4, 31.3, t);
  drawEditorialPerson(ctx, {
    role: 'provoker',
    x: 760,
    y: 1545,
    scale: 1.0,
    time: t,
    facing: -1,
    expression: rattled > 0.35 ? 'shocked' : 'cornered',
    sweatDrops: rattled,
    rimColor: '#94a3b8',
    rimAlpha: 0.45,
  });

  // Editorial Kinetic Quote Card in Upper-Mid Frame (y = 590..875 — cleanly below y=228 captions!)
  const cardPop = popRange(29.0, 29.45, t, 1.18);
  ctx.save();
  ctx.translate(540, 715);
  ctx.scale(cardPop, cardPop);

  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = 'rgba(20, 16, 13, 0.94)';
  drawRoundedRect(ctx, -435, -155, 870, 310, 28);
  ctx.fill();
  resetShadow(ctx);
  ctx.strokeStyle = '#f6c453';
  ctx.lineWidth = 3;
  ctx.stroke();

  const l1 = t >= 29.02;
  const l2 = t >= 30.18;
  const l3 = t >= 30.90;

  ctx.textAlign = 'center';
  ctx.font = `900 44px 'Inter', sans-serif`;
  if (l1) {
    ctx.fillStyle = '#fdf8ef';
    ctx.fillText('“WHAT DID YOU WANT', 0, -68);
  }
  if (l2) {
    ctx.fillStyle = '#fdf8ef';
    ctx.fillText('TO HAPPEN WHEN', 0, 4);
  }
  if (l3) {
    ctx.fillStyle = '#f6c453';
    ctx.fillText('YOU SAID THAT?”', 0, 78);
  }
  ctx.restore();
}

// ============================================================================
// BEAT 8 (32.25s - 40.35s): Isolated Provoker & Two Doors (ADMIT IT vs TAKE IT BACK)
// ============================================================================
function renderBeat8_TwoDoors(ctx, t) {
  const doorsPop = popRange(33.2, 33.85, t, 1.2);
  const redLit = smoothRange(34.15, 34.65, t);
  const blueLit = smoothRange(36.4, 37.0, t);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotTopW: 95,
    spotBotW: 480,
    spotColor: '#cbd5e1',
    spotAlpha: 0.28,
    showBooks: false,
  });

  // Two Tall 2.5D Option Doors behind Cornered Provoker!
  if (doorsPop > 0.02) {
    drawOptionDoor(ctx, {
      cx: 305,
      cy: 865,
      scale: doorsPop,
      label1: 'ADMIT',
      label2: 'IT',
      sub: 'Wanted to embarrass',
      baseCol: '#7f1d1d',
      litCol: '#ef4444',
      litAmt: redLit,
    });

    drawOptionDoor(ctx, {
      cx: 775,
      cy: 865,
      scale: doorsPop,
      label1: 'TAKE IT',
      label2: 'BACK',
      sub: 'Meant nothing by it',
      baseCol: '#1e3a5f',
      litCol: '#38bdf8',
      litAmt: blueLit,
    });
  }

  // Cornered Sweating Provoker shrunk down in the center spotlight below the two doors!
  drawEditorialPerson(ctx, {
    role: 'provoker',
    x: 540,
    y: 1615,
    scale: 0.86,
    time: t,
    facing: blueLit > 0.4 ? 1 : redLit > 0.4 ? -1 : 0,
    expression: 'cornered',
    sweatDrops: 1.0,
    rimColor: blueLit > 0.4 ? '#38bdf8' : '#ef4444',
    rimAlpha: 0.75,
  });
}

function drawOptionDoor(ctx, { cx, cy, scale, label1, label2, sub, baseCol, litCol, litAmt }) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Door spotlight halo when active
  if (litAmt > 0.03) {
    const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 280);
    g.addColorStop(0, hexToRgba(litCol, 0.45 * litAmt));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 280, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = litAmt > 0.3 ? litCol : baseCol;
  drawRoundedRect(ctx, -145, -265, 290, 530, 18);
  ctx.fill();
  resetShadow(ctx);

  ctx.strokeStyle = litAmt > 0.3 ? '#ffffff' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = litAmt > 0.3 ? 4 : 2;
  ctx.stroke();

  // Architectural recessed door panels
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -112, -230, 224, 215, 10);
  ctx.stroke();
  drawRoundedRect(ctx, -112, 18, 224, 210, 10);
  ctx.stroke();

  // Brass doorknob
  ctx.fillStyle = '#f6c453';
  ctx.beginPath();
  ctx.arc(96, 12, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 42px 'Inter', sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label1, 0, -135);
  ctx.fillText(label2, 0, -85);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `600 19px 'Inter', sans-serif`;
  ctx.fillText(sub, 0, 125);

  ctx.restore();
}

// ============================================================================
// BEAT 9 (40.35s - 45.65s): Checklist Pills (✓ NO INSULT, ✓ NO ARGUMENT) + Shrinking Bully
// ============================================================================
function renderBeat9_ShrinkingProvoker(ctx, t) {
  const pill1 = popRange(40.75, 41.25, t, 1.28);
  const pill2 = popRange(42.15, 42.65, t, 1.28);
  const shrink = smoothRange(42.9, 45.1, t);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 350,
    spotBotW: 660,
    spotColor: '#f6c453',
    spotAlpha: 0.38,
  });

  drawJuryCrowdRow(ctx, { y: 1245, count: 4, time: t, lookDir: 0.8, alpha: 0.55 });

  // Composed Tall Protagonist on Left
  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 330,
    y: 1550,
    scale: 1.05,
    time: t,
    facing: 1,
    expression: 'calm',
    rimColor: '#f6c453',
    rimAlpha: 0.9,
  });

  // Provoker Physically Shrinking Down as he tries to explain himself!
  const provS = lerp(0.98, 0.56, shrink);
  drawEditorialPerson(ctx, {
    role: 'provoker',
    x: 760,
    y: lerp(1550, 1650, shrink),
    scale: provS,
    time: t,
    facing: -1,
    expression: 'cornered',
    sweatDrops: 1.0,
  });

  // Crisp Emerald-Gold Checkmark Pills
  if (pill1 > 0.02) {
    drawCheckPill(ctx, 540, 560, 'NO INSULT', pill1);
  }
  if (pill2 > 0.02) {
    drawCheckPill(ctx, 540, 685, 'NO ARGUMENT', pill2);
  }
}

function drawCheckPill(ctx, x, y, label, pop) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);

  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = 'rgba(17, 26, 22, 0.95)';
  drawRoundedRect(ctx, -270, -48, 540, 96, 48);
  ctx.fill();
  resetShadow(ctx);

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(-205, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-217, 0);
  ctx.lineTo(-207, 10);
  ctx.lineTo(-191, -10);
  ctx.stroke();

  ctx.fillStyle = '#ecfdf5';
  ctx.font = `900 34px 'Inter', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 28, 2);

  ctx.restore();
}

// ============================================================================
// BEAT 10 (45.65s - 49.18s): Dignified Finale ("No dignified way to explain cruelty")
// ============================================================================
function renderBeat10_DignifiedFinale(ctx, t) {
  const localT = t - 45.65;
  const push = smoothRange(0, 3.2, localT);

  drawLibrarySpotlightStage(ctx, {
    time: t,
    spotX: 540,
    spotBotW: 640,
    spotColor: '#f6c453',
    spotAlpha: 0.44,
  });

  ctx.save();
  ctx.translate(540, 1120);
  ctx.scale(lerp(1.06, 1.18, push), lerp(1.06, 1.18, push));
  ctx.translate(-540, -1120);

  // Calm Protagonist holding warm steaming ceramic coffee mug
  drawEditorialPerson(ctx, {
    role: 'protagonist',
    x: 540,
    y: 1540,
    scale: 1.1,
    time: t,
    facing: 0,
    expression: 'calm',
    viewerRightHand: { x: 545, y: 1330 },
    rightProp: 'coffee',
    rimColor: '#f6c453',
    rimAlpha: 0.95,
  });
  ctx.restore();

  // Golden Takeaway Pill rising smoothly at bottom
  const badgePop = popRange(46.3, 46.9, t, 1.2);
  if (badgePop > 0.02) {
    ctx.save();
    ctx.translate(540, 1640);
    ctx.scale(badgePop, badgePop);

    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = 'rgba(20, 16, 13, 0.96)';
    drawRoundedRect(ctx, -420, -82, 840, 164, 34);
    ctx.fill();
    resetShadow(ctx);

    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.fillStyle = '#f6c453';
    ctx.font = `800 20px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('PSYCHOLOGICAL COMPOSURE', 0, -24);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px 'Inter', sans-serif`;
    ctx.fillText('Make Cruelty Explain Itself.', 0, 28);
    ctx.restore();
  }
}
