import { describe, it, expect, vi } from "vitest";

vi.setConfig({ testTimeout: 30_000 }); // the files run next to each other; whole matches need longer than the 5 s default
// @ts-ignore
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { simUnit, hbOf, UNITS } from "../public/sim.js";

// Vehicles look ahead for houses (houseAhead in sim.js) and turn sharply only slowly; the ambulance finds its way out of a pocket by a wall and does not wait for a far army
// (docs/packages/vehicle-lookahead.md). Measured with tools/vehicle-measure.mjs.
const world = (seed: number) => { const b = createRt(seed, { factions: ["aegis", "aegis"] }); b.units = []; b.oil = [1e9, 1e9]; return b; };
const add = (b: any, team: number, t: string, x: number, y: number) => { const u = simUnit(b, { team, t, x, y }, 0); u.id = b.nid++; b.units.push(u); return u; };
/** Does the body touch a house (gap to the wall <= its clearance + 1)? */
const touches = (b: any, u: any) => { const rad = (UNITS[u.t].wall ?? hbOf(u)) + 1; for (const c of b.city) { if (c.dead) continue; const nx = Math.max(-c.hw, Math.min(c.hw, u.x - c.x)), ny = Math.max(-c.hh, Math.min(c.hh, u.y - c.y)); if (Math.hypot(u.x - c.x - nx, u.y - c.y - ny) <= rad) return true; } return false; };

describe("vehicle look-ahead in the town", () => {
  it("a convoy of vehicles touches the houses far less than before (before: about 10000 contact ticks in 90 s)", { timeout: 60_000 }, () => {
    const b = world(21);
    const mix = ["kol", "zar", "btr", "apc", "tgr", "bab", "kol", "btr", "tec", "mas", "zar", "lob", "pkr", "shm", "plz"];
    const veh = mix.map((t, i) => add(b, 0, t, 3000 - (i % 5) * 140, 500 + Math.floor(i / 5) * 1400 + (i % 5) * 230));
    let contact = 0;
    for (let i = 0; i < 60 * 90; i++) { rtAdvance(b, b.tick + 1); for (const u of veh) if (!u.dead && touches(b, u)) contact++; }
    expect(contact).toBeLessThan(5500);
  });
  it("the ambulance never stands for long behind a wall or while the army is far away", () => {
    const b = world(21);
    for (const [i, t] of ["kol", "zar", "btr", "apc", "tgr", "bab", "kol", "btr", "tec", "mas"].entries()) add(b, 0, t, 3000 - (i % 5) * 140, 500 + Math.floor(i / 5) * 1400 + (i % 5) * 230);
    const meds = [0, 1, 2, 3].map((i) => add(b, 0, "med", 2500 - (i % 2) * 120, 900 + i * 1100));
    const st = meds.map((u) => ({ u, w: { x: u.x, y: u.y }, run: 0, max: 0 }));
    for (let i = 1; i <= 60 * 90; i++) {
      rtAdvance(b, b.tick + 1);
      if (i % 60) continue;
      for (const s of st) { if (Math.hypot(s.u.x - s.w.x, s.u.y - s.w.y) < 10 && !s.u.park) { s.run++; s.max = Math.max(s.max, s.run); } else s.run = 0; s.w = { x: s.u.x, y: s.u.y }; }
    }
    for (const s of st) expect(s.max).toBeLessThanOrEqual(3);
  });
  it("is deterministic: two runs give the same positions", () => {
    const run = () => { const b = world(5); const us = ["kol", "btr", "med"].map((t, i) => add(b, 0, t, 3200, 900 + i * 900)); rtAdvance(b, 60 * 40); return us.map((u: any) => [u.x, u.y]); };
    expect(run()).toEqual(run());
  });
});
