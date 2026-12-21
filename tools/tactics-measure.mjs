// Measurement of the tactic modes (docs/packages/taktik-modi.md, package A). Headless, bot-free scripted matches: both sides queue the same armies, one side gets a mode.
//   node tools/tactics-measure.mjs hash    [--root <repo>]   hash of three mode-free matches (must be identical to the base branch orch/tactics-p0)
//   node tools/tactics-measure.mjs defend  [--seeds 3]       (a) share of the time the defenders stand within +-150 of the line, tanks in front, stuck units
//   node tools/tactics-measure.mjs attack  [--seeds 3]       (b) breakthroughs and time to the line, attack vs standard
//   node tools/tactics-measure.mjs area    [--seeds 3]       (c) defence AREA (22.12.2026): spread, share in the area, share with a view on the field, gaps, tanks in front, time in cover vs out, damage of an air strike on the middle
//   node tools/tactics-measure.mjs all
// `--root` loads the simulation of another checkout (e.g. a worktree of orch/tactics-p0) to compare hashes. `--ticks n` match length (default 14400 = 4 min).
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const root = path.resolve(opt("root", path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..")));
const load = (f) => import(pathToFileURL(path.join(root, "public", f)).href);
const { createRt, RT, rtApply, rtStep } = await load("rt.js");
const { UNITS, WEAPONS } = await load("sim.js");
let TAC = null, defenseLine = null, tacOf = (u) => u.tac | 0, tacOk = () => true;
try { ({ TAC, defenseLine, tacOf, tacOk } = await load("tactics.js")); } catch { /* base without tactics.js */ }
const SEEDS = +opt("seeds", 3), TICKS = +opt("ticks", 14400);

const ARMY = {
  plain: [["ak", 12], ["uzi", 8], ["gl", 4], ["jav", 3], ["flame", 4], ["snp", 3], ["kol", 3], ["dro", 3], ["mini", 2]],
  cartel: [["uzi", 10], ["bik", 3], ["nar", 2], ["apc", 2], ["shm", 2], ["hal", 2], ["flame", 0]],
  krasny: [["flame", 8], ["rek", 3], ["tgr", 3], ["bab", 2], ["vol", 1], ["vos", 2], ["zar", 2], ["btr", 2], ["eli", 4], ["rpg", 3]],
};
function setup(seed, { factions = null, armies = [ARMY.plain, ARMY.plain] } = {}) {
  const b = createRt(seed, factions ? { factions } : {});
  b.money = [90_000_000, 90_000_000];
  b.chips = [9000, 9000]; b.oil = [1e7, 1e7]; b.scrap = [90000, 90000];
  for (const team of [0, 1]) {
    rtApply(b, team, { type: "build", key: "oil" });
    for (const [key, n] of armies[team]) for (let i = 0; i < n; i++) rtApply(b, team, { type: "queue", key, d: 1 });
  }
  return b;
}
const run = (b, ticks, every, fn) => { for (let i = 0; i < ticks; i++) { rtStep(b, []); if (fn && i % every === 0) fn(b, i); if (b.over) break; } };
const sha = (x) => createHash("sha1").update(x).digest("hex").slice(0, 16);

// ---- hash: three matches without any mode (and one with a mode set to 0 explicitly when the base has actions) ----
function doHash() {
  const out = [];
  for (const [name, seed, factions, armies] of [["plain-city", 3, null, undefined], ["cartel-krasny", 5, ["cartel", "krasny"], [ARMY.cartel, ARMY.krasny]], ["plain-city-b", 11, null, undefined]]) {
    const b = setup(seed, { factions, armies });
    const h = createHash("sha1");
    run(b, 7200, 300, (bb) => h.update(JSON.stringify(bb.units.map((u) => [u.id, u.t, Math.round(u.x * 1000), Math.round(u.y * 1000), Math.round(u.hp * 10), u.dead ? 1 : 0, u.home ? 1 : 0])) + "|" + JSON.stringify(bb.town) + "|" + JSON.stringify(bb.hz?.own ?? "")));
    out.push(`${name}: ${h.digest("hex").slice(0, 16)} units=${b.units.length} town=${b.town.map((x) => Math.round(x))}`);
  }
  console.log(out.join("\n"));
  return out;
}

const ground = (u) => !u.dead && !u.home && u.hp > 0 && !UNITS[u.t].air && !UNITS[u.t].bld && !UNITS[u.t].immobile && tacOk(u);

// ---- (a) defence: team 1 holds the town alone first (the enemy is bought only at 100 s), then team 0 attacks as standard ----
const MIX = [["ak", 8], ["uzi", 4], ["gl", 2], ["kol", 2], ["mini", 1]]; // 29 of the 30 places: tanks are in it
const TANKS = ["kol", "zar", "shm", "plz", "lob", "btr", "pkr", "apc", "mini"];
function doDefend() {
  const rows = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (const mode of [0, TAC?.DEF ?? 1]) {
      const b = setup(seed, { armies: [[], MIX] });
      if (mode) rtApply(b, 1, { type: "tacnext", mode });
      let bought = false;
      const line = defenseLine ? defenseLine(b, 1) : 4260, seen = new Map(), last = new Map(), stuck = new Set();
      const win = { calm: { n: 0, inb: 0, tkN: 0, tkFront: 0, tkAhead: 0 }, fight: { n: 0, inb: 0, tkN: 0, tkFront: 0, tkAhead: 0 } };
      run(b, TICKS, 30, (bb) => {
        if (!bought && bb.tick >= 6000) { bought = true; for (const [key, n] of MIX) for (let i = 0; i < n; i++) rtApply(bb, 0, { type: "queue", key, d: 1 }); } // the enemy comes: its first wave appears at tick 7200
        const w = bb.tick >= 4800 && bb.tick <= 7000 ? win.calm : bb.tick >= 9000 ? win.fight : null;
        for (const u of bb.units) {
          if (u.team !== 1 || !ground(u)) continue;
          if (!seen.has(u.id)) seen.set(u.id, bb.tick);
          const age = bb.tick - seen.get(u.id), front = line - u.x; // team 1 looks to lower x: in front of the line = x < line
          if (w && age >= 4200) { // only units that had 70 s to get there (a tank needs about 60 s from the spawn to the town edge)
            if (u.t === "sol") { w.n++; if (Math.abs(u.x - line) <= 150) w.inb++; }
            else if (TANKS.includes(u.t)) { w.tkN++; w.tkFront += front; if (front > 0) w.tkAhead++; }
          }
          const lp = last.get(u.id);
          if (!lp) last.set(u.id, { x: u.x, y: u.y, t: bb.tick });
          else if (Math.hypot(u.x - lp.x, u.y - lp.y) > 5) { lp.x = u.x; lp.y = u.y; lp.t = bb.tick; }
          else if (bb.tick - lp.t > 600 && (u.tp ? Math.hypot(u.x - u.tp.x, u.y - u.tp.y) : Math.abs(u.x - line)) > 250 && !bb.units.some((e) => e.team === 0 && !e.dead && Math.hypot(e.x - u.x, e.y - u.y) < 1500)) stuck.add(u.id);
        }
      });
      const pc = (a, c) => (c ? +(100 * a / c).toFixed(0) : null);
      rows.push({ seed, mode: mode ? "DEF" : "STD", calmInfInBand: pc(win.calm.inb, win.calm.n), calmTankFront: win.calm.tkN ? Math.round(win.calm.tkFront / win.calm.tkN) : null, calmTankAhead: pc(win.calm.tkAhead, win.calm.tkN), fightInfInBand: pc(win.fight.inb, win.fight.n), fightTankFront: win.fight.tkN ? Math.round(win.fight.tkFront / win.fight.tkN) : null, stuck: stuck.size, dead1: b.units.filter((u) => u.team === 1 && u.dead).length, dead0: b.units.filter((u) => u.team === 0 && u.dead).length, pts0: Math.round(b.town[0]), pts1: Math.round(b.town[1]) });
    }
  }
  console.log("(a) defence, team 1 (line = town edge): calm = tick 4800-7000 before the enemy comes, fight = from tick 9000; share of the infantry (alive 70 s+) within +-150 of the line, tanks' mean distance in front of the line (+ = in front), stuck = standing 10 s far from the place with no enemy near");
  console.table(rows);
  return rows;
}

// ---- (b) attack: team 0 attacks (every wave), team 1 standard; compared with both standard. Equal armies and a 3:1 superiority ----
function doAttack() {
  const rows = [];
  for (const [name, foe] of [["equal", MIX], ["3:1", [["ak", 5], ["uzi", 2]]]]) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const mode of [0, TAC?.ATT ?? 2]) {
        const b = setup(seed, { armies: [MIX, foe] });
        if (mode) rtApply(b, 0, { type: "tacnext", mode });
        let first = null, taken = 0;
        const thr = new Set(); // (units that went through are taken out of the list later: count them as they happen)
        const adv = {};
        run(b, TICKS, 30, (bb) => {
          for (const u of bb.units) if (u.team === 0 && u.through) thr.add(u.id);
          if (first === null && thr.size) first = bb.tick;
          taken = bb.hz?.own ? bb.hz.own.filter((o) => o === 0).length : 0;
          if (bb.tick === 3601 || bb.tick === 7201) { const xs = bb.units.filter((u) => u.team === 0 && ground(u)).map((u) => u.x).sort((a, c) => a - c); adv[bb.tick - 1] = xs.length ? Math.round(xs[xs.length >> 1]) : null; }
        });
        rows.push({ foe: name, seed, mode: mode ? "ATT" : "STD", through0: thr.size, firstThroughS: first === null ? null : Math.round(first / 60), medianX60s: adv[3600], medianX120s: adv[7200], houses0: taken, dead0: b.units.filter((u) => u.team === 0 && u.dead).length, dead1: b.units.filter((u) => u.team === 1 && u.dead).length, pts0: Math.round(b.town[0]) });
      }
    }
  }
  console.log("(b) attack, team 0 (mode) vs team 1 standard: units through the line (11400-zone), seconds to the first one, median x of the living ground units after 60 s / 120 s, houses held at the end");
  console.table(rows);
  return rows;
}


