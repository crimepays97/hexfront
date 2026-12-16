// House upgrades (docs/packages/haus-ausbau.md): roof emplacements, garrison, bunker plates.
import { describe, expect, it } from "vitest";
// @ts-ignore rt.js has no type file
import { createRt, rtAdvance, rtApply, RT } from "../public/rt.js";
// @ts-ignore
import { UP, upPrice } from "../public/house-up.js";
// @ts-ignore
import { statsFor, UNITS } from "../public/sim.js";
// @ts-ignore
import { cityBlast } from "../public/city.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
function world() {
  const b: any = createRt(7);
  b.units = [];
  b.money = [5_000_000, 5_000_000];
  const mid = RT.w / 2;
  const k = b.hz.ids.reduce((best: number, id: number, i: number) => (Math.abs(b.city[id].x - mid) < Math.abs(b.city[b.hz.ids[best]].x - mid) ? i : best), 0);
  const i = b.hz.ids[k];
  b.hz.own[k] = 0; // the test house is held by team 0
  b.gnss = [true, true]; // no fog in these tests
  return { b, k, i, c: b.city[i] };
}
const man = (b: any, team: number, x: number, y: number, hp = 1e7) => {
  const u: any = { id: b.nid++, t: "sol", w: "ak", team, x, y, hp, mh: hp, cd: 999, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false };
  b.units.push(u);
  return u;
};

describe("house upgrades", () => {
  it("only a held house can be upgraded, each upgrade once, the price is the card price", () => {
    const { b, i } = world();
    expect(rtApply(b, 1, { type: "houseup", i, key: "mg" })).toBe("own");
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "houseup", i, key: "mg" })).toBeNull();
    expect(b.money[0]).toBe(m - upPrice("mg"));
    expect(rtApply(b, 0, { type: "houseup", i, key: "mg" })).toBe("built"); // pending counts
    run(b, 0.1);
    expect(b.units.some((u: any) => u.t === "mg" && u.roof === i && u.team === 0)).toBe(true);
    expect(rtApply(b, 0, { type: "houseup", i, key: "mg" })).toBe("built");
    expect(rtApply(b, 0, { type: "houseup", i: -1, key: "mg" })).toBe("bad");
  });
  it("a roof emplacement sees 200 further, does not count to the limit, and cannot be torn down", () => {
    const { b, i } = world();
    rtApply(b, 0, { type: "houseup", i, key: "mor" });
    run(b, 0.1);
    const u = b.units.find((q: any) => q.roof === i);
    expect(statsFor(b, u).r).toBe(UNITS.mor.r + UP.roofRange);
    expect(rtApply(b, 0, { type: "demolish", id: u.id })).toBe("bad");
    for (const key of ["mg", "pak"]) rtApply(b, 0, { type: "houseup", i, key });
    run(b, 0.1);
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 900, y: 800 })).not.toBe("forts");
  });
  it("the machine gun on the roof shoots, but nobody on the ground shoots back at it", () => {
    const { b, i, c } = world();
    rtApply(b, 0, { type: "houseup", i, key: "mg" });
    run(b, 6); // built
    const gun = b.units.find((q: any) => q.roof === i);
    const foe = man(b, 1, c.x + c.hw + 700, c.y, 2000); // 700 away: out of the normal 900? no, within. Far enough to be shot from the roof
    foe.t = "sol";
    run(b, 6);
    expect(foe.hp).toBeLessThan(2000);
    expect(gun.hp).toBe(gun.mh);
  });
  it("aircraft do shoot at the roof", () => {
    const { b, i, c } = world();
    rtApply(b, 0, { type: "houseup", i, key: "mg" });
    run(b, 6);
    const gun = b.units.find((q: any) => q.roof === i);
    const heli: any = { id: b.nid++, t: "dro", team: 1, x: c.x + 300, y: c.y, hp: 1e7, mh: 1e7, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false };
    b.units.push(heli);
    run(b, 4);
    expect(gun.hp).toBeLessThan(gun.mh);
  });
  it("the house falling takes roof and garrison with it", () => {
    const { b, i, c } = world();
    rtApply(b, 0, { type: "houseup", i, key: "pak" });
    run(b, 0.1);
    cityBlast(b, c.x, c.y, 50, 1e6, []);
    run(b, 0.2);
    expect(c.dead).toBe(true);
    expect(b.units.filter((u: any) => (u.roof === i || u.gar === i) && !u.dead).length).toBe(0);
  });
  it("only ONE emplacement per roof, no rally camp, the bunker always on top for 200.000", () => {
    const { b, i } = world();
    expect(rtApply(b, 0, { type: "houseup", i, key: "camp" })).toBe("bad");
    expect(rtApply(b, 0, { type: "houseup", i, key: "mg" })).toBeNull();
    expect(rtApply(b, 0, { type: "houseup", i, key: "pak" })).toBe("built");
    expect(rtApply(b, 0, { type: "houseup", i, key: "mor" })).toBe("built");
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "houseup", i, key: "bunker" })).toBeNull();
    expect(UP.bunkerPrice).toBe(200_000);
    expect(b.money[0]).toBe(m - 200_000);
  });
  it("a roof emplacement counts to the fortification limits (10 in all, 3 of a kind)", () => {
    const { b, i } = world();
    man(b, 0, 4000, 2500);
    expect(rtApply(b, 0, { type: "houseup", i, key: "mg" })).toBeNull();
    run(b, 0.1);
    for (let n = 0; n < 2; n++) expect(rtApply(b, 0, { type: "fort", key: "mg", x: 600 + n * 400, y: 300 })).toBeNull();
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 600 + 2 * 400, y: 300 })).toBe("kind"); // 2 on the field + 1 on the roof = 3
  });
  it("an enemy that holds the area for 3 s takes the house and the roof emplacement with it", () => {
    const { b, i, k, c } = world();
    rtApply(b, 0, { type: "houseup", i, key: "mg" });
    run(b, 6);
    const gun = b.units.find((q: any) => q.roof === i);
    man(b, 1, c.x, c.y + c.hh + 40);
    run(b, 4);
    expect(b.hz.own[k]).toBe(1);
    expect(gun.team).toBe(1);
  });
  it("bunker plates double the health of the house", () => {
    const { b, i, c } = world();
    const mh = c.mh;
    expect(rtApply(b, 0, { type: "houseup", i, key: "bunker" })).toBeNull();
    run(b, 0.1);
    expect(c.mh).toBe(mh * UP.bunkerHp);
    expect(c.hp).toBe(mh * UP.bunkerHp);
    expect(rtApply(b, 0, { type: "houseup", i, key: "bunker" })).toBe("built");
  });
});
