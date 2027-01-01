// @ts-ignore
import { statsFor } from "../public/sim.js";
// @ts-nocheck
// the special units of Krasny Vektor (recruit squad), Aegis (field ambulance) and AURORA (radar truck): docs/packages/spezialeinheiten-krasny-aegis-aurora.md
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, rtApply, fortZone, RT } from "../public/rt.js";
import { simUnit, UNITS, stepBattle } from "../public/sim.js";

const world = (facs = ["aegis", "krasny"]) => {
  const b = createRt(3, { factions: facs, houses: false }); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
  for (const t of [0, 1]) for (const k of Object.keys(b.queue[t])) b.queue[t][k] = 0;
  b.units = b.units.filter((u) => u.t !== "mgx");
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };
const run = (b, secs) => { for (let s = 0; s < secs * 60; s++) rtAdvance(b, b.tick + 1, []); };

describe("faction gate and prices", () => {
  it("only the own faction can order its special unit", () => {
    for (const [key, fac] of [["rek", "krasny"], ["med", "aegis"], ["rad", "aurora"]]) {
      for (const other of ["aegis", "cartel", "aurora", "krasny"]) {
        const b = world([other, "cartel"]);
        expect(rtApply(b, 0, { type: "queue", key, d: 1 })).toBe(other === fac ? null : "faction");
      }
    }
  });
  it("prices: 100.000, 280.000, 180.000, charged once", () => {
    for (const [key, fac, price] of [["rek", "krasny", 100_000], ["med", "aegis", 280_000], ["rad", "aurora", 180_000]]) {
      const b = world([fac, "cartel"]); const m0 = b.money[0];
      expect(rtApply(b, 0, { type: "queue", key, d: 1 })).toBeNull();
      expect(m0 - b.money[0]).toBe(price);
    }
  });
});

describe("recruit squad (Krasny Vektor)", () => {
  it("one card spawns two soldiers with the AK and 80 HP each, one place of the order", () => {
    const b = world(["krasny", "cartel"]);
    expect(rtApply(b, 0, { type: "queue", key: "rek", d: 1 })).toBeNull();
    run(b, 21);
    const men = b.units.filter((u) => u.team === 0 && u.card === "rek");
    expect(men.length).toBe(2);
    for (const u of men) { expect(u.t).toBe("sol"); expect(u.w).toBe("ak"); expect(u.mh).toBe(80); }
    expect(new Set(men.map((u) => u.id)).size).toBe(2);
    expect(b.units.filter((u) => u.team === 0 && u.card === "uzi").length).toBe(0);
  });
  it("the conscription decree (wehr) makes it three men per card", () => {
    const b = world(["krasny", "cartel"]);
    b.research[0].wehr = true;
    expect(rtApply(b, 0, { type: "queue", key: "rek", d: 1 })).toBeNull();
    run(b, 21);
    expect(b.units.filter((u) => u.team === 0 && u.card === "rek").length).toBe(3);
    expect(b.units.filter((u) => u.team === 0 && u.card === "uzi").length).toBe(0);
  });
  it("carries the AK with its own range, rate and HP", () => {
    const b = world(["krasny", "cartel"]);
    rtApply(b, 0, { type: "queue", key: "rek", d: 1 }); run(b, 21);
    const rek = b.units.find((u) => u.card === "rek");
    const hood = mk(b, { t: "sol", w: "ak", team: 0, x: 500, y: 500 });
    expect(rek.w).toBe(hood.w);
    expect(statsFor(b, rek)).toMatchObject({ d: 12, r: 700, cd: 0.7 });
    expect(rek.mh).toBe(80); // V568: 80 HP per recruit
  });
  it("Terra Magnum gives no health bonus any more: the own maximum stays", () => {
    const b = world(["aegis", "cartel"]);
    const u = simUnit(b, { id: 1, t: "sol", w: "uzi", hpMax: 40, team: 0, x: 0, y: 0 }, 0);
    expect(u.mh).toBe(40);
  });
});

