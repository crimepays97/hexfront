// camp-watch.mjs - watches what units do round a rally camp in a real match setup (town included): where they walk, whether they turn back,
// whether they stand still. node test/camp-watch.mjs [secs] [CAMPX]   prints one line per unit and a summary.
import { createRt, RT, rtAdvance, rtApply, fortZone } from "../public/rt.js";
const secs = Number(process.argv[2] ?? 60), CX = Number(process.argv[3] ?? 1500);
const b = createRt(11); const fortZoneOf = () => fortZone(b, 0); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
const q = (key, n) => { for (let i = 0; i < n; i++) rtApply(b, 0, { type: "queue", key, d: 1 }); };
q("uzi", 4); q("ak", 4); q("flame", 2); q("gl", 2); q("snp", 1); q("tec", 2); q("kol", 2); q("mini", 1); q("dro", 1); q("mas", 1);
rtAdvance(b, b.tick + 60 * 21); // first wave spawns
rtAdvance(b, b.tick + 60 * 12); // ... and walks on: the camp is built ahead of the next wave
console.log("units", b.units.filter((u) => u.team === 0 && !u.nest).length);
console.log("zone", fortZoneOf());
const e = rtApply(b, 0, { type: "fort", key: "camp", x: CX, y: RT.h / 2 }); console.log("camp placed:", e ?? "ok");
const camp = b.units.find((u) => u.t === "camp");
const log = new Map(); const mine = () => b.units.filter((u) => u.team === 0 && !u.dead && u.t !== "camp" && !u.nest && u.t !== "mgx");
const t0 = b.tick;
for (let s = 0; s < secs * 2; s++) {
  rtAdvance(b, b.tick + 30);
  if (b.over) { console.log("MATCH ENDED at", b.tick); break; }
  for (const u of b.units) if (u.team === 0 && !u.dead && u.cp === undefined && u.x > 3600 && u.t !== "mgx") u.dead = true; // what has passed the camp leaves: the match must not end on the way (a breakthrough stops the sim)
  for (const u of mine()) { const a = log.get(u.id) ?? { t: u.t + (u.w ? ":" + u.w : ""), p: [] }; a.p.push([u.x, u.y, u.cp, u.rtn, u.sx, u.sy]); log.set(u.id, a); }
}
const f = (v) => Math.round(v);
let idle = 0, back = 0, stalled = 0;
for (const [id, a] of log) {
  const p = a.p, last = p[p.length - 1];
  let rev = 0, prev = null, still = 0;
  for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0]; if (Math.abs(dx) > 6) { const sgn = Math.sign(dx); if (prev && sgn !== prev) rev++; prev = sgn; } if (Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) < 2) still++; }
  const tail = p.slice(-10), moveTail = Math.hypot(tail[9]?.[0] - tail[0][0], tail[9]?.[1] - tail[0][1]);
  const d = last[4] !== undefined ? Math.hypot(last[0] - last[4], last[1] - last[5]) : null;
  if (last[2] !== undefined && moveTail < 3) idle++;
  if (last[2] !== undefined && d !== null && d > 70 && moveTail < 3 && !last[3]) stalled++; // not on its place, and not moving if (rev > 2) back++;
  console.log(`${String(id).padStart(3)} ${a.t.padEnd(8)} cp=${last[2] ?? "-"} rtn=${last[3] ?? 0} x=${f(last[0])} y=${f(last[1])} slotDist=${d === null ? "-" : f(d)} xReversals=${rev} stillHalfSecs=${still}/${p.length - 1}`);
}
console.log("camp at", f(camp.x), f(camp.y), "hp", camp.hp, "| members idle at end:", idle, "| units with >2 direction reversals:", back, "| STALLED (not at place, not moving):", stalled);
