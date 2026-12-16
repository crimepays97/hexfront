// The menu backdrop (public/menu-demo.js): a fixed show, no bot. Every kind of unit, the fortified positions and the artillery must be on the field soon,
// the show must run on without a wait, and it must not touch anything but its own state.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module
import { DEMO } from "../public/menu-demo.js";

describe("menu backdrop show", () => {
  it("brings all unit kinds and the positions into the picture and keeps going", () => {
    DEMO.start();
    for (let i = 0; i < 60 * 70; i++) DEMO.step(1 / 60);
    const b = DEMO.b;
    const kinds = new Set<string>();
    for (const u of b.units) if (!u.dead && !u.home) kinds.add(u.t);
    for (const k of ["sol", "tec", "mini", "mas", "dro", "mor", "mg", "pak", "mgx"]) expect(kinds.has(k), k).toBe(true);
    expect(b.tick).toBeGreaterThan(1500);
    DEMO.stop();
    expect(DEMO.b).toBe(null);
  }, 30000);

  it("changes the pair of factions with every start", () => {
    DEMO.start(); const a = DEMO.b.factions.join(); DEMO.start(); const c = DEMO.b.factions.join(); DEMO.stop();
    expect(a).not.toBe(c);
  });
});