describe("field ambulance (Aegis), older modes: everybody in range", () => {
  it("heals every own unit within 700, 20 HP per second: soldiers, vehicles and emplacements; not the enemy, not beyond", () => {
    const b = world(["aegis", "cartel"]);
    const med = mk(b, { t: "med", team: 0, x: 3000, y: 2500 });
    const sol = mk(b, { t: "sol", w: "ak", team: 0, x: 3100, y: 2500 });
    const tank = mk(b, { t: "kol", team: 0, x: 3000, y: 2800 });
    const nest = mk(b, { t: "mg", team: 0, x: 2800, y: 2500 });
    const far = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 3300 }); // 800 away
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 3050, y: 2500 });
    for (const u of b.units) u.cd = 1e9; // nobody fires in this test
    const all = [sol, tank, nest, far, foe];
    const h0 = all.map((u) => { u.hp = u.mh * 0.2; return u.hp; });
    const NOW = b.tick;
    for (let i = 0; i < 60; i++) stepBattle(b, []);
    // exactly one second: +20 for those in range
    expect(sol.hp - h0[0]).toBeCloseTo(20, 1);
    expect(tank.hp - h0[1]).toBeCloseTo(20, 1);
    expect(nest.hp - h0[2]).toBeCloseTo(20, 1);
    expect(far.hp).toBe(h0[3]);
    expect(foe.hp).toBe(h0[4]);
    expect(med.hp).toBe(med.mh);
    expect(NOW).toBeLessThan(b.tick);
  });
  it("never above the maximum, and two ambulances do not stack", () => {
    const b = world(["aegis", "cartel"]);
    mk(b, { t: "med", team: 0, x: 3000, y: 2500 }); mk(b, { t: "med", team: 0, x: 3050, y: 2500 });
    const sol = mk(b, { t: "sol", w: "ak", team: 0, x: 3020, y: 2500 });
    sol.hp = sol.mh - 15;
    for (let i = 0; i < 60; i++) stepBattle(b, []);
    expect(sol.hp).toBe(sol.mh);
    sol.hp = sol.mh * 0.1; const h = sol.hp;
    for (let i = 0; i < 60; i++) stepBattle(b, []);
    expect(sol.hp - h).toBeCloseTo(20, 1); // one second, once
  });
  it("the field hospital adds to the truck: 30 HP per second and 800 range, never less than without it", () => {
    for (const [res, at650, near] of [[{}, 0, 20], [{ lazarett: 1 }, 30, 30]] as const) {
      const b = world(["aegis", "cartel"]); b.research = [res, {}];
      const truck = mk(b, { t: "med", team: 0, x: 3000, y: 2500 });
      const [a, c] = [2700, 3250].map((y) => mk(b, { t: "kol", team: 0, x: 3000, y }));
      for (const u of b.units) u.cd = 1e9;
      a.hp = c.hp = 100;
      for (let i = 0; i < 60; i++) { stepBattle(b, []); truck.x = 3000; truck.y = 2500; } // the truck stays put: only its range is measured
      expect(a.hp - 100).toBeCloseTo(near, 1); expect(c.hp - 100).toBeCloseTo(at650, 1);
    }
  });
  it("does not heal the dead, what is being built or an empty vehicle; a dead ambulance heals nobody", () => {
    const b = world(["aegis", "cartel"]);
    const med = mk(b, { t: "med", team: 0, x: 3000, y: 2500 });
    const con = mk(b, { t: "mg", team: 0, x: 3000, y: 2600 }); con.cons = 5; con.hp = 10;
    const emp = mk(b, { t: "kol", team: 0, x: 3000, y: 2700, empty: true }); emp.hp = 10;
    for (let i = 0; i < 30; i++) stepBattle(b, []);
    expect(con.hp).toBe(10); expect(emp.hp).toBe(10);
    med.hp = 0; med.dead = true;
    const sol = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2500 }); sol.hp = 10;
    for (let i = 0; i < 30; i++) stepBattle(b, []);
    expect(sol.hp).toBe(10);
  });
  it("has no weapon, and stays behind the middle of the own army", () => {
    const b = world(["aegis", "cartel"]);
    expect(UNITS.med).toMatchObject({ d: 0, r: 700, s: 80, c: 280_000, heal: 20 });
    const med = mk(b, { t: "med", team: 0, x: 2700, y: 2500 });
    const men = [0, 1, 2, 3].map((i) => mk(b, { t: "sol", w: "ak", team: 0, x: 3200 + i * 20, y: 2300 + i * 120 }));
    run(b, 25);
    const cx = men.reduce((s, m) => s + m.x, 0) / 4;
    expect(med.x).toBeGreaterThan(3500); // it drove along with the army
    expect(Math.abs(med.x - (cx - 110))).toBeLessThan(650); // and keeps in its middle, a little behind (650 since V-lookahead: it takes sharp turns in the town slowly, was 500 with 488 measured)
  });
  it("is not a breakthrough threat (noEnd) and does not join a rally camp", () => {
    expect(UNITS.med.noEnd).toBe(1); expect(UNITS.rad.noEnd).toBe(1);
    const b = world(["aegis", "cartel"]);
    const med = mk(b, { t: "med", team: 0, x: 2900, y: 2500 });
    const camp = mk(b, { t: "camp", team: 0, x: 3000, y: 2500 });
    run(b, 5);
    expect(med.cp).toBeUndefined();
  });
});

describe("radar truck (AURORA)", () => {
  it("has the agreed numbers and no weapon", () => {
    expect(UNITS.rad).toMatchObject({ d: 0, r: 1400, s: 80, c: 180_000 });
    expect(UNITS.rad.look).toBeLessThan(1000); // it does not clear the fog by its range
  });
});

