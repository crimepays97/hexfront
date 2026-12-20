// The pool on the roof of the Cartel boss's hideout (Bene 20.12.2026): 1 Mio., only on the house that carries the hideout, "A pool. Only for the flex."
import { describe, expect, it } from "vitest";
// @ts-ignore rt.js has no type file
import { createRt, rtAdvance, rtApply } from "../public/rt.js";
// @ts-ignore
import { UP, upPrice, isRoofKey, upsOf } from "../public/house-up.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { enterBoss } from "../public/houses.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
function world() {
  const b: any = createRt(7);
  b.units = [];
  b.money = [5_000_000, 5_000_000];
  const k = 0, i = b.hz.ids[k];
  b.hz.own[k] = 0;
  b.gnss = [true, true];
  return { b, k, i, c: b.city[i] };
}

describe("boss hideout pool", () => {
  it("costs one million and is no roof emplacement", () => {
    expect(UP.poolPrice).toBe(1_000_000);
    expect(upPrice("pool")).toBe(1_000_000);
    expect(isRoofKey("pool")).toBe(false);
    expect(isRoofKey("bunker")).toBe(false);
    expect(isRoofKey("mg")).toBe(true);
  });
  it("only goes on the house with the boss's hideout", () => {
    const { b, k, i } = world();
    expect(rtApply(b, 0, { type: "houseup", i, key: "pool" })).toBe("pool");
    b.hz.inside = [{ k, sid: 1 }, null];
    expect(rtApply(b, 1, { type: "houseup", i, key: "pool" })).toBe("own");
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "houseup", i, key: "pool" })).toBeNull();
    expect(b.money[0]).toBe(m - 1_000_000);
    expect(rtApply(b, 0, { type: "houseup", i, key: "pool" })).toBe("built");
  });
  it("is built in the next step, makes no unit, and leaves the roof free for an emplacement", () => {
    const { b, k, i, c } = world();
    const sh = simUnit(b, { id: b.nid++, t: "bun", team: 0, x: c.x, y: c.y, a: 0 }, 0); // the hideout stands on the house
    b.units.push(sh);
    b.hz.inside = [{ k, sid: sh.id }, null];
    rtApply(b, 0, { type: "houseup", i, key: "pool" });
    const units = b.units.length; // the hideout itself is one of them
    run(b, 0.1);
    expect(c.up?.pool).toBe(1);
    expect(sh.pool).toBe(1); // the model of the hideout gets the pool
    expect(upsOf(b, i).pool).toBe(1);
    expect(b.units.length).toBe(units);
    c.up = { pool: 1 };
    const later = enterBoss(b, simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: c.x, y: c.y }, 0), k); // a hideout that moves in later has the pool at once
    expect(later.pool).toBe(1);
    expect(rtApply(b, 0, { type: "houseup", i, key: "mg" })).toBeNull();
  });
  it("needs the money", () => {
    const { b, k, i } = world();
    b.hz.inside = [{ k, sid: 1 }, null];
    b.money[0] = 999_999;
    expect(rtApply(b, 0, { type: "houseup", i, key: "pool" })).toBe("money");
  });
});
