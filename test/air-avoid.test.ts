// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance } from "../public/rt.js";
import { simUnit, UNITS } from "../public/sim.js";

const world = () => {
  const b = createRt(3, { factions: ["aegis", "cartel"], houses: false });
  b.money = [9e8, 9e8]; b.oil = [9999, 9999];
  b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };

/** Smallest distance between two aircraft over `secs` seconds. */
const closest = (b, a, c, secs) => {
  let m = 1e9;
  for (let s = 0; s < secs * 60; s++) { rtAdvance(b, b.tick + 1, []); m = Math.min(m, Math.hypot(a.x - c.x, a.y - c.y)); }
  return m;
};

describe("Air traffic: aircraft dodge each other", () => {
  it("two bombers flying head on pass each other with room to spare", () => {
    const b = world();
    const a = mk(b, { t: "bmb", team: 0, x: 600, y: 2500 }), c = mk(b, { t: "bmb", team: 1, x: 3400, y: 2500 });
    a.hd = a.a = 0; c.hd = c.a = Math.PI;
    expect(closest(b, a, c, 12)).toBeGreaterThan(110);
  });
  it("a bomber and a helicopter on crossing courses keep apart", () => {
    const b = world();
    const a = mk(b, { t: "bmb", team: 0, x: 600, y: 2500 }), h = mk(b, { t: "dro", team: 0, x: 1900, y: 2900 });
    a.hd = a.a = 0; h.hd = h.a = -Math.PI / 2;
    expect(closest(b, a, h, 10)).toBeGreaterThan(50);
  });
});