import { RADAR, beamAngle, radarScan } from "../public/radar.js";
describe("radar sweep (AURORA)", () => {
  const set = () => {
    const b = world(["aurora", "cartel"]);
    const r = mk(b, { t: "rad", team: 0, x: 3000, y: 2500 });
    const near = mk(b, { t: "sol", w: "ak", team: 1, x: 3900, y: 2500 }); // east, 900 away
    const west = mk(b, { t: "sol", w: "ak", team: 1, x: 2200, y: 2500 }); // west, 800
    const out = mk(b, { t: "sol", w: "ak", team: 1, x: 3000 + 1500, y: 2500 }); // 1500: out of range
    const own = mk(b, { t: "sol", w: "ak", team: 0, x: 3100, y: 2500 });
    return { b, r, near, west, out, own };
  };
  it("the beam turns once in 4 s", () => {
    const { r } = set();
    expect(RADAR.period).toBe(4);
    const a = (t: number) => beamAngle(r, t);
    expect(a(0)).not.toBeCloseTo(a(120), 3);
    expect(a(10)).toBeCloseTo(a(10 + 240), 6);
  });
  it("every enemy within range is pinged exactly once per turn, none beyond, none of the own", () => {
    const { b, near, west, out, own } = set();
    const ids: number[] = [];
    for (let t = 0; t < 240 * 3; t++) for (const p of radarScan(b, 0, t, t + 1)) ids.push(p.id);
    expect(ids.filter((i) => i === near.id).length).toBe(3);
    expect(ids.filter((i) => i === west.id).length).toBe(3);
    expect(ids.includes(out.id)).toBe(false);
    expect(ids.includes(own.id)).toBe(false);
  });
  it("in fog or not: the sim hides nobody from the radar; dead, home and the enemy's own radar are not pinged", () => {
    const { b, near, west } = set();
    near.hid = true; // hidden in the fog
    west.dead = true;
    const ids = new Set<number>();
    for (let t = 0; t < 240; t++) for (const p of radarScan(b, 0, t, t + 1)) ids.add(p.id);
    expect(ids.has(near.id)).toBe(true);
    expect(ids.has(west.id)).toBe(false);
    expect(radarScan(b, 1, 0, 240).length).toBe(0); // the other side has no truck
  });
  it("one call over many ticks gives the same pings as many small ones; a dead truck scans nothing", () => {
    const { b, r } = set();
    const small = []; for (let t = 100; t < 160; t++) small.push(...radarScan(b, 0, t, t + 1).map((p) => p.id));
    const big = radarScan(b, 0, 100, 160).map((p) => p.id);
    expect(big.sort()).toEqual(small.sort());
    r.hp = 0; r.dead = true;
    expect(radarScan(b, 0, 0, 240).length).toBe(0);
  });
});

import { skinOf, REK } from "../public/rt-cards.js";
describe("looks and squad shape", () => {
  it("recruits get one of four outfits by id, everything else keeps its weapon", () => {
    expect(skinOf({ card: "rek", id: 7, w: "uzi" })).toBe("rek3");
    expect(skinOf({ card: "rek", id: 8, w: "uzi" })).toBe("rek0");
    expect(skinOf({ card: "uzi", id: 8, w: "uzi" })).toBe("uzi");
    expect(skinOf({ id: 1, t: "kol" })).toBeUndefined();
  });
  it("the squad stands in a wedge behind its leader and inside the own end", () => {
    expect(REK.off.length).toBe(2);
    expect(REK.offWehr.length).toBe(3);
    for (const list of [REK.off, REK.offWehr]) {
      expect(new Set(list.map((o) => o.join(","))).size).toBe(list.length);
      for (const [ox, oy] of list) expect(Math.hypot(ox, oy)).toBeLessThan(100);
    }
  });
});

describe("recruits breaking through", () => {
  it("scores 3 points per man, not the 10 of Tier I", () => {
    const b = world(["krasny", "cartel"]);
    b.units = [];
    const before = b.town[0];
    for (let i = 0; i < 5; i++) mk(b, { t: "sol", w: "ak", team: 0, x: b.w - 50, y: 1000 + i * 200 }).card = "rek";
    run(b, 0.1);
    expect(b.town[0] - before).toBe(15);
  });
});

describe("research by faction", () => {
  it("the Hoodlum workshop is only for the cartel and Krasny Vektor; the rest stays open for everyone", async () => {
    // @ts-ignore
    const { researchOpen } = await import("../public/rt-cards.js");
    expect(researchOpen("diy", "cartel")).toBe(true);
    expect(researchOpen("diy", "krasny")).toBe(false);
    expect(researchOpen("diy", "aegis")).toBe(false);
    expect(researchOpen("diy", "freedom")).toBe(false);
    expect(researchOpen("diy", null)).toBe(true); // tutorial and tests: no faction
    expect(researchOpen("combat", "aegis")).toBe(true);
    for (const k of ["kevlar", "stim", "opec", "supply"]) expect(researchOpen(k, "aegis")).toBe(false); // no shared researches (Bene 19.12.2026)
  });
  it("the server side refuses a research of another faction", async () => {
    // @ts-ignore
    const { createRt, rtApply } = await import("../public/rt.js");
    const b: any = createRt(5, { factions: ["aegis", "cartel"] });
    b.money = [5e6, 5e6]; b.lab = [true, true];
    expect(rtApply(b, 0, { type: "research", key: "diy" })).toBe("faction");
    expect(rtApply(b, 1, { type: "research", key: "diy" })).toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "combat" })).toBeNull();
  });
});
