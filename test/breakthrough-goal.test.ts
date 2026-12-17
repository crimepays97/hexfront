import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle } from "../public/sim.js";
// @ts-ignore
import { cityBox } from "../public/city.js";

const run = (b: any, s: number) => { for (let i = 0; i < 60 * s; i++) stepBattle(b, []); };
const field = () => {
  const b = createRt(2, { factions: ["krasny", "cartel"] });
  b.units = [];
  const mk = (spec: any) => { const u = simUnit(b, spec, 0); b.units.push(u); return u; };
  return { b, mk, x: cityBox(b.city).x1 + 400 };
};

describe("past the town the way to the enemy line comes first", () => {
  for (const [t, w] of [["kol"], ["btr"], ["tec"], ["sol", "ak"]] as const) it(t + " does not turn back for an enemy behind it or off to the side", () => {
    const { b, mk, x } = field();
    const u = mk({ t, w, team: 0, x, y: 2500 });
    for (const [dx, dy] of [[-300, 100], [200, 2200]]) { const f = mk({ t: "mas", team: 1, x: x + dx, y: 2500 + dy }); f.cd = 1e9; f.hp = f.mh = 1e9; b.dry = { 1: true }; }
    run(b, 5);
    expect(u.x).toBeGreaterThan(x + 250);
    expect(Math.abs(u.y - 2500)).toBeLessThan(150);
  });
  it("still fights what stands in the way", () => {
    const { b, mk, x } = field();
    mk({ t: "kol", team: 0, x, y: 2500 });
    const f = mk({ t: "mas", team: 1, x: x + 600, y: 2500 }); f.cd = 1e9;
    const hp = f.hp;
    run(b, 6);
    expect(f.hp).toBeLessThan(hp);
  });
});
