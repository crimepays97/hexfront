// @ts-nocheck
// New "Classic" (Bene 27.12.2026): splash is always exactly half of the direct hit, for every weapon.
import { describe, expect, it } from "vitest";
import { createRt } from "../public/rt.js";

import { simUnit, splash, SPLASH, stepBattle, STRIKE, BMB } from "../public/sim.js";

const world = (alt = true) => { const b = createRt(5, { probe: alt, alt, houses: false, factions: ["aegis", "aegis"] }); b.units = []; b.stat = {}; return b; };
let id = 900;
const put = (b, x, y, team = 1) => { const u = simUnit(b, { id: id++, t: "mor", team, x, y }, 999); u.hp = u.mh = 1e6; b.units.push(u); return u; }; // an emplacement: no armour, stands still
const lost = (u) => 1e6 - u.hp;
const run = (b, secs) => { for (let i = 0; i < secs * 60; i++) stepBattle(b, []); };
const X = 5000, Y = 1000;

describe("splash is half of the direct hit", () => {
  const cases = {
    grenade: [45, (b) => (b.nades = [{ x0: X, y0: Y, x1: X, y1: Y, t: 0, T: 0, dm: 45, core: 60, blast: 150, edge: 0.6, team: 0, src: -9 }])],
    mortar: [120, (b) => (b.shells = [{ x1: X, y1: Y, t: 0, T: 0, dm: 120, team: 0, src: -9 }])],
    volga: [1000, (b) => (b.rockets = [{ x1: X, y1: Y, t: 0, T: 0, dm: 1000, splash: 600, inner: 200, edge: 0.4, team: 0, src: -9 }])],
    babushka: [50, (b) => (b.rockets = [{ x1: X, y1: Y, t: 0, T: 0, dm: 50, splash: 100, team: 0, src: -9 }])],
    bomb: [BMB.dmg, (b) => (b.drops = [{ x0: X, y0: Y, x1: X, y1: Y, t: 0, T: 0, out: 1, team: 0, src: -9 }])],
    strike: [STRIKE.dmg, (b) => { b.bombs = [{ tick: b.tick, team: 0, x: X, y: Y }]; b.bomb = 0; }],
  };
  for (const [k, [d, shoot]] of Object.entries(cases)) it(k, () => {
    const b = world(), hit = put(b, X, Y), near = put(b, X + 45, Y), out = put(b, X + 900, Y);
    shoot(b); run(b, 0.1);
    expect(lost(hit)).toBeCloseTo(d); expect(lost(near)).toBeCloseTo(d * SPLASH); expect(lost(out)).toBe(0);
  });
  it("tank shells, and a shell that hits nobody directly", () => {
    const b = world(), hit = put(b, X, Y), near = put(b, X + 40, Y);
    splash(b, { team: 0, dm: 400, src: -9 }, X, Y, hit, null); expect(lost(near)).toBeCloseTo(200); expect(lost(hit)).toBe(0);
    splash(b, { team: 0, dm: 400, src: -9 }, X, Y, null, null); expect(lost(hit)).toBeCloseTo(200);
  });
  it("the older mode keeps its own shares", () => {
    const b = world(false), hit = put(b, X, Y), near = put(b, X + 40, Y);
    splash(b, { team: 0, dm: 400, src: -9 }, X, Y, hit, null); expect(lost(near)).toBeCloseTo(16);
  });
});
