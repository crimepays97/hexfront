import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit, UNITS, NAR, NARK } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";
// @ts-ignore
import { cardStats } from "../public/card-tip.js";

describe("Narco-Pickup (Drug Cartel)", () => {
  it("is a Tier II cartel card: 250.000, 750 HP, speed 110, no chips, Hoodlum weapon, range 1870", () => {
    expect(UNITS.nar).toMatchObject({ s: 110, hp: 750, r: 1870, d: 3.25, cd: 0.065 });
    expect([TIER.nar, cardPrice("nar"), chipPrice("nar")]).toEqual([2, 300_000, 0]);
    expect(NAR).toMatchObject({ r: 1870, d: 3.25, cd: 0.065 });
    expect(unitOpen("nar", "cartel") && !unitOpen("nar", "aegis")).toBe(true);
    const b = createRt(1, { factions: ["cartel", "aegis"] });
    b.money = [1_000_000, 0];
    expect(rtApply(b, 0, { type: "queue", key: "nar", d: 1 })).toBeNull();
  });
  const run = (foe: { x: number; y: number }, ticks: number) => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 3000, y: 2500 }, 0);
    const f = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: foe.x, y: foe.y }, 0);
    f.hp = f.mh = 1e7; f.cd = 1e9; f.s = 0;
    b.units.push(nar, f);
    const x0 = nar.x;
    for (let i = 0; i < ticks; i++) rtStep(b);
    return { nar, f, b, x0 };
  };
  it("drives like the Technical and the passenger fires bullets at a target ahead", () => {
    const { nar, f, b } = run({ x: 3900, y: 2500 }, 240);
    expect(nar.dead).toBe(false);
    expect(f.hp).toBeLessThan(1e7 - 4 * 10);
    expect(b.bullets.some((p: any) => p.src === nar.id) || f.hp < 1e7).toBe(true);
  });
  it("research 'killer' (Auftragskillernetz): Sicarios in the pickup, 15 damage every 0.25 s, range 2210", () => {
    expect(NARK).toMatchObject({ d: 15, r: 2210, cd: 0.25 });
    const dmg = (killer: boolean) => {
      const b: any = createRt(3, { factions: ["cartel", "aegis"], houses: false, city: false });
      b.units = b.units.filter((u: any) => u.t !== "mgx");
      if (killer) b.research[0].killer = true;
      const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 3000, y: 2500 }, 0); nar.s = 0;
      const f = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: 3500, y: 2500 }, 0); f.hp = f.mh = 1e7; f.cd = 1e9; f.s = 0;
      b.units.push(nar, f);
      for (let i = 0; i < 240; i++) rtStep(b);
      return { lost: 1e7 - f.hp, sk: nar.sk };
    };
    const base = dmg(false), up = dmg(true);
    expect(up.sk).toBe(1);
    expect(base.sk ?? 0).toBe(0);
    expect(up.lost).toBeGreaterThan(base.lost * 1.05);
  });
  it("research 'kuh': +35 % health on the card and on the pickups in the field", () => {
    expect(cardStats("nar", { kuh: true }).hp).toBeCloseTo(750 * 1.35, 5);
    expect(cardStats("nar", {}).hp).toBe(750);
    const b: any = createRt(3, { factions: ["cartel", "aegis"], houses: false, city: false });
    const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 3000, y: 2500 }, 0); b.units.push(nar);
    b.research[0].kuh = true;
    rtStep(b);
    expect(nar.mh).toBeCloseTo(750 * 1.35, 5);
    expect(nar.rf).toBeCloseTo(1.35, 5); // the model shows the improvised armour from this
  });
  it("both bed gunners cover 360 degrees and pick their own targets", () => {
    const b: any = createRt(7, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 2500, y: 2500 }, 0);
    nar.hp = nar.mh = 1e7; nar.s = 0; b.units.push(nar);
    const mk = (x: number, y: number) => { const f = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x, y }, 0); f.hp = f.mh = 1e7; f.cd = 1e9; f.s = 0; b.units.push(f); return f; };
    const ahead = mk(2900, 2500), behind = mk(2100, 2500);
    const seen = [new Set(), new Set()];
    for (let i = 0; i < 180; i++) { rtStep(b); nar.nt?.forEach((t: any, k: number) => t !== undefined && seen[k].add(t)); }
    expect(ahead.hp).toBeLessThan(1e7);
    expect(behind.hp).toBeLessThan(1e7);
    expect(seen[0].size + seen[1].size).toBeGreaterThanOrEqual(2);
    expect([...seen[0]].some((t) => seen[1].has(t) === false) || [...seen[1]].some((t) => seen[0].has(t) === false)).toBe(true); // not both on the same one
  });
  it("makes attack runs: speeds up, never stops or drifts, loops round and comes again", () => {
    const b: any = createRt(7, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 2500, y: 2500 }, 0);
    nar.hp = nar.mh = 5000; b.units.push(nar);
    for (const [x, y] of [[4200, 2300], [4300, 2700], [4600, 2500]]) { const f = simUnit(b, { id: b.nid++, t: "sol", w: "uzi", team: 1, x, y }, 0); f.hp = f.mh = 3000; b.units.push(f); }
    let loops = 0, was = false, slow = 1e9, top = 0, drift = 0;
    for (let i = 0; i < 60 * 25; i++) {
      rtStep(b);
      const out = nar.nrn?.ph === "out"; if (out && !was) loops++; was = out;
      const sp = Math.hypot(nar.vx || 0, nar.vy || 0); top = Math.max(top, sp); if (i > 60) slow = Math.min(slow, sp); drift += Math.abs(nar.yaw || 0);
    }
    expect(top).toBeGreaterThan(UNITS.nar.s * 1.4); // faster than its normal speed
    expect(slow).toBeGreaterThan(50); // never comes to a halt
    expect(drift).toBe(0); // no drift
    expect(loops).toBeGreaterThanOrEqual(2); // a loop and a new run
  });
  it("takes a house like every ground unit", () => {
    const b: any = createRt(5, { factions: ["cartel", "aegis"] });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const nar = simUnit(b, { id: b.nid++, t: "nar", team: 0, x: 2200, y: 2500 }, 0);
    b.units.push(nar);
    let took = false;
    for (let i = 0; i < 60 * 40 && !took; i++) { rtStep(b); took = b.hz.own.some((o: number) => o === 0); }
    expect(took).toBe(true);
  });
  it("the bed gunners hit targets at the side and directly behind", () => {
    const side = run({ x: 3000, y: 2900 }, 70).f, behind = run({ x: 2600, y: 2500 }, 40).f;
    expect(1e7 - side.hp).toBeGreaterThan(4 * 5);
    expect(1e7 - behind.hp).toBeGreaterThan(4 * 3);
  });
});
