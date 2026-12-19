// Bene 18.12.2026: the RPG gunner has his own launch sound; the burst of the shell is the impact on a vehicle or a building (flag `rpg` on javfire / javhit).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

const shoot = (w: string, tt: string) => {
  const b: any = createRt(5, { factions: ["aegis", "aegis"], houses: false, city: false });
  b.units = [];
  const a = simUnit(b, { id: b.nid++, t: "sol", w, team: 0, x: 3000, y: 2500 }, 0); a.s = 0;
  const f = simUnit(b, { id: b.nid++, t: tt, w: tt === "sol" ? "ak" : undefined, team: 1, x: 3300, y: 2500 }, 0); f.hp = f.mh = 1e7; f.s = 0; f.cd = 1e9;
  b.units.push(a, f);
  const all: any[] = [];
  for (let i = 0; i < 600; i++) { const ev: any[] = []; rtStep(b, ev); all.push(...ev); }
  return { fire: all.filter((e) => e.k === "javfire"), hit: all.filter((e) => e.k === "javhit") };
};
describe("RPG sound flags", () => {
  it("the RPG launch is flagged, the burst only on a vehicle", () => {
    const v = shoot("rpg", "kol");
    expect(v.fire.length).toBeGreaterThan(0);
    expect(v.fire.every((e) => e.rpg === 1)).toBe(true);
    expect(v.hit.length).toBeGreaterThan(0);
    expect(v.hit.every((e) => e.rpg === 1)).toBe(true);
  });
  it("a soldier hit by the RPG gets no burst sound flag", () => {
    const s = shoot("rpg", "sol");
    expect(s.hit.length).toBeGreaterThan(0);
    expect(s.hit.every((e) => !e.rpg)).toBe(true);
  });
  it("other rockets (Panzerfaust) are not flagged", () => {
    const p = shoot("pzf", "kol");
    expect(p.fire.every((e) => !e.rpg)).toBe(true);
  });
});
