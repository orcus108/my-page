// Records the Relational drop interaction as a looping video for screens too small or touch-only to use it.
//
// The page is captured with Chrome's screencast at 2x, then a virtual camera crops each frame: wide when
// the whole desk matters, close enough to read a hint when one appears. Output is H.264, 4:3, plus a poster.
//
// Needs: the site built and served (npm run build, then any static server on site/), Google Chrome,
// ffmpeg, and playwright-core (set PLAYWRIGHT_CORE to its folder if it isn't resolvable from here).
//
//   SITE=http://localhost:8732 PLAYWRIGHT_CORE=/path/to/playwright-core node lab/01-relational-drop/record.mjs
//
// Writes content/experiments/relational-drop.mp4 and relational-drop.jpg.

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
const W0 = 1200, H0 = 760, DPR = 2;           // desk size in CSS px, capture scale
const OUT_W = 1080, OUT_H = 810, FPS = 30;    // 4:3 output
const ASPECT = OUT_H / OUT_W;
const BG = "#f7f7f5";                          // the desk's background, used past its edges

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now() / 1000;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

// Camera: a 4:3 window of width w centred on (x, y), in desk CSS px. Wide shows the whole desk.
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

// Headless Chrome screencasts its window, not the emulated viewport, so size the window to the desk at 2x.
const browser = await chromium.launch({ channel: "chrome", headless: true, args: [`--window-size=${W0},${H0}`, `--force-device-scale-factor=${DPR}`] });
const context = await browser.newContext({ viewport: { width: W0, height: H0 }, deviceScaleFactor: DPR, reducedMotion: "no-preference" });
const page = await context.newPage();
await page.goto(`${SITE}/experiments/relational-drop/app/?embed`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);

// A visible pointer for the real-input part (the demonstration draws its own).
await page.evaluate(() => {
  const c = document.createElement("div");
  c.style.cssText = "position:fixed;left:0;top:0;z-index:9999;pointer-events:none;opacity:0;transition:opacity .25s;will-change:transform";
  c.innerHTML = '<svg width="20" height="24" viewBox="0 0 20 24"><path d="M2.5 1.8v17.6l4.6-4.3 3.2 7.1 3-1.4-3.1-6.9 6.3-.3z" fill="#000" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  document.body.appendChild(c);
  let x = 0, y = 0, down = false;
  const set = () => { c.style.transform = `translate(${x - 3}px,${y - 2}px) scale(${down ? 0.86 : 1})`; };
  addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; set(); }, true);
  addEventListener("pointerdown", () => { down = true; set(); }, true);
  addEventListener("pointerup", () => { down = false; set(); }, true);
  window.__cursor = (on) => { c.style.opacity = on ? 1 : 0; };
  // "Try carrying this" is an invitation; nobody watching a video can take it up.
  new MutationObserver(() => document.querySelectorAll(".wh").forEach((w) => w.remove())).observe(document.body, { childList: true, subtree: true });
});
const rect = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
const icon = (id) => rect(`[data-id="${id}"] .ic`);
const day = (id) => rect(`[data-id="${id}"]`);
let mouse = { x: 900, y: 640 };
const glide = async (ms, p) => {
  const t0 = performance.now();
  for (;;) {
    const t = Math.min(1, (performance.now() - t0) / ms), e = ease(t);
    mouse = { x: bez(p[0], p[2], p[4], p[6], e), y: bez(p[1], p[3], p[5], p[7], e) };
    await page.mouse.move(mouse.x, mouse.y);
    if (t >= 1) break;
    await wait(12);
  }
};

const frames = [];
const cdp = await context.newCDPSession(page);
// Frames are timed by arrival: metadata.timestamp runs on a different clock from the camera shots.
cdp.on("Page.screencastFrame", (f) => { frames.push({ t: now(), data: f.data }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W0 * DPR, maxHeight: H0 * DPR, everyNthFrame: 1 });
await wait(300);
const T0 = now();
globalThis.T0 = T0;
shot(WIDE, 0);
await page.mouse.move(mouse.x, mouse.y);
await wait(900);

// 1. The built-in demonstration: the lease, to the income sheet, then to 5 January.
const lease = await icon("rent"), income = await icon("income"), jan5 = await day("d-2027-01-05");
await page.evaluate(() => { window.__lab.playGhost(); });  // not awaited: the camera follows along
await wait(900);
shot(around([lease, income], 70, 620), 1.1);
await wait(2500);
shot(around([jan5], 70, 620), 1.6);
await wait(3300);
shot(WIDE, 1.1);
await wait(1500);

// 2. The renewal: the whole desk lights up; held over last year's agreement, the evidence appears; dropped, the two compare.
const renewal = await icon("renewal"), c2026 = await icon("c2026");
const rc = { x: renewal.x + renewal.w / 2, y: renewal.y + renewal.h / 2 }, cc = { x: c2026.x + c2026.w / 2, y: c2026.y + c2026.h / 2 };
await page.evaluate(() => window.__cursor(true));
await glide(900, [mouse.x, mouse.y, mouse.x - 120, mouse.y - 200, rc.x + 120, rc.y + 120, rc.x, rc.y]);
await wait(250);
await page.mouse.down();
// A carry starts once the pointer moves; nudge it so the whole desk lights up while the camera is wide.
await glide(260, [rc.x, rc.y, rc.x + 6, rc.y - 6, rc.x + 14, rc.y - 12, rc.x + 18, rc.y - 16]);
await wait(1600);
await glide(1500, [rc.x + 18, rc.y - 16, rc.x + 30, rc.y - 150, cc.x - 40, cc.y - 140, cc.x, cc.y]);
await wait(700);
const card = await rect(".pv");
shot(around(card ? [c2026, card] : [c2026], 40, 640), 1.0);
await wait(3000);
await page.mouse.up();
await wait(450);
const sheetRect = await rect(".sheet");
if (sheetRect) shot(around([sheetRect], 30, 700), 1.0);
await wait(3400);
shot(WIDE, 1.0);
await page.keyboard.press("Escape");
await page.evaluate(() => window.__cursor(false));
await wait(1500);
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

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "rd-rec-"));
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
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(tmp, "%05d.jpg"), "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(outDir, "relational-drop.mp4")]);
await sharp(path.join(tmp, "00000.jpg")).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(outDir, "relational-drop.jpg"));
await fs.rm(tmp, { recursive: true, force: true });
console.log(`${count} frames, ${(T1 - T0).toFixed(1)}s, ${frames.length} captured, ${shots.length} shots`);