// ---- (c) defence area: 24 infantry, 5 tanks, 2 rocket launchers walk to their places in a town (no enemy); then an enemy air strike falls on the middle of the infantry area ----
// Works on any checkout with --root (compare the line of orch/staging before 22.12.2026 with the area): the measures only use city.js, not the new helpers.
async function doArea() {
  const { simUnit } = await load("sim.js");
  const { cityBlocked, cityBox } = await load("city.js");
  const rows = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (const strike of [false, true]) {
      const b = createRt(seed);
      b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
      b.oil = [1e7, 1e7]; b.money = [9e9, 9e9];
      const box = cityBox(b.city), edge = box.x1; // team 0 defends the east edge of the town
      const mk = (o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); u.tac = 1; return u; };
      const inf = [], tank = [], rkt = [];
      for (let i = 0; i < 24; i++) inf.push(mk({ t: "sol", w: "ak", team: 0, x: 3000, y: 2100 + i * 28 + seed * 23 })); // a wave as it comes out of the base: bunched
      for (let i = 0; i < 5; i++) tank.push(mk({ t: "kol", team: 0, x: 3000, y: 2000 + i * 120 }));
      for (let i = 0; i < 2; i++) rkt.push(mk({ t: "bab", team: 0, x: 3000, y: 2300 + i * 150 }));
      const all = [...inf, ...tank, ...rkt];
      const sight = (u) => { const px = u.tp?.x ?? u.x, py = u.tp?.y ?? u.y; let n = 0; for (const off of [-500, -250, 0, 250, 500]) if (!cityBlocked(b.city, px, py, edge + 700, Math.max(0, Math.min(b.ch, py + off)), 8)) n++; return n; }; // at its PLACE (the look-out place; the cover place has no view on purpose)
      let cover = 0, out = 0;
      run(b, 10800, 1000, null);
      for (let i = 0; i < 3600; i++) { rtStep(b, []); if (i % 30 === 0) for (const u of inf) if (u.ph === undefined) cover += 0; else if (u.ph === 1) out++; else cover++; }
      const xs = inf.map((u) => u.x), ys = inf.map((u) => u.y);
      const nn = inf.map((u) => Math.min(...inf.filter((o) => o !== u).map((o) => Math.hypot(o.x - u.x, o.y - u.y))));
      const sorted = [...xs].sort((a, c) => a - c);
      const row = { seed, strike: strike ? "yes" : "no", infDepthRange: Math.round(sorted[sorted.length - 1] - sorted[0]), infInArea230_430: Math.round(100 * inf.filter((u) => edge - u.x >= 200 && edge - u.x <= 460).length / inf.length), infInBand150ofLine: Math.round(100 * inf.filter((u) => Math.abs(u.x - (edge - 60)) <= 150).length / inf.length), infWithView3of5: Math.round(100 * inf.filter((u) => sight(u) >= 3).length / inf.length), meanNearest: Math.round(nn.reduce((a, c) => a + c, 0) / nn.length), minNearest: Math.round(Math.min(...nn)), tankFrontOfInf: Math.round(tank.reduce((a, u) => a + u.x, 0) / tank.length - xs.reduce((a, c) => a + c, 0) / xs.length), rocketBehindInf: Math.round(xs.reduce((a, c) => a + c, 0) / xs.length - rkt.reduce((a, u) => a + u.x, 0) / rkt.length), inCoverPct: cover + out ? Math.round(100 * cover / (cover + out)) : null, outPct: cover + out ? Math.round(100 * out / (cover + out)) : null, stuck: all.filter((u) => Math.hypot(u.x - (u.tp?.x ?? u.x), u.y - (u.tp?.y ?? u.y)) > 160 && !(u.tc && Math.hypot(u.x - u.tc.x, u.y - u.tc.y) <= 160)).length };
      if (strike) {
        const cx = xs.reduce((a, c) => a + c, 0) / xs.length, cy = ys.reduce((a, c) => a + c, 0) / ys.length; // the middle of the infantry (centroid)
        for (const u of all) u.hp = u.mh = UNITS[u.t].hp;
        b.units.push(...[]); // (attackers: team 1 has no units; its air strike is a plain action)
        const err = rtApply(b, 1, { type: "strike", x: Math.round(cx), y: Math.round(cy) }); if (err) console.log("strike refused:", err, "over", b.over);
        run(b, 1500, 1000, null);
        row.hitInf = inf.filter((u) => u.dead || u.hp < u.mh).length; row.deadInf = inf.filter((u) => u.dead).length; row.hitAll = all.filter((u) => u.dead || u.hp < u.mh).length; row.hpLostInfPct = Math.round(100 * inf.reduce((a, u) => a + (u.mh - Math.max(0, u.hp)), 0) / inf.reduce((a, u) => a + u.mh, 0));
      }
      if (!strike) for (const u of all) if (Math.hypot(u.x - (u.tp?.x ?? u.x), u.y - (u.tp?.y ?? u.y)) > 160 && !(u.tc && Math.hypot(u.x - u.tc.x, u.y - u.tc.y) <= 160)) console.log("stuck unit", seed, u.t, Math.round(u.x), Math.round(u.y), "tp", u.tp && [Math.round(u.tp.x), Math.round(u.tp.y)], "ph", u.ph);
      rows.push(row);
    }
  }
  console.log("(c) defence area, 24 infantry + 5 tanks + 2 rocket launchers of team 0, east edge of the town; at 180-240 s: spread of the infantry depth (x range), share in the area 200..460 behind the edge, share within +-150 of the old line, share of the PLACES with a free view on the field (3 of 5 lines), nearest-neighbour distance, tanks in front of the infantry (+ = in front), rockets behind, share of the time in cover / out (infantry with a cover place), stuck = further than 160 from the place; strike rows: an enemy air strike on the middle of the infantry area, units hit / dead / hp lost");
  console.table(rows);
  return rows;
}

const cmd = args[0] ?? "all";
const t0 = Date.now();
if (cmd === "hash" || cmd === "all") doHash();
if (cmd === "defend" || cmd === "all") doDefend();
if (cmd === "attack" || cmd === "all") doAttack();
if (cmd === "area" || cmd === "all") await doArea();
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
