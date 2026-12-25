// map-editor-check.mjs - draws every asset of the map editor (all looks, all storeys, all turns) in a real browser and names those that fail.  node test/map-editor-check.mjs   Env: BASE_URL, EXE (path of a browser)
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8797";
const browser = await chromium.launch({ ...(process.env.EXE ? { executablePath: process.env.EXE } : { channel: "msedge" }), args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] }), p = await browser.newPage(), log = [];
p.on("pageerror", (e) => log.push("pageerror " + e.message)); await p.goto(BASE + "/api/auth/fake?name=Ada"); await p.goto(BASE + "/?start"); await p.waitForSelector("#start:not(.st-wait) [data-editor]", { timeout: 60000 });
const out = await p.evaluate(async () => {
  const { ASSETS } = await import("/map-assets.js"), M = await import("/map-models.js"), D = await import("/map-data.js"), bad = [], heavy = []; let n = 0;
  const tris = (o) => { let t = 0; (o.isBufferGeometry ? { traverse: (f) => f({ geometry: o }) } : o).traverse((q) => { const g = q.geometry; if (g) t += (g.index ?? g.attributes.position).count / 3; }); return t; };
  const go = (id, f) => { n++; try { const o = f(); if (!o) return bad.push(id + ": nothing drawn"); const g = o.isObject3D || o.isBufferGeometry ? o : null; if (g) { let nan = false; (g.isBufferGeometry ? { traverse: (h) => h({ geometry: g }) } : g).traverse((q) => { if (q.geometry?.attributes.position.array.some(Number.isNaN)) nan = true; }); if (nan) bad.push(id + ": broken points"); heavy.push([Math.round(tris(g)), id]); } } catch (e) { bad.push(id + ": " + e.message); } };
  for (const a of Object.values(ASSETS)) {
    if (!M.drawn(a)) { bad.push(a.id + ": no drawing"); continue; }
    if (a.col === "house") { for (let fl = a.floors ? a.minFl ?? 1 : a.fl; fl <= (a.floors ?? a.fl); fl++) for (const r of [0, 90, 180, 270]) go(`${a.id} ${fl}/${r}`, () => M.houseMesh(D.houseOf({ a: a.id, x: 1000, y: 1000, r, s: 7 * fl + r, fl }), [])); }
    else if (a.col !== "block") for (let v = 0; v < M.VARIANTS; v++) go(`${a.id} #${v}`, () => M.shapeOf(a.id, v));
  }
  for (const a of Object.values(ASSETS)) { if (a.body) for (let v = 0; v < M.VARIANTS; v++) go(`${M.yardOf(a)} #${v}`, () => M.shapeOf(M.yardOf(a), v)); if (a.with) for (const r of [0, 90, 180, 270]) go(`${a.id} whole/${r}`, () => M.wholeItem({ a: a.id, x: 1000, y: 1000, r, s: 7 + r, fl: a.fl ?? 1 })); }
  for (const kind of ["aegis", "krasny", "cartel", "freedom", "dirt"]) for (const w of [1, 2, 3, 4]) go(`road ${kind} ${w}`, () => M.roadMesh(kind, 700, 0.3, w));
  return { n, bad, heavy: heavy.sort((a, b) => b[0] - a[0]).slice(0, 8) };
});
await browser.close(); console.log(`${out.n} drawings, triangles of the largest: ${out.heavy.map((h) => h.join(" ")).join(", ")}`); for (const b of [...out.bad, ...log].slice(0, 25)) console.log("FAIL " + b); if (out.bad.length || log.length) process.exit(1); console.log("ok");
