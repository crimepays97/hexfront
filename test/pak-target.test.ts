// The anti-tank emplacement takes a vehicle in range before any soldier; without a vehicle in range it still shoots soldiers.
import { describe, expect, it } from "vitest";
import { createRt, rtStep } from "../public/rt.js";
import { simUnit } from "../public/sim.js";

const field = (kind: string, foes: [string, number][]) => {
  const b: any = createRt(41, { houses: false }); b.units.length = 0; b.city = []; b.fogD = 0;
  const mk = (id: number, team: number, t: string, x: number, w?: string) => { const u: any = simUnit(b, { id, hp: 1e6, t, w, team, x, y: 2500 }, 0); u.cd = id === 1 ? 0 : 1e9; u.s = 0; b.units.push(u); return u; };
  mk(1, 0, kind, 1500);
  const list = foes.map(([t, dx], i) => mk(10 + i, 1, t, 1500 + dx, t === "sol" ? "ak" : undefined));
  return { b, list };
};
describe("anti-tank emplacement targets", () => {
  it("shoots the tank in range although a soldier stands much nearer", () => {
    const { b, list } = field("pak", [["sol", 120], ["tec", 700]]);
    const hp = list.map((u: any) => u.hp);
    for (let i = 0; i < 60; i++) rtStep(b, []);
    expect(list[1].hp).toBeLessThan(hp[1]);
    expect(list[0].hp).toBe(hp[0]);
  });
  it("shoots a soldier when no vehicle is in range", () => {
    const { b, list } = field("pak", [["sol", 120], ["tec", 2500]]);
    const hp0 = list[0].hp;
    for (let i = 0; i < 60; i++) rtStep(b, []);
    expect(list[0].hp).toBeLessThan(hp0);
  });
  it("the machine gun nest keeps the nearest target", () => {
    const { b, list } = field("mg", [["sol", 120], ["tec", 700]]);
    const hp = list.map((u: any) => u.hp);
    for (let i = 0; i < 30; i++) rtStep(b, []);
    expect(list[0].hp).toBeLessThan(hp[0]);
    expect(list[1].hp).toBe(hp[1]);
  });
});
