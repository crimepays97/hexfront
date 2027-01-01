// The Cartel boss in the new "Classic" (Bene 01.01.2027): his bonuses count by the place of his house, and the blast wave of the atom bomb spares his hideout.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rate, rtStep } from "../public/rt.js";
// @ts-ignore
import { bossBonusText, bossGain, bossSite, enterBoss } from "../public/houses.js";
// @ts-ignore
import { BOSS, NUKE, WEAPONS } from "../public/sim.js";
// @ts-ignore
import { gain } from "../public/type-levels.js";
// @ts-ignore
import { incomeParts } from "../public/money-info.js";

const make = (alt = true): any => createRt(3, { factions: ["cartel", "cartel"], ...(alt ? { probe: true, alt: true } : {}) });
const mid = (b: any, k: number) => (b.hz.bb[k][0] + b.hz.bb[k][1]) / 2;
const at = (b: any, side: number, f: number) => b.hz.ids.findIndex((_: any, k: number) => bossSite(b, side, k) === f);
/** The boss of player p sits in house k. */
const sit = (b: any, p: number, k: number) => {
  const u = b.units.find((o: any) => o.team === p && WEAPONS[o.w]?.boss); b.hz.own[k] = p; delete u.wait;
  const sh = enterBoss(b, u, k); b.hz.boss[p] = { k, id: u.id }; return { u, sh };
};

describe("the place of the boss's hideout", () => {
  it("half in the rear, full in the middle, one and a half at the front and beyond, the same for both sides", () => {
    const b = make(), n: any = { 0.5: 0, 1: 0, 1.5: 0 };
    b.hz.ids.forEach((_: any, k: number) => { if (mid(b, k) <= b.w / 2) n[bossSite(b, 0, k)]++; else expect(bossSite(b, 0, k)).toBe(1.5); });
    for (const f of BOSS.site) expect(n[f], String(f)).toBeGreaterThan(0);
    const own = Object.values(n).reduce((a: any, v: any) => a + v, 0) as number; expect(n[0.5]).toBeGreaterThan(own * 0.2);
    for (let i = 0; i < b.hz.ids.length; i++) for (let j = 0; j < b.hz.ids.length; j += 7) if (mid(b, i) < mid(b, j)) { expect(bossSite(b, 0, i)).toBeLessThanOrEqual(bossSite(b, 0, j)); expect(bossSite(b, 1, i)).toBeGreaterThanOrEqual(bossSite(b, 1, j)); }
  });
  it("income, the parts of the income and commander XP follow it", () => {
    for (const f of BOSS.site) {
      const b = make(), k = at(b, 0, f); b.hz.own[k] = 0; const r0 = rate(b, 0); gain(b, 0, 1000); const x0 = b.cxp[0];
      b.hz.boss[0] = { k, id: 1 }; expect(bossGain(b, 0)).toBe(f);
      expect(rate(b, 0) / r0).toBeCloseTo(1 + BOSS.income * f, 6);
      expect(incomeParts(b, 0).reduce((a: number, q: any) => a + q.v, 0)).toBeCloseTo(rate(b, 0), 6);
      gain(b, 0, 1000); expect((b.cxp[0] - x0) / x0).toBeCloseTo(1 + BOSS.xp * f, 6);
    }
  });
  it("the other modes know nothing of it", () => {
    const b = make(false); b.hz.ids.forEach((_: any, k: number) => expect(bossSite(b, 0, k)).toBe(1));
  });
  it("the texts name the figures of the place; of the enemy's boss only the span", () => {
    expect(bossBonusText("de", true, 1.5)).toBe("+30 % Einkommen · +22,5 % Commander-XP");
    expect(bossBonusText("en", true, 0.5)).toBe("+10% income · +7.5% commander XP");
    expect(bossBonusText("de", true, "any")).toBe("+10 bis 30 % Einkommen · +7,5 bis 22,5 % Commander-XP");
  });
});
describe("the atom bomb and the hideout", () => {
  const drop = (alt: boolean, d: number) => {
    const b = make(alt), k = alt ? at(b, 0, 1) : 0, { u, sh } = sit(b, 0, k);
    b.nukes = [{ id: b.nid++, team: 1, x: sh.x, y: sh.y + d, tick: b.tick + 2 - Math.round(NUKE.delay * 60) }];
    for (let i = 0; i < 60 * 4; i++) { b.hz.own[k] = 0; rtStep(b); }
    return { b, k, u, sh, home: b.city[b.hz.ids[k]] };
  };
  it("the wave alone spares him and his house, the houses around fall", () => {
    const { b, u, sh, home } = drop(true, NUKE.r + 900);
    expect(home.dead).toBeFalsy(); expect(sh.hp).toBe(2000); expect(u.dead).toBeFalsy(); expect(b.hz.inside[0]).toBeTruthy();
    expect(b.city.filter((c: any) => c.dead).length).toBeGreaterThan(5);
  });
  it("a direct hit kills him for good", () => {
    const { b, u } = drop(true, 0);
    expect(b.hz.inside[0]).toBeNull(); expect(u.dead).toBe(true);
  });
  it("in the other modes the wave takes him as before", () => {
    expect(drop(false, NUKE.r + 900).b.hz.inside[0]).toBeNull();
  });
});
