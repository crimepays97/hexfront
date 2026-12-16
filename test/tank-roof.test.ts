// A tank shoots at a house that carries an enemy emplacement on its roof and tries to bring it down (Ben 17.12.2026).
import { describe, expect, it } from "vitest";
// @ts-ignore rt.js has no type file
import { createRt, rtAdvance, rtApply, RT } from "../public/rt.js";
// @ts-ignore
import { UNITS } from "../public/sim.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
function world() {
  const b: any = createRt(7);
  b.units = [];
  b.money = [5_000_000, 5_000_000];
  const mid = RT.w / 2;
  const k = b.hz.ids.reduce((best: number, id: number, i: number) => (Math.abs(b.city[id].x - mid) < Math.abs(b.city[b.hz.ids[best]].x - mid) ? i : best), 0);
  const i = b.hz.ids[k];
  b.hz.own[k] = 1; // the house is held by team 1
  b.gnss = [true, true];
  return { b, i, c: b.city[i] };
}
const tank = (b: any, team: number, x: number, y: number) => {
  const d = UNITS.kol;
  const u: any = { id: b.nid++, t: "kol", team, x, y, hp: d.hp, mh: d.hp, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, a: 0 };
  b.units.push(u);
  return u;
};

describe("tank against a roof emplacement", () => {
  it("the tank shoots the house with an enemy machine gun on its roof until it falls", () => {
    const { b, i, c } = world();
    rtApply(b, 1, { type: "houseup", i, key: "mg" });
    run(b, 6);
    const gun = b.units.find((q: any) => q.roof === i);
    expect(gun).toBeTruthy();
    gun.cd = 1e9; // the gun itself does not interfere
    c.hp = Math.min(c.hp, 2000);
    const t = tank(b, 0, c.x - c.hw - 500, c.y); // well within the tank's range of 900
    const hp0 = c.hp;
    run(b, 20);
    expect(c.hp < hp0 || c.dead).toBe(true);
    expect(t.hp).toBeGreaterThan(0);
  });
  it("a house without an emplacement on the roof is left alone", () => {
    const { b, c } = world();
    tank(b, 0, c.x - c.hw - 500, c.y);
    const hp0 = c.hp;
    run(b, 10);
    expect(c.hp).toBe(hp0);
  });
});
