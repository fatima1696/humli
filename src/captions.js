// Bold Top-Third Centered Editorial Captions (2-4 words per phrase, active-word gold highlight)
// Driven strictly from captions.json extracted via faster-whisper (y = 228, never overlaps heads).

import { clamp, lerp, easeOutBack, drawRoundedRect, resetShadow } from './math.js';

export function drawSyncedCaptions(ctx, captionsData, time) {
  if (!captionsData || !Array.isArray(captionsData.phrases)) return;

  let phrase = null;
  for (let i = 0; i < captionsData.phrases.length; i++) {
    const p = captionsData.phrases[i];
    const nextP = captionsData.phrases[i + 1];
    const naturalEnd = p.displayEnd ?? p.end + 0.25;
    const bridgedEnd =
      nextP && nextP.start - p.end < 0.55 ? nextP.start - 0.05 : Math.max(naturalEnd, p.end + 0.18);
    if (time >= p.start - 0.06 && time < bridgedEnd) {
      phrase = p;
      break;
    }
  }
  if (!phrase || !phrase.words || phrase.words.length === 0) return;

  let activeIdx = 0;
  for (let i = 0; i < phrase.words.length; i++) {
    if (time >= phrase.words[i].start - 0.03) {
      activeIdx = i;
    }
  }

  const enterT = clamp((time - (phrase.start - 0.06)) / 0.10, 0, 1);
  const popScale = lerp(0.97, 1.0, easeOutBack(enterT, 1.15));

  ctx.save();
  const centerX = 540;
  const centerY = 228;
  const fontSize = 54;
  const wordGap = 18;

  ctx.font = `900 ${fontSize}px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`;

  const items = phrase.words.map((w, idx) => {
    const text = w.word.trim().toUpperCase();
    const width = ctx.measureText(text).width;
    const isActive = idx === activeIdx;
    const wordAge = isActive ? clamp((time - w.start) / 0.10, 0, 1) : 0;
    const scale = isActive ? lerp(1.0, 1.09, easeOutBack(wordAge, 1.6)) : 1.0;
    return {
      text,
      width,
      isActive,
      isPast: idx < activeIdx,
      scale,
    };
  });

  const rawWidth =
    items.reduce((sum, m) => sum + m.width * (m.isActive ? 1.06 : 1.0), 0) +
    wordGap * Math.max(0, items.length - 1);

  const maxWidth = 890;
  const fit = rawWidth > maxWidth ? maxWidth / rawWidth : 1.0;

  ctx.translate(centerX, centerY);
  ctx.scale(popScale * fit, popScale * fit);

  const padX = 34;
  const padY = 20;
  const boxW = rawWidth + padX * 2;
  const boxH = fontSize + padY * 2;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(16, 13, 11, 0.85)';
  drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 22);
  ctx.fill();
  resetShadow(ctx);

  ctx.strokeStyle = 'rgba(246, 196, 83, 0.28)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  let cursorX = -rawWidth / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const m of items) {
    const slotW = m.width * (m.isActive ? 1.06 : 1.0);
    const wx = cursorX + slotW / 2;

    ctx.save();
    ctx.translate(wx, 0);
    ctx.scale(m.scale, m.scale);

    if (m.isActive) {
      const bxPad = 12;
      const byPad = 7;
      ctx.fillStyle = '#f6c453';
      ctx.shadowColor = 'rgba(246, 196, 83, 0.45)';
      ctx.shadowBlur = 16;
      drawRoundedRect(
        ctx,
        -m.width / 2 - bxPad,
        -fontSize / 2 - byPad,
        m.width + bxPad * 2,
        fontSize + byPad * 2,
        12
      );
      ctx.fill();
      resetShadow(ctx);

      ctx.fillStyle = '#15110e';
      ctx.fillText(m.text, 0, 2);
    } else {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#100c09';
      ctx.lineWidth = 6;
      ctx.strokeText(m.text, 0, 2);
      ctx.fillStyle = m.isPast ? '#fdf8ef' : 'rgba(253, 248, 239, 0.82)';
      ctx.fillText(m.text, 0, 2);
    }

    ctx.restore();
    cursorX += slotW + wordGap;
  }

  ctx.restore();
}
