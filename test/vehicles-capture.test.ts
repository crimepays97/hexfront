// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtStep } from "../public/rt.js";
import { simUnit } from "../public/sim.js";
import { houseGoal, taker } from "../public/houses.js";
import { TAC, tacFits } from "../public/tactics.js";

// Vehicles take buildings again and get the order to conquer (new Classic, Bene 31.12.2026).
const world = () => { const b = createRt(3, { probe: true, alt: true, factions: ["krasny", "cartel"] }); rtStep(b, []); b.units = []; b.oil = [1e7, 1e7]; return b; };

describe("vehicles and buildings", () => {
  it("every ground vehicle may take a building and gets the order to conquer", () => {
    for (const t of ["kol", "btr", "apc", "tgr", "bik"]) { const u = { t, team: 0, x: 0, y: 0 }; expect(taker(u), t).toBe(true); expect(tacFits(TAC.TAKE, u), t).toBe(true); }
  });
  it("a tank on its own drives to a house in its sight and takes it", () => {
    const b = world(), k = 0, q = b.hz.bb[k], u = simUnit(b, { id: b.nid++, team: 0, t: "kol", x: q[0] - 400, y: (q[2] + q[3]) / 2 }, 0);
    u.hp = u.mh = 1e6; b.units.push(u);
    expect(houseGoal(b, u)).not.toBe(null);
    for (let i = 0; i < 60 * 60 && !b.hz.own.includes(0); i++) { b.oil = [1e7, 1e7]; rtStep(b, []); }
    expect(b.hz.own).toContain(0);
  });
});
