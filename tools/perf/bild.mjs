// node tools/perf/bild.mjs - frame time of the real game in Chrome, in a standing fight of N units a side. Needs a running dev server (BASE, default http://127.0.0.1:8795) and playwright-core.
// Env: MAPID ("" desert | vostokgorod), N (a side, default 100), VIEW (feld | nah), SECS (default 15), SLOW (CPU throttle, default 1), PROF=1 (where the time goes), SOUND=1, HP (default 5e7: nobody dies; 0 = real health), W/H/DPR, LABEL
import { boot } from "./boot.mjs";
const E = process.env, N = +(E.N ?? 100), SECS = +(E.SECS ?? 15), SLOW = +(E.SLOW ?? 1), MAPID = E.MAPID ?? "", VIEW = E.VIEW ?? "feld", HP = +(E.HP ?? 5e7);
const { br, p } = await boot({ w: +(E.W ?? 1920), h: +(E.H ?? 1080), dpr: +(E.DPR ?? 1), free: true, map: MAPID, init: E.SOUND ? () => { localStorage.setItem("wf_mute", "0"); } : null });
for (let i = 0; i < 80 && (await p.evaluate(() => !!document.getElementById("spinload"))); i++) await p.waitForTimeout(250);
await p.waitForTimeout(3500);
const c = await p.context().newCDPSession(p);
const info = await p.evaluate(async ([N, VIEW, HP]) => {
  const { simUnit } = await import("/sim.js"), b = hexfront.session.b, cx = b.w / 2, cy = (b.ch ?? b.h) / 2, gap = 700;
  const set = [["sol", "ak"], ["sol", "uzi"], ["sol", "gl"], ["sol", "ak"], ["kol"], ["sol", "flame"], ["sol", "snp"], ["tec"], ["sol", "ak"], ["dro"], ["sol", "rkt"], ["zar"], ["sol", "mol"], ["sol", "ak"], ["mini"], ["sol", "jav"], ["bab"], ["sol", "uzi"], ["sol", "rpg"], ["btr"]];
  const rows = Math.max(8, Math.ceil(Math.sqrt(N) * 1.4));
  for (let i = 0; i < N; i++) for (const team of [0, 1]) { const [t, w] = set[i % set.length], col = Math.floor(i / rows), row = i % rows, u = simUnit(b, { id: b.nid++, team, x: cx + (team ? 1 : -1) * (gap + col * 90), y: cy + (row - (rows - 1) / 2) * 85, t, ...(w ? { w } : {}) }, 0); u.born = undefined; if (HP) u.hp = u.mh = HP; b.units.push(u); }
  b.oil = b.oil.map(() => 1e8); b.money = b.money.map(() => 5e8);
  if (VIEW === "nah") __hf3d.R.focus(cx, cy, 3); else __hf3d.R.focus(cx, cy, 0.8);
  return { w: b.w, h: b.ch ?? b.h, units: b.units.length, zoom: __hf3d.cam.zoom };
}, [N, VIEW, HP]);
await p.waitForTimeout(5000);
if (SLOW > 1) await c.send("Emulation.setCPUThrottlingRate", { rate: SLOW });
if (E.PROF) { await c.send("Profiler.enable"); await c.send("Profiler.setSamplingInterval", { interval: 250 }); await c.send("Profiler.start"); }
await p.evaluate(() => { const r = __hf3d.renderer; r.info.autoReset = false; r.info.reset(); const g = (window.__g = { gaps: [], calls: 0, tris: 0, t0: performance.now(), heap0: performance.memory?.usedJSHeapSize }); let last = performance.now(); const f = (now) => { g.gaps.push(now - last); last = now; if (!g.stop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
await p.waitForTimeout(SECS * 1000);
const res = await p.evaluate(() => { const g = window.__g; g.stop = 1; const r = __hf3d.renderer, a = g.gaps.slice(2).sort((x, y) => x - y), n = a.length, q = (f) => a[Math.min(n - 1, Math.floor(n * f))], b = hexfront.session.b; let objs = 0, vis = 0; __hf3d.scene.traverse((o) => { objs++; if (o.visible) vis++; });
  return { frames: n, fps: +(1000 * n / a.reduce((x, y) => x + y, 0)).toFixed(1), med: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), p99: +q(0.99).toFixed(2), max: +a[n - 1].toFixed(1), over33: a.filter((v) => v > 33.4).length, calls: Math.round(r.info.render.calls / n), trisMio: +(r.info.render.triangles / n / 1e6).toFixed(2), geos: r.info.memory.geometries, texs: r.info.memory.textures, progs: r.info.programs?.length, heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576), heapGrowMB: Math.round((performance.memory.usedJSHeapSize - g.heap0) / 1048576), dom: document.getElementsByTagName("*").length, sceneObjs: objs, alive: b.units.filter((u) => !u.dead).length, tick: b.tick }; });
console.log(`${E.LABEL ?? ""} Karte "${MAPID}" ${VIEW} N=${N}x2 Bremse ${SLOW}x  ` + JSON.stringify(res));
if (E.PROF) { const { profile } = await c.send("Profiler.stop"); const nodes = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const ch of n.children ?? []) parent.set(ch, n.id);
  const file = (n) => n.callFrame.url.split("/").slice(3).join("/").replace(/three@0.170.0\/build\//, "").replace(/\?.*/, "") || "(" + n.callFrame.functionName.replace(/[()]/g, "") + ")", nm = (n) => (n.callFrame.functionName || "(anon)") + " " + file(n) + ":" + (n.callFrame.lineNumber + 1);
  const self = new Map(), tot = new Map(), byFile = new Map(); let all = 0, t = 0;
  profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] / 1000, n = nodes.get(id); all += d; const k = nm(n); self.set(k, (self.get(k) ?? 0) + d); byFile.set(file(n), (byFile.get(file(n)) ?? 0) + d); const seen = new Set(); for (let q = id; q; q = parent.get(q)) { const kk = nm(nodes.get(q)); if (!seen.has(kk)) { seen.add(kk); tot.set(kk, (tot.get(kk) ?? 0) + d); } } });
  const pc = (v) => (100 * v / all).toFixed(1).padStart(5) + " %", top = (m, k, f = () => true) => [...m].filter(([q]) => f(q)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([q, v]) => pc(v) + "  " + q).join("\n");
  console.log("-- nach Datei (selbst)\n" + top(byFile, +(E.FILES ?? 22))); console.log("-- Funktionen (selbst)\n" + top(self, +(E.ROWS ?? 34))); console.log("-- Funktionen (gesamt)\n" + top(tot, +(E.TROWS ?? 45), (q) => !/^\(root\)|^\(program\)|^\(idle\)/.test(q))); }
await br.close();
