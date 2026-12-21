// Panzerung (Ben 21.12.2026): every hit loses `pz` points of damage, at least 1. Tier II = 5, III = 10, IV = 20; everything else 0.
import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, splash, UNITS, PANZERUNG, armorOf, penOf, DURCHSCHLAG, FALLOUT, TANK_SPLASH } from "../public/sim.js";
// @ts-ignore
import { TIER } from "../public/rt-cards.js";

const world = () => { const b: any = createRt(1, { factions: ["krasny", "aegis"], houses: false, city: false }); b.units = []; return b; };
const put = (b: any, t: string, team: number, x: number, y: number, w?: string) => { const u: any = simUnit(b, { id: b.nid++, t, w: w ?? (t === "sol" ? "ak" : undefined), team, x, y }, 0); u.hp = u.mh = 1e6; b.units.push(u); return u; };
const run = (b: any, ticks: number, stop?: () => boolean) => { const ev: any[] = []; for (let i = 0; i < ticks && !(stop && stop()); i++) stepBattle(b, ev); };
/** Damage of the first hit a nest of the given gun does on the unit `t`. */
const firstHit = (t: string) => {
  const b = world(); const nest = put(b, "mg", 0, 2000, 2500); const v = put(b, t, 1, 2400, 2500); v.ret = 0; nest.hp = nest.mh = 1e6;
  run(b, 600, () => v.hp < v.mh);
  return v.mh - v.hp;
};

describe("Panzerung", () => {
  it("is 5 / 10 / 20 for vehicles of Tier II / III / IV and 0 for everything else", () => {
    const by: Record<number, number> = { 2: 5, 3: 10, 4: 20 };
    for (const k of Object.keys(UNITS)) {
      const veh = !!UNITS[k].armor || !!UNITS[k].air;
      const soldierOrBuilding = k === "sol" || UNITS[k].bld || UNITS[k].immobile || k === "bun";
      const want = veh && !soldierOrBuilding && by[TIER[k] ?? 0] ? by[TIER[k]] : k === "bsv" ? 5 : 0;
      expect([k, armorOf(k)]).toEqual([k, want]);
    }
    expect(Object.keys(PANZERUNG).length).toBeGreaterThan(20);
    for (const k of ["sol", "mg", "mgx", "pak", "mor", "bun", "bik", "rad"]) expect(armorOf(k)).toBe(0);
    expect(armorOf("sic")).toBe(1); // Bene 23.12.2026: the Sicario (a soldier with the weapon sic) has 1 armour
    expect([armorOf("tec"), armorOf("kol"), armorOf("mas"), armorOf("dro"), armorOf("bmb")]).toEqual([5, 10, 20, 10, 20]);
  });
  it("takes pz off every hit (13 damage: soldier 13, Technical 8, tank 3)", () => {
    expect(UNITS.mg.d).toBe(13);
    expect(firstHit("sol")).toBe(13);
    expect(firstHit("tec")).toBe(8);
    expect(firstHit("kol")).toBe(3);
  });
  it("leaves at least 1 damage (13 against Panzerung 20 is 1)", () => {
    expect(firstHit("mas")).toBe(1);
  });
  it("applies to the splash of a tank shell on every vehicle it reaches (16 splash: Technical 11, Mastodon 1, soldier 16)", () => {
    const b = world();
    const c = put(b, "tec", 1, 2540, 2500), m = put(b, "mas", 1, 2500, 2540), x = put(b, "sol", 1, 2500, 2460);
    splash(b, { dm: UNITS.kol.d, team: 0, src: -1 }, 2500, 2500, null, null);
    expect(UNITS.kol.d * TANK_SPLASH.share).toBeCloseTo(16);
    expect(c.mh - c.hp).toBeCloseTo(11, 5);
    expect(m.mh - m.hp).toBe(1);
    expect(x.mh - x.hp).toBeCloseTo(16, 5);
  });
  it("is cancelled by the Durchschlag of a tank (400 on Panzerung 5 stays 400)", () => {
    const b = world(); const tank = put(b, "kol", 0, 2000, 2500); tank.ret = 0;
    const a = put(b, "tec", 1, 2570, 2500); a.cons = 1e9;
    run(b, 900, () => a.hp < a.mh);
    expect(a.mh - a.hp).toBe(400); // since the Durchschlag: a tank (Tier III, 10) cancels the Technical's 5
  });
  it("does not touch the contaminated ground (a share of the max HP, whatever the Panzerung)", () => {
    const b = world(); const v = put(b, "mas", 1, 2500, 2500); v.ret = 0; v.cd = 999; const w = put(b, "sol", 1, 2500, 2540); w.cd = 999; w.ret = 0;
    b.fallout.push({ x: 2500, y: 2500, r: 300, tick: b.tick, team: 0 });
    run(b, 60);
    const share = FALLOUT.hurt * 1; // one second: 7 % of the max HP
    expect((v.mh - v.hp) / v.mh).toBeCloseTo(share, 1);
    expect((v.mh - v.hp) / v.mh).toBeCloseTo((w.mh - w.hp) / w.mh, 2);
  });
});

describe("Durchschlag (Bene 23.12.2026)", () => {
  it("is 0 for Tier I and II, 10 for Tier III and 20 for Tier IV, and every unit has a value", () => {
    const by: Record<number, number> = { 3: 10, 4: 20 };
    for (const k of Object.keys(UNITS)) {
      const veh = !!UNITS[k].armor || !!UNITS[k].air;
      const soldierOrBuilding = k === "sol" || UNITS[k].bld || UNITS[k].immobile || k === "bun";
      const want = veh && !soldierOrBuilding && by[TIER[k] ?? 0] ? by[TIER[k]] : 0;
      expect(typeof UNITS[k].pen).toBe("number");
      expect([k, penOf(k)]).toEqual([k, want]);
    }
    expect(Object.keys(DURCHSCHLAG).length).toBeGreaterThan(15);
    expect([penOf("tec"), penOf("sol"), penOf("kol"), penOf("dro"), penOf("mas"), penOf("bmb")]).toEqual([0, 0, 10, 10, 20, 20]);
  });
  const withPen = (gun: string, pen: number, fn: () => void) => { const old = UNITS[gun].pen; UNITS[gun].pen = pen; try { fn(); } finally { UNITS[gun].pen = old; } };
  it("cancels Panzerung of the target: 13 damage, 5 pen vs 5 armour = 13 (Bene's example)", () => {
    withPen("mg", 5, () => expect(firstHit("tec")).toBe(13));
  });
  it("only cancels as much as it has: 13 damage, 10 pen vs 20 armour = 3; more pen than armour gives no bonus", () => {
    withPen("mg", 10, () => { expect(firstHit("mas")).toBe(3); expect(firstHit("kol")).toBe(13); expect(firstHit("sol")).toBe(13); });
  });
});
