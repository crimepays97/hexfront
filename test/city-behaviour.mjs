// Behaviour of the units in the town, measured over whole bot matches: node test/city-behaviour.mjs [matches] [minutes]
// Reports per match: units inside a standing house, units that stood still without a reason, time soldiers need through the town,
// houses fallen, kills in the town, who won. Exit code 1 when a unit is ever inside a house or stuck.
import { createRt, rtAdvance, rtApply, standing } from "../public/rt.js";
import { mulberry32, UNITS } from "../public/sim.js";
import { cityBox } from "../public/city.js";
import * as bot from "../public/rt-bot.js";

const games = +process.argv[2] || 3, minutes = +process.argv[3] || 6;
let bad = 0;
for (let g = 0; g < games; g++) {
  const seed = 100 + g, level = ["easy", "medium", "hard"][g % 3];
  const b = createRt(seed), box = cityBox(b.city), rnd = [mulberry32(seed * 7 + 1), mulberry32(seed * 7 + 2)], memo = [{}, {}], last = [-1, -1];
  const track = new Map(), shot = new Map(); // id -> { x, y, t } position at the last check; id -> last tick it had a target in range
  let inside = 0, stuck = 0, stuckLog = [], crossings = [], enter = new Map(), inTown = 0, killsIn = 0, deadSeen = new Set();
  while (!b.over && b.tick < minutes * 3600) {
    for (const t of [0, 1]) {
      if (bot.botDue(b) && bot.botPeriod(b) !== last[t]) { last[t] = bot.botPeriod(b); for (const a of bot.botPlan(b, t, rnd[t], level, memo[t])) rtApply(b, t, a); }
      if (b.tick % 120 === 60 + t * 7) for (const a of bot.botReact(b, t, rnd[t], level, memo[t])) rtApply(b, t, a);
    }
    rtAdvance(b, b.tick + 1);
    for (const u of b.units) {
      if (u.dead || u.home || u.hp <= 0) { if (u.dead && !deadSeen.has(u.id) && u.x > box.x0 && u.x < box.x1) { killsIn++; } if (u.dead) deadSeen.add(u.id); continue; }
      const U = UNITS[u.t];
      if (U.air || U.immobile || U.bld) continue;
      if (b.city.some((c) => !c.dead && Math.abs(u.x - c.x) < c.hw - 3 && Math.abs(u.y - c.y) < c.hh - 3)) inside++; // tanks too: houses are solid for them
      const inbox = u.x > box.x0 - 60 && u.x < box.x1 + 60;
      if (u.t === "sol" && !enter.has(u.id) && inbox) enter.set(u.id, b.tick);
      if (u.t === "sol" && enter.has(u.id) && !inbox && enter.get(u.id) >= 0 && ((u.team === 0 && u.x > box.x1) || (u.team === 1 && u.x < box.x0))) { crossings.push((b.tick - enter.get(u.id)) / 60); enter.set(u.id, -1); }
      if (u.tg) shot.set(u.id, b.tick);
      if (b.tick % 60 === 0) { // once a second: stood still for 20 s without a target (a few seconds of queueing at a corner are normal), outside any fight?
        const p = track.get(u.id);
        if (!p || Math.hypot(u.x - p.x, u.y - p.y) > 25) track.set(u.id, { x: u.x, y: u.y, t: b.tick });
        else if (b.tick - p.t >= 20 * 60 && b.tick - (shot.get(u.id) ?? -1e9) >= 20 * 60 && !u.cons && !u.empty && !u.flee && !(U.fuel && b.dry?.[u.team])) { stuck++; stuckLog.push(`${u.t}#${u.id} team${u.team} at ${Math.round(u.x)},${Math.round(u.y)} t=${Math.round(b.tick / 60)}s`); track.set(u.id, { x: u.x, y: u.y, t: b.tick }); }
      }
    }
  }
  const fallen = b.city.filter((c) => c.dead).length, { on } = standing(b);
  const avg = crossings.length ? Math.round(crossings.reduce((s, v) => s + v, 0) / crossings.length) : null;
  console.log(`match ${g + 1} (${level}, seed ${seed}): ${Math.round(b.tick / 60)} s, winner ${b.over ? b.winner : "none yet"}, houses fallen ${fallen}/${b.city.length}, deaths in town ${killsIn}, soldiers through the town ${crossings.length} (avg ${avg} s), unit-seconds inside a house ${inside / 60 | 0}, stuck (>20 s) ${stuck}`);
  for (const l of stuckLog.slice(0, 8)) console.log("   stuck: " + l);
  bad += inside + stuck;
}
// vehicles only: four battle tanks and two MiG tanks march alone through the town; none may end up inside a house or stand still for ever
{
  const b = createRt(300), box = cityBox(b.city);
  b.money = [1e9, 1e9]; b.oil = [1e6, 1e6];
  for (const k of ["kol", "mini"]) rtApply(b, 0, { type: "queue", key: k, d: 1, n: k === "kol" ? 4 : 2 });
  const seen = new Map(); let inside = 0;
  while (!b.over && b.tick < 3 * 3600) { // a mini tank that reaches the far end strip wins at once, then the clock stops
    rtAdvance(b, b.tick + 1);
    for (const u of b.units) {
      if (u.team !== 0 || u.dead || u.home || !UNITS[u.t].armor || UNITS[u.t].bld) continue;
      if (b.city.some((c) => !c.dead && Math.abs(u.x - c.x) < c.hw - 3 && Math.abs(u.y - c.y) < c.hh - 3)) inside++;
      if (u.x > box.x0 - 60 && !seen.has(u.id)) seen.set(u.id, { t: b.tick, done: -1 });
      const e = seen.get(u.id); if (e && e.done < 0 && u.x > box.x1 + 60) e.done = b.tick;
    }
  }
  const tanks = b.units.filter((u) => u.team === 0 && UNITS[u.t].armor && !UNITS[u.t].bld);
  const times = [...seen.values()].filter((e) => e.done >= 0).map((e) => Math.round((e.done - e.t) / 60));
  console.log(`vehicles: ${seen.size} entered the town, ${times.length} crossed it (seconds: ${times.join(", ") || "-"}), ${tanks.length} still alive, houses fallen ${b.city.filter((c) => c.dead).length}, unit-ticks inside a house ${inside}`);
  bad += inside;
}
process.exit(bad ? 1 : 0);
