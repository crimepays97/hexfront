// hq-leak.mjs - which textures stay alive after the high-quality mode goes off (diagnosis for hq-switch.mjs). Needs BASE_URL.
// Watches every texture that the renderer uploads after the first picture (the renderer registers a 'dispose' listener on upload and removes it on dispose).
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on("pageerror", (e) => console.log("pageerror: " + e.message));
await page.goto(`${BASE}/world-view.html?n=0&x=5200&y=2300&zoom=6`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.evaluate(async () => {
  const T = await import("three"); const live = new Map(); window.__live = live;
  const add = T.EventDispatcher.prototype.addEventListener, rem = T.EventDispatcher.prototype.removeEventListener;
  T.EventDispatcher.prototype.addEventListener = function (type, fn) { if (type === "dispose" && (this.isTexture ? fn.name === "onTextureDispose" : fn.name === "onRenderTargetDispose") && !live.has(this)) live.set(this, new Error().stack.split("\n").slice(2, 7).map((s) => s.trim().replace(/https?:\/\/[^/]+/, "")).join(" < ")); return add.apply(this, arguments); };
  T.EventDispatcher.prototype.removeEventListener = function (type, fn) { if (type === "dispose" && (this.isTexture || this.isRenderTarget)) live.delete(this); return rem.apply(this, arguments); };
});
const snap = (label) => page.evaluate(async (label) => {
  await new Promise((r) => setTimeout(r, 1500));
  const rows = [...window.__live].map(([t, s]) => `${t.constructor.name} ${t.isRenderTarget ? t.width + "x" + t.height + " tex" + (t.textures ? t.textures.length : 1) : (t.name || "-") + " " + (t.image?.width ?? "?") + "x" + (t.image?.height ?? "?")} :: ${s.replace(/\(?\/three@[^)]*\)?/g, "").slice(0, 330)}`);
  return { label, textures: window.__hf3d.renderer.info.memory.textures, tracked: rows.length, rows };
}, label);
const set = (v) => page.evaluate((v) => { window.__hf3d.R.setQuality({ hq: v, tex: v }); }, v);
const waitOn = () => page.waitForFunction(async () => (await import("/hq-tex.js")).hqReady(), null, { timeout: 60000 });
const fx = process.env.ONLY ? JSON.parse(process.env.ONLY) : null; // e.g. ONLY='["grade"]': all other effects off
if (fx) await page.evaluate((keep) => { for (const n of window.__hqfx.list()) window.__hqfx.enable(n, keep.includes(n)); }, fx);
const out = [await snap("start")];
await set(true); await waitOn(); await new Promise((r) => setTimeout(r, 6000)); out.push(await snap("on"));
await set(false); out.push(await snap("off"));
await set(true); await waitOn(); out.push(await snap("on again"));
await set(false); out.push(await snap("off again"));
for (const o of out) { console.log(`== ${o.label}: textures ${o.textures}, tracked ${o.tracked}`); if (process.env.ALL || /off/.test(o.label)) for (const r of o.rows) console.log("   " + r); }
await browser.close();
