import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, statsFor, UNITS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";
// @ts-ignore
import { fireKey } from "../public/sound-keys.js";

const field = () => { const b: any = createRt(1, { factions: ["aegis", "krasny"], houses: false, city: false }); b.units = []; return b; };
const put = (b: any, u: any) => { const s = simUnit(b, { id: b.nid++, y: 2500, ...u }, 0); b.units.push(s); return s; };

describe("HUM-R", () => {
  it("has the Tigr's drive with 100 more health, twice the damage, range 2380 (70 m) and a price of 350,000", () => {
    const { hp, fuel, c, d, r, r0, cd, half, ...rest } = UNITS.hmr, { hp: th, fuel: tf, c: _c, d: td, r: _r, r0: _r0, cd: tcd, ...tigr } = UNITS.tgr;
    expect(rest).toEqual(tigr);
    expect([hp - th, fuel / tf, r, r0, cd, half]).toEqual([100, 1, 2380, 800, 0.125, 1]);
    expect(d / cd).toBeCloseTo(2 * td / (7 / 60), 0); // slower gun since 23.12.2026, the same damage per second
    expect([TIER.hmr, cardPrice("hmr"), chipPrice("hmr")]).toEqual([2, 350_000, 0]);
  });
  it("belongs to Terra Firma only", () => {
    expect(["aegis", "krasny", "freedom", "cartel", "aurora", null].map((f) => unitOpen("hmr", f))).toEqual([true, false, false, false, false, false]);
    const b: any = createRt(1, { factions: ["aegis", "krasny"] });
    b.money = [1_000_000, 1_000_000];
    expect(rtApply(b, 0, { type: "queue", key: "hmr", d: 1 })).toBeNull();
    expect(rtApply(b, 1, { type: "queue", key: "hmr", d: 1 })).toBe("faction");
  });
  it("has its own gun sound", () => expect(fireKey({ t: "hmr" })).toBe("hmr"));
  it("fires eight times a second", () => {
    const b = field(), h = put(b, { t: "hmr", team: 0, x: 3000 }), foe = put(b, { t: "kol", team: 1, x: 3500 });
    let n = 0;
    for (let i = 0; i < 600; i++) { foe.hp = foe.mh; foe.cd = 9; h.hp = h.mh; const ev: any[] = []; stepBattle(b, ev); n += ev.filter((e) => e.k === "fire" && e.u === h).length; }
    expect(n).toBeGreaterThanOrEqual(76);
    expect(n).toBeLessThanOrEqual(81);
  });
  for (const t of ["sol", "vos"]) it("hits " + (t === "vos" ? "a helicopter" : "a soldier") + ", only the roof gun turns", () => {
    const b = field(), h = put(b, { t: "hmr", team: 0, x: 3000 }), foe = put(b, { t, w: t === "sol" ? "ak" : undefined, team: 1, x: 3000, y: 3050 }), hp = foe.hp;
    stepBattle(b, []);
    const a = h.a ?? 0;
    for (let i = 0; i < 120; i++) stepBattle(b, []);
    expect(foe.hp).toBeLessThan(hp);
    if (t === "sol") expect(Math.abs((h.a ?? 0) - a)).toBeLessThan(0.6); // the foe stands a quarter turn to the side
  });
});
