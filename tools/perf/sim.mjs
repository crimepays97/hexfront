// node tools/perf/sim.mjs <stand|echt> [classic|vostokgorod] [N] [ticks]  - cost of one tick of the rules and a digest of the whole match. The digest must stay the same after every speed-up of the rules.
// stand: N units a side in a standing fight that nobody dies in; echt: a wave of N a side every 5 s with real health. --root <checkout> loads the rules of another checkout (to compare); SLOW=1 lists the slowest ticks.
import { createHash } from "node:crypto"; import { pathToFileURL } from "node:url"; import path from "node:path";
const args = process.argv.slice(2), ri = args.indexOf("--root"), root = ri >= 0 ? args.splice(ri, 2)[1] : ".", imp = (f) => import(pathToFileURL(path.resolve(root, "public", f)).href);
const [mode = "stand", map = "classic", N = "100", T = "900"] = args;
const { createRt, rtApply, rtStep } = await imp("rt.js"), { simUnit } = await imp("sim.js"), { UNIT_CARDS } = await imp("rt-cards.js");
const MAP = map === "vostokgorod" ? (await imp("maps/vostokgorod.js")).MAP : null;
const fac = mode === "echt" ? ["aegis", "krasny"] : ["aegis", "krasny"], b = createRt(5, { probe: true, alt: true, factions: fac, ...(MAP ? { map: MAP } : {}) });
b.money = b.money.map(() => 9e9); b.chips = b.chips.map(() => 9e6); b.oil = b.oil.map(() => 1e9); if (b.scrap) b.scrap = b.scrap.map(() => 9e6);
if (mode === "stand") { const cx = b.w / 2, cy = (b.ch ?? b.h) / 2, gap = 700, n = +N, rows = Math.max(8, Math.ceil(Math.sqrt(n) * 1.4));
  const set = [["sol", "ak"], ["sol", "uzi"], ["sol", "gl"], ["sol", "ak"], ["kol"], ["sol", "flame"], ["sol", "snp"], ["tec"], ["sol", "ak"], ["dro"], ["sol", "rkt"], ["zar"], ["sol", "mol"], ["sol", "ak"], ["mini"], ["sol", "jav"], ["bab"], ["sol", "uzi"], ["sol", "rpg"], ["btr"]];
  for (let i = 0; i < n; i++) for (const team of [0, 1]) { const [t, w] = set[i % set.length], col = Math.floor(i / rows), row = i % rows, u = simUnit(b, { id: b.nid++, team, x: cx + (team ? 1 : -1) * (gap + col * 90), y: cy + (row - (rows - 1) / 2) * 85, t, ...(w ? { w } : {}) }, 0); u.born = undefined; if (process.env.HP !== "0") u.hp = u.mh = 5e7; b.units.push(u); }
}
// 'echt': a real match without the economy: every 5 s a wave of W units a side appears near its own end and marches, with real health
const WAVE = [['sol','ak'],['sol','uzi'],['sol','ak'],['sol','gl'],['kol'],['sol','flame'],['sol','snp'],['tec'],['sol','ak'],['dro'],['sol','rkt'],['zar'],['sol','mol'],['sol','ak'],['mini'],['sol','jav'],['bab'],['sol','rpg'],['btr'],['sol','eli']];
const wave = (w) => { for (let i = 0; i < w; i++) for (const team of [0, 1]) { const [t, wp] = WAVE[i % WAVE.length], y0 = b.spawnY ? b.spawnY[team] : (b.ch ?? b.h) / 2, u = simUnit(b, { id: b.nid++, team, x: team ? b.w - 700 - (i % 5) * 80 : 700 + (i % 5) * 80, y: y0 + (((i * 7) % w) - w / 2) * 60, t, ...(wp ? { w: wp } : {}) }, b.tick); b.units.push(u); } };
const h = createHash("sha1"), times = [], ev = []; let peak = 0;
for (let i = 0; i < +T && !b.over; i++) { ev.length = 0; const t = performance.now(); if (mode === "echt" && i % 600 === 0) wave(+N || 20); rtStep(b, ev); times.push(performance.now() - t); peak = Math.max(peak, b.units.length);
  if (i % 30 === 0) h.update(JSON.stringify(b.units.map((u) => [u.id, u.t, u.x, u.y, u.hp, u.a ?? 0, u.cd ?? 0, u.dead ? 1 : 0])) + "|" + JSON.stringify([b.money, b.town, b.hz?.own ?? "", b.rng.get(), ev.length, b.sh?.length ?? 0])); }
const s = [...times].sort((x, y) => x - y), av = times.reduce((x, y) => x + y, 0) / times.length;
console.log(`${mode} ${map} N=${N} Ticks ${times.length}  Mittel ${av.toFixed(3)} ms  95 % ${s[Math.floor(s.length * 0.95)].toFixed(2)}  max ${s.at(-1).toFixed(1)}  >16 ms: ${times.filter((v) => v > 16).length}  Einheiten max ${peak}, am Ende ${b.units.filter((u) => !u.dead).length}  Prüfsumme ${h.digest("hex").slice(0, 16)}`);
if (process.env.SLOW) console.log("langsamste Ticks: " + times.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([v, i]) => `Tick ${i}: ${v.toFixed(1)} ms`).join(", "));
