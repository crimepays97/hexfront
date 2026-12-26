import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt, rtStep } from "../public/rt.js";

/** A man in position (team 0, faces +x) and one enemy rifleman, in front of him or behind him. */
function duel(from: number, type = "bag", hp?: number) {
  const b = createRt(3, { factions: ["aegis", "krasny"], probe: true, alt: true });
  const wall: any = { id: 900, t: type, team: 0, x: 1050, y: 1050, hp: hp ?? 500, mh: 500, cd: 1 };
  const man: any = { id: 901, t: "sol", w: "ak", card: "ak", gi: 1, team: 0, x: 1023, y: 1050, hp: 100, mh: 100, cd: 99, cov: 900, ic: 1, cs: 1, a: 0, born: 0 };
  const foe: any = { id: 902, t: "sol", w: "ak", card: "ak", gi: 1, team: 1, x: 1023 + from, y: 1050, hp: 1e6, mh: 1e6, cd: 0, born: 0 };
  b.hz = null; b.city = []; for (const u of b.units) u.dead = true;
  b.units.push(wall, man, foe);
  for (let i = 0; i < 600 && man.hp === 100 && wall.hp === (hp ?? 500); i++) rtStep(b);
  return { b, wall, man };
}

describe("a block as a shield", () => {
  it("takes the fire from the front, the man stays whole", () => {
    const { wall, man, b } = duel(200);
    expect(wall.hp).toBeLessThan(500); expect(man.hp).toBe(100); expect(b.stat[902].kills).toBe(0);
  });
  it("does not help against fire from behind", () => {
    const { man, wall } = duel(-200);
    expect(man.hp).toBeLessThan(100); expect(wall.hp).toBe(500);
  });
  it("destroyed: no kill, no rest of the hit on the man", () => {
    const { wall, man, b } = duel(200, "bag", 1);
    expect(wall.hp).toBeLessThanOrEqual(0); expect(man.hp).toBe(100); expect(b.stat[902].kills).toBe(0);
  });
});
