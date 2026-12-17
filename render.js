// Deterministic 1080x1920 30fps Playwright Chromium + FFmpeg adelay/amix Renderer

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const VOICEOVER_PATH = path.join(__dirname, 'audio', 'voiceover.mp3');
const SFX_DIR = path.join(__dirname, 'audio', 'sfx');
const MIXED_AUDIO_PATH = path.join(__dirname, 'audio', 'mixed_master.wav');
const OUTPUT_MP4_PATH = path.join(__dirname, 'output.mp4');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = cleanUrl === '/' ? '/index.html' : cleanUrl;
      const fullPath = path.normalize(path.join(rootDir, rel));
      if (!fullPath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      fs.readFile(fullPath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function launchBrowser() {
  const args = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-gpu-vsync',
    '--font-render-hinting=none',
  ];
  try {
    return await chromium.launch({ headless: true, args });
  } catch (err) {
    for (const channel of ['chrome', 'msedge']) {
      try {
        console.log(`[render] Falling back to local channel="${channel}"`);
        return await chromium.launch({ headless: true, channel, args });
      } catch (_) {}
    }
    throw err;
  }
}

function measureAudioDuration(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return parseFloat(out);
}

function amixSupportsNormalizeFlag() {
  try {
    return execFileSync('ffmpeg', ['-hide_banner', '-h', 'filter=amix'], { encoding: 'utf8' }).includes('normalize');
  } catch (_) {
    return false;
  }
}

function buildMixedMasterAudio(duration) {
  const manifestPath = path.join(SFX_DIR, 'sfx_manifest.json');
  const ambientPath = path.join(SFX_DIR, 'ambient_pad.wav');
  if (!fs.existsSync(manifestPath) || !fs.existsSync(ambientPath)) return VOICEOVER_PATH;

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const validCues = (manifest.cues || []).filter((c) => {
    const p = path.join(SFX_DIR, c.file);
    return fs.existsSync(p) && Number(c.time) >= 0 && Number(c.time) < duration;
  });

  const hasNormalize = amixSupportsNormalizeFlag();
  const totalInputs = 2 + validCues.length;
  const normGain = hasNormalize ? 1 : totalInputs;

  const inputArgs = ['-y', '-i', VOICEOVER_PATH, '-i', ambientPath];
  const filterLines = [
    `[0:a]aresample=44100,aformat=channel_layouts=stereo,volume=0dB[vo]`,
    `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=-26dB[pad]`,
  ];
  const mixLabels = ['[vo]', '[pad]'];

  validCues.forEach((cue, idx) => {
    const inIdx = idx + 2;
    const delayMs = Math.max(0, Math.round(Number(cue.time) * 1000));
    inputArgs.push('-i', path.join(SFX_DIR, cue.file));
    const lbl = `[s${idx}]`;
    filterLines.push(
      `[${inIdx}:a]aresample=44100,aformat=channel_layouts=stereo,volume=-15dB,adelay=${delayMs}|${delayMs}${lbl}`
    );
    mixLabels.push(lbl);
  });

  const normOpt = hasNormalize ? ':normalize=0' : '';
  const postGain = normGain > 1 ? `,volume=${normGain}` : '';
  filterLines.push(
    `${mixLabels.join('')}amix=inputs=${totalInputs}:duration=first:dropout_transition=0${normOpt}${postGain},alimiter=limit=0.96[outa]`
  );

  execFileSync(
    'ffmpeg',
    [
      ...inputArgs,
      '-filter_complex', filterLines.join(';'),
      '-map', '[outa]',
      '-t', duration.toFixed(4),
      '-ar', '44100',
      '-ac', '2',
      MIXED_AUDIO_PATH,
    ],
    { stdio: 'inherit' }
  );
  return MIXED_AUDIO_PATH;
}

async function renderPreviews(page, timestamps) {
  const previewDir = path.join(__dirname, 'preview');
  fs.mkdirSync(previewDir, { recursive: true });
  for (const t of timestamps) {
    await page.evaluate((sec) => window.setTime(sec), t);
    const tag = String(t).replace('.', '_').padStart(2, '0');
    const outPng = path.join(previewDir, `preview_t${tag}.png`);
    await page.screenshot({ path: outPng, type: 'png' });
    console.log(`[preview] Saved ${outPng} (t = ${t}s)`);
  }
}

async function renderFullVideo(page, duration, audioMasterPath) {
  const totalFrames = Math.max(1, Math.round(duration * FPS));
  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-framerate', String(FPS),
      '-i', '-',
      '-i', audioMasterPath,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '16',
      '-pix_fmt', 'yuv420p',
      '-r', String(FPS),
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      OUTPUT_MP4_PATH,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  const done = new Promise((resolve, reject) => {
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exited ${code}`))));
  });

  for (let frame = 0; frame < totalFrames; frame++) {
    const t = frame / FPS;
    await page.evaluate((sec) => window.setTime(sec), t);
    const png = await page.screenshot({ type: 'png' });
    if (!ffmpeg.stdin.write(png)) {
      await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }
    if (frame % 150 === 0 || frame === totalFrames - 1) {
      console.log(`[render] Frame ${frame + 1}/${totalFrames} (t=${t.toFixed(2)}s)`);
    }
  }

  ffmpeg.stdin.end();
  await done;
  console.log(`[render] Wrote ${OUTPUT_MP4_PATH}`);
}

async function main() {
  const args = process.argv.slice(2);
  const isPreview = args.includes('--preview');
  const isMixOnly = args.includes('--mix-only');
  const timesIdx = args.indexOf('--times');
  // Credit-saving 2 preview PNGs: t = 12 (Courtroom Judge/Defendant/Jury) and t = 37 (Two Doors: ADMIT IT vs TAKE IT BACK)
  const previewTimes =
    timesIdx !== -1 && args[timesIdx + 1]
      ? args[timesIdx + 1].split(',').map(Number)
      : [12, 37];

  const duration = measureAudioDuration(VOICEOVER_PATH);
  if (isMixOnly) {
    buildMixedMasterAudio(duration);
    return;
  }

  const audioMaster = isPreview ? VOICEOVER_PATH : buildMixedMasterAudio(duration);
  const { server, url } = await startStaticServer(__dirname);

  let browser;
  try {
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', (err) => console.error('[pageerror]', err));
    await page.goto(`${url}/index.html?headless=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__READY__ === true, null, { timeout: 15000 });

    if (isPreview) await renderPreviews(page, previewTimes);
    else await renderFullVideo(page, duration, audioMaster);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[render] Fatal:', err);
  process.exit(1);
});
