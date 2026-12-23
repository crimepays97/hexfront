// The bought MG nest fires at the rate of its recordings on level 1 and 3 (Bene 23.12.2026, V660).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { simUnit, stepBattle, DT } from "../public/sim.js";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { fireKey } from "../public/sound-keys.js";

function shotsPerSecond(lv: number) {
  const b: any = createRt(1, { factions: ["aegis", "krasny"], houses: false, city: false });
  b.units = [];
  const nest = simUnit(b, { id: b.nid++, t: "mg", team: 0, x: 3000, y: 2500 }, 0);
  nest.lv = lv; // the level comes from the research, not from the order
  const foe = simUnit(b, { id: b.nid++, t: "kol", team: 1, x: 3600, y: 2500 }, 0);
  foe.ret = 0; foe.hp = foe.mh = 1e7; foe.cd = 1e9; // it never shoots back
  b.units.push(nest, foe);
  const at: number[] = [];
  for (let i = 0; i < 60 * 8; i++) { const ev: any[] = []; stepBattle(b, ev); for (const x of ev) if (x.k === "fire" && x.u.id === nest.id) at.push(i * DT); }
  return (at.length - 1) / (at[at.length - 1] - at[0]);
}

describe("MG nest fire rate", () => {
  it("level 1 fires 8 a second, level 2 stays as it was, level 3 fires 9.14", () => {
    expect(shotsPerSecond(1)).toBeCloseTo(8, 1);
    expect(shotsPerSecond(2)).toBeCloseTo(60 / 13, 1); // as before: 0.2 s without `exact` is 13 ticks
    expect(shotsPerSecond(3)).toBeCloseTo(1 / 0.1094, 1);
  });
  it("sounds by level; the start nests keep the old shot", () => {
    expect([1, 2, 3].map((lv) => fireKey({ t: "mg", w: "mg", lv }))).toEqual(["mg1", "mgn", "mg3"]);
    expect(fireKey({ t: "mg" })).toBe("mg1");
    expect(fireKey({ t: "mgx" })).toBe("mgn");
  });
});
