// Tauziehen: the points of a kill follow the price of the unit and the place where it fell (new rules; shown only).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, rtAdvance, rtSchedule } from "../public/rt.js";
// @ts-ignore
import { tugPrice } from "../public/tug.js";
// @ts-ignore
import { TUG, TUG_LOADOUT } from "../public/tug-cards.js";

type Any = any;
const make = (v2 = true): Any => createRt(1, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2, event: null } });
/** Lets `n` men of side `team` fall at `way(b)` from the shooter's own end, in one tick; returns their death events. */
function fall(b: Any, team: number, way: (w: number) => number, n = 1, key = "ak") {
  b.money = [1e6, 1e6];
  b.tug.tier = [4, 4]; // or the order of a higher tier is refused and the wait below never ends
  rtSchedule(b, team, { type: "queue", key, d: 1, n: 10 });
  const men = () => b.units.filter((u: Any) => u.team === team && u.card === key && !u.dead);
  while (men().length < n) rtAdvance(b, b.tick + 1);
  const victims = men().slice(0, n);
  for (const u of victims) { u.x = team ? way(b.w) : b.w - way(b.w); b.tug.hits.push([u.id, 1e9, "mine0"]); }
  const ev: Any[] = [];
  rtAdvance(b, b.tick + 1, ev);
  return ev.filter((e) => e.k === "death" && victims.includes(e.u));
}
const near = (w: number) => w - TUG.stop;

describe("the points of a kill", () => {
  it("follows the price of the unit, one rifleman about 100", () => {
    for (const key of ["ak", "uzi"]) {
      const b = make(), [e] = fall(b, 1, () => 1000, 1, key);
      expect(e.kill.pts).toBe(Math.round((tugPrice(b, key) * 4) / 10) * 10);
      expect(e.kill.pts).toBeGreaterThanOrEqual(70);
      expect(e.kill.pts).toBeLessThanOrEqual(140);
    }
    const cheap = fall(make(), 1, () => 1000)[0].kill.pts, dear = fall(make(), 1, () => 1000, 1, "kol")[0].kill.pts;
    expect(dear).toBeGreaterThan(cheap * 5);
  });
  it("multiplies from the middle up to 3 before the enemy house, the same for both sides", () => {
    for (const team of [0, 1]) {
      const at = (way: (w: number) => number) => {
        const b = make(), [e] = fall(b, 1 - team, way, 1, "kol");
        expect(e.kill.team).toBe(team);
        expect(b.tug.score[team]).toBe(e.kill.pts);
        expect(b.tug.score[1 - team]).toBe(0);
        expect(e.kill.pts % 10).toBe(0);
        return { mult: e.kill.mult, pts: e.kill.pts, worth: b.tug.lost[1 - team] };
      };
      const own = at(() => 1000), mid = at((w) => w / 2), half = at((w) => (w / 2 + near(w)) / 2), end = at(near), past = at((w) => w - 20);
      expect([own.mult, mid.mult, half.mult, end.mult, past.mult]).toEqual([1, 1, 2, 3, 3]);
      for (const k of [own, mid, half, end]) expect(k.pts).toBe(Math.round((k.worth * 4 * k.mult) / 10) * 10);
    }
  });
  it("Serie vervielfacht die neuen Punkte wie vorher", () => {
    const b = make(), ev = fall(b, 1, () => 1000, 6);
    expect(b.tug.combo[0].n).toBe(6);
    expect(b.tug.score[0]).toBe(ev.reduce((s: number, e: Any) => s + e.kill.pts, 0));
    // as before: 1 + combo stage, so the first four count once and the 5th and 6th of the run twice
    expect(ev.map((e: Any) => e.kill.series)).toEqual([1, 1, 1, 1, 2, 2]);
    const one = ev[0].kill.pts;
    expect(ev.map((e: Any) => e.kill.pts)).toEqual([1, 1, 1, 1, 2, 2].map((s) => s * one));
    const [next] = fall(b, 1, () => 1000); // the run goes on in a later tick
    expect([next.kill.series, next.kill.pts]).toEqual([2, 2 * one]);
    rtAdvance(b, b.tug.combo[0].last + 3 * 60 + 1); // the run has ended
    expect(fall(b, 1, () => 1000)[0].kill.series).toBe(1);
  });
  it("leaves the old rules without points", () => {
    const b = make(false), [e] = fall(b, 1, () => 1000);
    expect(b.tug.score).toBeUndefined();
    expect(e.kill).toBeUndefined();
  });
});
