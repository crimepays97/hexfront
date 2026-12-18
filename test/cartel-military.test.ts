import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, UNITS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

describe("Cartel Tier III: bribed military", () => {
  it("has the agreed values and prices", () => {
    expect(UNITS.apc).toMatchObject({ hp: 1000, s: 80, r: 800, cd: 0.2, d: 15, fuel: 1.2 });
    expect(UNITS.apc.noAir).toBeUndefined();
    expect(UNITS.shm).toMatchObject({ hp: 1200, d: 350, cd: 3.5, r: 850, s: 60, fuel: 1, noAir: 1 });
    expect(UNITS.hal).toMatchObject({ hp: 750, s: 130, r: 650, air: 1, salvo: 3 });
    expect([cardPrice("apc"), cardPrice("shm")]).toEqual([500_000, 500_000]);
    expect([chipPrice("apc"), chipPrice("shm")]).toEqual([40, 40]);
    for (const k of ["apc", "shm", "hal"]) {
      expect(TIER[k]).toBe(3);
      expect(unitOpen(k, "cartel") && !unitOpen(k, "aegis") && !unitOpen(k, "krasny")).toBe(true);
    }
  });
  it("can be ordered by the cartel", () => {
    for (const k of ["apc", "shm", "hal"]) {
      const b = createRt(1, { factions: ["cartel", "aegis"] });
      b.money = [5_000_000, 0]; b.chips = [999, 0];
      expect(rtApply(b, 0, { type: "queue", key: k, d: 1 })).toBeNull();
    }
  });
  const duel = (t: string, foeT: string, w?: string) => {
    const b = createRt(1, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = [];
    const me = simUnit(b, { id: b.nid++, t, team: 0, x: 3000, y: 2500 }, 0), foe = simUnit(b, { id: b.nid++, t: foeT, w, team: 1, x: 3500, y: 2500 }, 0);
    b.units.push(me, foe);
    const hp = foe.hp;
    for (let i = 0; i < 160; i++) stepBattle(b, []);
    return foe.hp < hp;
  };
  it("the APC hits soldiers and helicopters with its roof gun", () => {
    expect(duel("apc", "sol", "ak")).toBe(true);
    expect(duel("apc", "dro")).toBe(true);
  });
  it("the Matador hits ground targets but never aircraft", () => {
    expect(duel("shm", "kol")).toBe(true);
    expect(duel("shm", "dro")).toBe(false);
  });
  it("the Halcón hits ground and air", () => {
    expect(duel("hal", "sol", "ak")).toBe(true);
    expect(duel("hal", "dro")).toBe(true);
  });
});
