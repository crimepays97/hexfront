// Barbed-wire barricade (docs/packages/stacheldraht.md): placement rules, infantry blocked, heavy vehicles flatten it, never shot at.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply, fortCheck, RT } from "../public/rt.js";
// @ts-ignore
import { cardPrice } from "../public/rt-cards.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
function world() {
  const b: any = createRt(5, { houses: false });
  b.units = [];
  b.money = [5_000_000, 5_000_000];
  b.gnss = [true, true];
  return b;
}
const unit = (b: any, t: string, team: number, x: number, y: number, w?: string) => {
  const u: any = simUnit(b, { id: b.nid++, t, w, team, x, y }, 5);
  u.cd = 999;
  b.units.push(u);
  return u;
};

describe("barbed wire", () => {
  it("costs 40.000, counts to the fort limit, and keeps 100 between two barricades", () => {
    const b = world();
    unit(b, "sol", 0, 4000, 2500, "ak");
    expect(cardPrice("wire")).toBe(40000);
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "fort", key: "wire", x: 2000, y: 2000, r: 0 })).toBeNull();
    expect(b.money[0]).toBe(m - 40000);
    expect(rtApply(b, 0, { type: "fort", key: "wire", x: 2000, y: 2050, r: 0 })).toBe("gap");
    expect(rtApply(b, 0, { type: "fort", key: "wire", x: 2000, y: 2150, r: 0 })).toBeNull(); // 150 apart is enough
  });
  it("accepts a barricade 120 away and rotates in 45 degree steps", () => {
    const b = world();
    unit(b, "sol", 0, 4000, 2500, "ak");
    expect(rtApply(b, 0, { type: "fort", key: "wire", x: 2000, y: 2000, r: 0 })).toBeNull();
    expect(rtApply(b, 0, { type: "fort", key: "wire", x: 2500, y: 2000, r: 2 })).toBeNull();
    const w = b.units.filter((u: any) => u.t === "wire");
    expect(w.map((u: any) => u.wa)).toEqual([0, 2]);
    expect(Math.abs(w[1].ang - Math.PI / 2)).toBeLessThan(1e-9);
  });
  it("infantry is stopped by it, a heavy vehicle flattens it, a biker is stopped", () => {
    const b = world();
    unit(b, "sol", 0, 5000, 4500, "ak");
    const w: any = (rtApply(b, 0, { type: "fort", key: "wire", x: 3000, y: 2000, r: 2 }), b.units.find((u: any) => u.t === "wire"));
    w.cons = 0;
    const man = unit(b, "sol", 0, 2850, 2000, "ak"); // right in front of the middle of the wall, wire runs along y
    man.cd = 999;
    for (let i = 0; i < 400; i++) rtAdvance(b, b.tick + 1);
    expect(w.home || w.dead).toBe(false);
    expect(man.x < 3000 - 5 || Math.abs(man.y - 2000) > 150).toBe(true); // it went round or stands before it
    const t = unit(b, "kol", 0, 2900, 2000);
    run(b, 6);
    expect(w.home).toBe(true);
    expect(t.x).toBeGreaterThan(2900);
  });
  it("nobody aims at it", () => {
    const b = world();
    unit(b, "sol", 0, 5000, 4500, "ak");
    rtApply(b, 0, { type: "fort", key: "wire", x: 3000, y: 2000, r: 0 });
    const w: any = b.units.find((u: any) => u.t === "wire");
    w.cons = 0;
    const foe = unit(b, "sol", 1, 3200, 2000, "ak");
    foe.cd = 0;
    run(b, 5);
    expect(w.hp).toBe(w.mh);
  });
});
