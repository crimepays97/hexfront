// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtStep } from "../public/rt.js";
import { simUnit } from "../public/sim.js";
import { TAC } from "../public/tactics.js";

// A tank with the standard strategy goes with the soldiers of its wave (new "Classic", Bene 31.12.2026).
const world = () => { const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] }); rtStep(b, []); b.units = []; b.oil = [1e7, 1e7]; b.hz.own.fill(0); b.hz.kn[0].fill(0); for (const p of b.posts) p.own = 0; return b; }; // (all is taken already: nothing to turn aside for)
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, team: 0, x: 1500, y: 1800, ...o }, 0); u.hp = u.mh = 1e6; b.units.push(u); return u; };
const play = (b, s, each) => { for (let i = 0; i < s * 60; i++) { b.oil = [1e7, 1e7]; rtStep(b, []); each?.(); } };

describe("tank escort", () => {
  it("a tank of a wave never drives ahead of its front man, and still comes along", () => {
    const b = world(), t = mk(b, { t: "kol" }), s = mk(b, { t: "sol", w: "ak", y: 2200 }); t.wv = s.wv = 1;
    play(b, 3); let worst = -1e9; play(b, 25, () => { worst = Math.max(worst, t.x - s.x); });
    expect(worst).toBeLessThan(0); // behind him all the time
    expect(t.x).toBeGreaterThan(1500 + 2000); // but not left standing
    expect(s.x - t.x).toBeLessThan(700); // and close behind
  });
  it("ordered alone, or with the order to attack, it drives ahead as before", () => {
    for (const set of [(t, s) => { s.wv = 1; }, (t, s) => { t.wv = s.wv = 1; t.tac = TAC.ATT; }, (t, s) => { t.wv = 1; s.wv = 2; }]) {
      const b = world(), t = mk(b, { t: "kol" }), s = mk(b, { t: "sol", w: "ak", y: 2200 }); set(t, s);
      play(b, 20);
      expect(t.x).toBeGreaterThan(s.x + 100);
    }
  });
  it("when its soldiers are dead it drives on", () => {
    const b = world(), t = mk(b, { t: "kol" }), s = mk(b, { t: "sol", w: "ak", y: 2200 }); t.wv = s.wv = 1;
    play(b, 8); s.hp = 0; play(b, 2); const x = t.x; play(b, 10);
    expect(t.x - x).toBeGreaterThan(1200);
  });
  it("soldiers that stay put under another order hold nobody back", () => {
    const b = world(), t = mk(b, { t: "kol" }), s = mk(b, { t: "sol", w: "ak", y: 2200 }); t.wv = s.wv = 1; s.tac = TAC.HOLD; s.hat = 1e9;
    play(b, 10);
    expect(t.x).toBeGreaterThan(1500 + 1000);
  });
});
