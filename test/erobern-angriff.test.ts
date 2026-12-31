// @ts-nocheck
import { describe, expect, it, vi } from "vitest";
vi.mock("../public/maps/classic-v3.js", () => import("./fixtures/classic-v3-square.js"));
vi.setConfig({ testTimeout: 30_000 });
import { createRt, rtApply, rtStep } from "../public/rt.js";
import { targetOf } from "../public/conquer.js";
import { simUnit } from "../public/sim.js";

// Bene 01.01.2027: units that conquer and are attacked break off, deal with the attacker and go back to their goal.
const world = () => { const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] }); b.units = []; b.oil = [1e7, 1e7]; return b; };
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); u.hp = u.mh = o.hp ?? 1e6; b.units.push(u); return u; };
const play = (b, n, stop) => { for (let i = 0; i < n; i++) { rtStep(b, []); if (stop?.()) return i; } return n; };
const gap = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
const start = (foe) => { const b = world(), u = mk(b, { t: "sol", w: "ak", team: 0, x: 900, y: 2500 }), f = mk(b, { team: 1, x: 900, y: 3700, ...foe }); expect(rtApply(b, 0, { type: "tac", ids: [u.id], mode: 5, to: "sq" })).toBeFalsy(); return { b, u, f }; };

describe("conquer under attack", () => {
  it("goes for an attacker who shoots from beyond its own range, and on to the goal when he is dead", () => {
    const { b, u, f } = start({ t: "sol", w: "snk" });
    play(b, 900, () => u.ht > 0); expect(u.ht).toBeGreaterThan(0);
    const d0 = gap(u, f); play(b, 900, () => f.hp < f.mh); expect(f.hp).toBeLessThan(f.mh); expect(gap(u, f)).toBeLessThan(d0);
    expect([u.tac, u.to]).toEqual([5, "sq"]);
    f.hp = 0; f.dead = true; b.units = b.units.filter((x) => x !== f);
    play(b, 9000, () => targetOf(b, "sq").own === 0); expect(targetOf(b, "sq").own).toBe(0); expect(u.tac).toBe(0);
  });
  it("does not run after one it cannot hit or who stands far away", () => {
    for (const far of [false, true]) {
      const { b, u, f } = start({ t: "sol", w: "snk", ...(far ? { x: 900, y: 4900 } : {}) }), g = targetOf(b, "sq");
      if (!far) { u.w = "gl"; f.t = "dro"; delete f.w; } // the grenadier cannot aim at a helicopter
      f.cd = 1e9; const d0 = Math.hypot(u.x - g.x, u.y - g.y);
      for (let i = 0; i < 400; i++) { u.ht = b.tick; u.fb = f.id; f.x = 900; f.y = far ? 4900 : 3700; rtStep(b, []); }
      expect(Math.hypot(u.x - g.x, u.y - g.y)).toBeLessThan(d0 - 300); expect(u.to).toBe("sq");
    }
  });
  it("the goal is taken by its own side while it fights: the order ends", () => {
    const { b, u, f } = start({ t: "sol", w: "snk" });
    play(b, 900, () => u.ht > 0); b.plaza.own = 0; play(b, 2); expect([u.tac, u.to]).toEqual([0, undefined]); expect(f.hp).toBeGreaterThan(0);
  });
});
