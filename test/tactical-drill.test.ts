// "Taktisches Training" of Nunca Voltar (Bene 23.12.2026, V661): the guerrillero walks 10 % faster and fires 15 % faster.
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { simUnit, stepBattle, statsFor, DT } from "../public/sim.js";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";

function shotsPerSecond(research: Record<string, number>) {
  const b: any = createRt(1, { factions: ["freedom", "krasny"], houses: false, city: false });
  b.units = [];
  b.research[0] = research;
  const man = simUnit(b, { id: b.nid++, t: "sol", w: "gue", team: 0, x: 3000, y: 2500 }, 0);
  const foe = simUnit(b, { id: b.nid++, t: "kol", team: 1, x: 3500, y: 2500 }, 0);
  foe.ret = 0; foe.hp = foe.mh = 1e7; foe.cd = 1e9; // it never shoots back
  b.units.push(man, foe);
  const at: number[] = [];
  for (let i = 0; i < 60 * 12; i++) { const ev: any[] = []; stepBattle(b, ev); for (const x of ev) if (x.k === "fire" && x.u.id === man.id) at.push(i * DT); }
  return (at.length - 1) / (at[at.length - 1] - at[0]);
}

describe("tactical training", () => {
  it("makes the guerrillero faster on foot and at the trigger, not the mounted one", () => {
    const b: any = createRt(2, { factions: ["freedom", "krasny"] });
    const s = (w: string) => statsFor(b, { t: "sol", w, card: w, team: 0 });
    const before = { gue: s("gue"), gur: s("gur") };
    b.research[0] = { drill: 1 };
    expect(s("gue").s).toBeCloseTo(before.gue.s * 1.1, 5);
    expect(s("gue").cd).toBeCloseTo(before.gue.cd / 1.15, 5);
    expect([s("gur").s, s("gur").cd]).toEqual([before.gur.s, before.gur.cd]);
  });
  it("shows in the fight, within a tick of the 15 %", () => {
    const gain = shotsPerSecond({ drill: 1 }) / shotsPerSecond({});
    expect(gain).toBeGreaterThan(1.1);
    expect(gain).toBeLessThan(1.2);
  });
  it("needs the sniper school and costs 400,000", () => {
    const b: any = createRt(3, { factions: ["freedom", "krasny"] });
    b.money[0] = 1_000_000;
    expect(rtApply(b, 0, { type: "research", key: "drill" })).toBe("req");
    b.research[0] = { schule: 1 };
    expect(rtApply(b, 0, { type: "research", key: "drill" })).toBeNull();
    expect(b.money[0]).toBe(600_000);
  });
});
