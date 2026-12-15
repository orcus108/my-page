// Records The missing slider as a looping video for screens too small or touch-only to use it.
//
// Same method as lab/01-relational-drop/record.mjs: Chrome's screencast at 2x, then a virtual camera
// crops each frame, wide when the whole picture matters and close enough to read a slider's name when
// one appears. It records the built-in demonstration, which ends where it started, so the video loops.
//
// Needs: the site built and served (npm run build, then any static server on site/), Google Chrome,
// ffmpeg, and playwright-core (set PLAYWRIGHT_CORE to its folder if it isn't resolvable from here).
//
//   SITE=http://localhost:8732 PLAYWRIGHT_CORE=/path/to/playwright-core node lab/02-missing-slider/record.mjs
//
// Writes content/experiments/missing-slider.mp4 and missing-slider.jpg.

import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..", "..");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const sharp = require(path.join(repo, "node_modules", "sharp"));

const SITE = process.env.SITE || "http://localhost:8732";
const W0 = 1200, H0 = 760, DPR = 2;           // stage size in CSS px, capture scale
const OUT_W = 1080, OUT_H = 810, FPS = 30;    // 4:3 output
const ASPECT = OUT_H / OUT_W;
const BG = "#f7f7f5";                          // the stage's background, used past its edges

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now() / 1000;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Camera: a 4:3 window of width w centred on (x, y), in stage CSS px. Wide shows the whole stage.
const WIDE = { x: W0 / 2, y: H0 / 2, w: W0 };
const clampCam = ({ x, y, w }) => {
  const h = w * ASPECT;
  const cx = w >= W0 ? W0 / 2 : Math.min(Math.max(x, w / 2), W0 - w / 2);
  const cy = h >= H0 ? H0 / 2 : Math.min(Math.max(y, h / 2), H0 - h / 2);
  return { x: cx, y: cy, w };
};
const around = (rects, pad = 40, min = 600) => {
  const l = Math.min(...rects.map((r) => r.x)) - pad, t = Math.min(...rects.map((r) => r.y)) - pad;
  const r = Math.max(...rects.map((q) => q.x + q.w)) + pad, b = Math.max(...rects.map((q) => q.y + q.h)) + pad;
  const w = Math.min(W0, Math.max(min, r - l, (b - t) / ASPECT));
  return clampCam({ x: (l + r) / 2, y: (t + b) / 2, w });
};
const shots = [];
const shot = (cam, dur = 0.9) => { shots.push({ t: now(), dur, cam: clampCam(cam) }); if (process.env.DEBUG) console.log(`shot ${(now() - (globalThis.T0 || now())).toFixed(2)}s`, JSON.stringify(clampCam(cam))); };

// Headless Chrome screencasts its window, not the emulated viewport, so size the window to the stage at 2x.
const browser = await chromium.launch({ channel: "chrome", headless: true, args: [`--window-size=${W0},${H0}`, `--force-device-scale-factor=${DPR}`] });
const context = await browser.newContext({ viewport: { width: W0, height: H0 }, deviceScaleFactor: DPR, reducedMotion: "no-preference" });
const page = await context.newPage();
await page.goto(`${SITE}/experiments/missing-slider/app/?embed`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => document.documentElement.classList.contains("fok"));
// "Drag this onto the poster" is an invitation; nobody watching a video can take it up.
await page.evaluate(() => new MutationObserver(() => document.querySelectorAll(".wh").forEach((w) => w.remove())).observe(document.body, { childList: true, subtree: true }));

const rect = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
const until = (fn) => page.waitForFunction(fn, null, { polling: 30, timeout: 20000 });
const POSTER = { x: 214, y: 56, w: 480, h: 640 };

