import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module
import { tugCheck, tugApply, tugStep } from "../public/tug.js";
// @ts-ignore plain JS module
import { newTugMatch } from "../public/tug-match.js";
// @ts-ignore plain JS module
import { simUnit } from "../public/sim.js";

const enemy = (b: any, x: number) => { const u = simUnit(b, { id: b.nid++, t: "nar", team: 1, x, y: 700 }, 0); u.born = b.tick; u.card = "ak"; b.units.push(u); return u; };

describe("the minefield and the dam of a side", () => {
  it("the minefield goes off by itself and is laid again later", () => {
    const b = newTugMatch({ seed: 1, v2: true }).b;
    const u = enemy(b, 3300), hp = u.hp;
    tugStep(b);
    expect(u.hp).toBeLessThan(hp);
    expect(b.tug.mines[0].ready).toBeGreaterThan(b.tick);
  });
  it("the dam breaks once, hurts and throws back", () => {
    const b = newTugMatch({ seed: 1, v2: true }).b;
    const u = enemy(b, 1100), hp = u.hp;
    expect(tugCheck(b, 0, { type: "flood" })).toBe(null);
    tugApply(b, 0, { type: "flood" });
    for (let i = 0; i < 12; i++) tugStep(b);
    expect(u.hp).toBeLessThan(hp);
    expect(u.x).toBeGreaterThan(1300);
    expect(tugCheck(b, 0, { type: "flood" })).toBe("used");
  });
  it("the old lane has neither", () => {
    expect(newTugMatch({ seed: 1 }).b.tug.dam).toBeUndefined();
  });
});
