// Nunca Voltar's range is in the base numbers of its units (Ben 23.12.2026): no faction has a range bonus, the game reaches as far as before.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS, UNITS, statsFor } from "../public/sim.js";
// @ts-ignore
import { facMods, FACTION_IDS } from "../public/factions.js";

const world = () => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false }); b.units = []; return b; };
const mk = (b: any, t: string, w: string | undefined, team: number) => simUnit(b, { id: b.nid++, t, w, team, x: 2000, y: 2000 }, 0);

describe("Rebel range in the base numbers", () => {
  it("no faction has a range bonus", () => {
    for (const id of FACTION_IDS) expect(facMods(id).range, id).toBe(0);
  });
  it("the ten Rebel units reach as far as they did with the former +100", () => {
    const b = world();
    for (const [w, r] of Object.entries({ rsn: 1200, gue: 800, gur: 800, grb: 600, mol: 600, rkt: 1000 })) {
      expect(WEAPONS[w].r, w).toBe(r);
      expect(statsFor(b, mk(b, "sol", w, 0)).r, w).toBe(r);
    }
    for (const [t, r] of Object.entries({ tec: 900, pkr: 1100, plz: 1200, dhe: 950 })) {
      expect(UNITS[t].r, t).toBe(r);
      expect(statsFor(b, mk(b, t, undefined, 0)).r, t).toBe(r);
    }
  });
  it("the other side and the emplacements keep their numbers", () => {
    const b = world();
    expect(statsFor(b, mk(b, "sol", "ak", 1)).r).toBe(WEAPONS.ak.r);
    expect(statsFor(b, mk(b, "mg", undefined, 0)).r).toBe(UNITS.mg.r);
  });
});