const frames = [];
const cdp = await context.newCDPSession(page);
// Frames are timed by arrival: metadata.timestamp runs on a different clock from the camera shots.
cdp.on("Page.screencastFrame", (f) => { frames.push({ t: now(), data: f.data }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W0 * DPR, maxHeight: H0 * DPR, everyNthFrame: 1 });
await wait(300);
const T0 = now();
globalThis.T0 = T0;
shot(WIDE, 0);
await wait(1000);

// The demonstration: version 2 carried onto the poster, its slider pushed too far, pulled apart,
// and the layout half pushed back, leaving hand-lettered type in a strict grid.
await page.evaluate(() => { window.__lab.playGhost(); });  // not awaited: the camera follows along
await until(() => document.querySelector(".bt.on"));
const card = await rect(".bt");
shot(around([card, { x: card.x, y: card.y, w: card.w, h: 260 }], 30, 640), 0.8);  // the carry card, readable
await until(() => window.__lab.st.sl.length === 1);
await wait(250);
const panelTop = await rect(".panel");
shot(around([{ x: panelTop.x, y: panelTop.y + 110, w: panelTop.w, h: 150 }], 24, 620), 0.8);   // the slider arrives
await until(() => window.__lab.st.sl[0] && window.__lab.st.sl[0].val > 0.04);
shot(around([POSTER, { x: 724, y: 150, w: 452, h: 110 }], 10, 980), 0.9);     // the poster moves with it
await until(() => document.querySelector(".ms.pulling"));
shot(around([{ x: 724, y: 150, w: 452, h: 200 }], 24, 640), 0.6);             // pulled apart
await until(() => { const s = window.__lab.st.sl[0]; return s && s.kids && s.kids[1].val < 0.9; });
shot(around([POSTER, { x: 724, y: 150, w: 452, h: 200 }], 10, 980), 0.9);     // the layout half goes back
await until(() => !document.querySelector(".gc"));
shot(WIDE, 1.0);
await wait(1700);
const T1 = now();
await cdp.send("Page.stopScreencast");
await browser.close();

// Camera at time t: each shot eases from wherever the camera was when it began.
const camAt = (t) => {
  let cam = shots[0].cam;
  for (const s of shots) {
    if (s.t > t) break;
    const p = s.dur ? ease(Math.min(1, (t - s.t) / s.dur)) : 1;
    cam = { x: cam.x + (s.cam.x - cam.x) * p, y: cam.y + (s.cam.y - cam.y) * p, w: cam.w + (s.cam.w - cam.w) * p };
  }
  return cam;
};

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "ms-rec-"));
const pad = Math.ceil(((W0 * ASPECT) - H0) / 2) + 2;
frames.sort((a, b) => a.t - b.t);
// Screencast frames may arrive smaller than the 2x asked for; crop at whatever scale they came in.
const first = await sharp(Buffer.from(frames[0].data, "base64")).metadata();
const S = first.width / W0;
console.log(`frames ${first.width}x${first.height}`);
let fi = 0, count = 0;
for (let t = T0; t <= T1; t += 1 / FPS) {
  while (fi + 1 < frames.length && frames[fi + 1].t <= t) fi++;
  const cam = camAt(t), h = cam.w * ASPECT;
  const left = Math.round((cam.x - cam.w / 2) * S), top = Math.round((cam.y - h / 2 + pad) * S);
  const extended = await sharp(Buffer.from(frames[fi].data, "base64")).extend({ top: Math.round(pad * S), bottom: Math.round(pad * S), background: BG }).toBuffer();
  const x0 = Math.max(0, left), y0 = Math.max(0, top);
  const img = await sharp(extended).extract({ left: x0, top: y0, width: Math.min(Math.round(cam.w * S), first.width - x0), height: Math.min(Math.round(h * S), first.height + 2 * Math.round(pad * S) - y0) }).resize(OUT_W, OUT_H, { kernel: "lanczos3" }).jpeg({ quality: 95 }).toBuffer();
  await fs.writeFile(path.join(tmp, `${String(count++).padStart(5, "0")}.jpg`), img);
}
const outDir = path.join(repo, "content", "experiments");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(tmp, "%05d.jpg"), "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(outDir, "missing-slider.mp4")]);
await sharp(path.join(tmp, "00000.jpg")).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(outDir, "missing-slider.jpg"));
await fs.rm(tmp, { recursive: true, force: true });
console.log(`${count} frames, ${(T1 - T0).toFixed(1)}s, ${frames.length} captured, ${shots.length} shots`);
