// The crate in the middle, saved deliveries and the assault (new rules of "Tauziehen", docs/packages/tauziehen-wiederspielwert.md).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import * as rules from "../public/rt.js";
// @ts-ignore
import { TUG, TUG_LOADOUT } from "../public/tug-cards.js";
// @ts-ignore
import { tugCheck, tugDue, tugSummary } from "../public/tug.js";
// @ts-ignore
import { tugSum } from "../public/tug-sum.js";
// @ts-ignore
import { tugBot } from "../public/tug-bot.js";
// @ts-ignore
import { statsFor, mulberry32 } from "../public/sim.js";

const { createRt, rtAdvance, rtApply, rtEntry, rtPreview } = rules as any;
const C = TUG.v2.crate, R = TUG.v2.rush;
const make = (v2 = true, seed = 5) => {
  const b = createRt(seed, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2, event: null } });
  b.money = [1000, 1000];
  return b;
};
const run = (b: any, ticks: number) => rtAdvance(b, b.tick + ticks);
const units = (b: any, team: number) => b.units.filter((u: any) => !u.dead && u.born !== undefined && u.team === team);
const ok = (b: any, team: number, a: any) => expect(rtApply(b, team, a), JSON.stringify(a)).toBe(null);
/** Keeps a man of `team` unhurt at the crate (moved back after every tick). */
const hold = (b: any, teams: number[], ticks: number) => {
  for (let i = 0; i < ticks; i++) {
    for (const u of b.units) if (u.probe !== undefined) Object.assign(u, { x: teams.includes(u.probe) ? (b.tug.crate?.x ?? u.x) : u.probe ? b.w - 500 : 500, y: b.tug.crate?.y ?? u.y, hp: u.mh });
    run(b, 1);
  }
};
/** One rifleman per side, marked as probe. */
const probes = (b: any) => {
  ok(b, 0, { type: "queue", key: "ak", d: 1 });
  ok(b, 1, { type: "queue", key: "ak", d: 1 });
  run(b, tugDue(b).rest + 40);
  for (const t of [0, 1]) units(b, t)[0].probe = t;
};
/** The match jumps to shortly before the first crate (no unit is on the way there). */
const toCrate = (b: any) => { b.tug.crateAt = b.tick + 1; hold(b, [], 2); };

describe("Tauziehen: the crate", () => {
  it("appears first at 2:00 in the middle, at the same place for the same seed, never under the old rules", () => {
    const b = make();
    run(b, C.first - 1);
    expect(b.tug.crate).toBe(null);
    run(b, 1);
    expect(b.tug.crate).toMatchObject({ x: b.w / 2, at: C.first, hold: [0, 0], by: null, takenAt: null });
    const c = make();
    run(c, C.first);
    expect(c.tug.crate).toEqual(b.tug.crate);
    const old = make(false);
    run(old, C.first + 60);
    expect([old.tug.crate, old.tug.hold, old.tug.meter]).toEqual([undefined, undefined, undefined]);
  });
  it("is taken after 6 s alone, rests while both stand there, gives the order once more, and the next one comes 90 s later", () => {
    const b = make();
    probes(b);
    toCrate(b);
    hold(b, [0], 100);
    const half = b.tug.crate.hold[0];
    expect(half).toBeCloseTo(100 / C.take, 6);
    hold(b, [0, 1], 100);
    expect(b.tug.crate.hold).toEqual([half, 0]);
    b.tug.out = [[], []];
    hold(b, [0], C.take - 100);
    expect(b.tug.crate).toMatchObject({ by: 0, takenAt: b.tick, prize: { en: "Free delivery" } });
    expect(tugSummary(b, 0).crates).toBe(1);
    const taken = b.tick;
    hold(b, [], C.stay);
    expect([b.tug.crate, b.tug.crateAt]).toEqual([null, taken + C.stay + C.again]);
  });
  it("pays 150 $ when nothing is ordered, and goes after 30 s without a winner", () => {
    const b = make();
    probes(b);
    toCrate(b);
    b.queue = [{}, {}];
    hold(b, [1], C.take - 1);
    const money = b.money[1];
    hold(b, [1], 1);
    expect(b.money[1] - money).toBeGreaterThanOrEqual(C.money);
    expect(b.tug.crate.prize).toEqual({ de: "150 $", en: "$150" });
    const c = make();
    run(c, C.first + C.life);
    expect([c.tug.crate, c.tug.crateAt]).toEqual([null, C.first + C.life + C.again]);
  });
});

describe("Tauziehen: saving deliveries", () => {
  const next = (b: any) => run(b, tugDue(b).rest);
  const waiting = (b: any) => b.tug.out[0].length + units(b, 0).length;
  it("saves two deliveries, the third sends all three and ends it", () => {
    const b = make();
    ok(b, 0, { type: "queue", key: "ak", d: 1 });
    ok(b, 0, { type: "hold", on: true });
    expect(tugCheck(b, 0, { type: "hold", on: true })).toBe("none");
    next(b); next(b);
    expect([b.tug.hold[0], waiting(b)]).toEqual([{ on: true, stored: 2 }, 0]);
    next(b);
    expect(b.tug.hold[0]).toEqual({ on: false, stored: 0 });
    run(b, 1);
    expect(waiting(b)).toBe(3);
    expect(tugSummary(b, 0)).toMatchObject({ holds: 1, bought: 1 });
  });
  it("off sends the saved ones at once; a preview leaves the match alone; old rules refuse it", () => {
    const b = make();
    ok(b, 0, { type: "queue", key: "ak", d: 1 });
    ok(b, 0, { type: "hold", on: true });
    next(b);
    const sum = tugSum(b);
    expect(rtPreview(b, 0, [{ type: "hold", on: false }]).tug.out[0]).toEqual(["ak"]);
    expect([tugSum(b), b.tug.out[0]]).toEqual([sum, []]);
    ok(b, 0, { type: "hold", on: false });
    expect([b.tug.out[0], b.tug.held[0], tugSum(b) !== sum]).toEqual([["ak"], [], true]);
    expect(tugCheck(make(false), 0, { type: "hold", on: true })).toBe("bad");
    expect(rtEntry(3, 0, { type: "hold", on: false, x: 1 }).a).toEqual({ type: "hold", on: false });
    expect(rtEntry(3, 0, { type: "hold", on: 1 })).toBe(null);
  });
});

describe("Tauziehen: the assault", () => {
  it("only with a full bar; for 8 s own men are 1.5 times as fast and shoot 1.5 times as often", () => {
    const b = make();
    probes(b);
    expect(tugCheck(b, 0, { type: "rush" })).toBe("cool");
    const [u] = units(b, 0), [e] = units(b, 1), slow = statsFor(b, u).s, other = statsFor(b, e).s;
    b.tug.meter = [1, 0];
    ok(b, 0, rtEntry(b.tick, 0, { type: "rush" }).a);
    expect([b.tug.meter[0], b.tug.rush[0]]).toEqual([0, b.tick + R.ticks]);
    expect(statsFor(b, u).s).toBeCloseTo(slow * 1.5, 6);
    expect(statsFor(b, e).s).toBe(other);
    u.cd = e.cd = 10;
    run(b, 1);
    expect((10 - u.cd) / (10 - e.cd)).toBeCloseTo(1.5, 6);
    run(b, R.ticks);
    expect(statsFor(b, u).s).toBe(slow);
    expect(tugSummary(b, 0).rushes).toBe(1);
  });
  it("kills fill the bar, a higher tier more", () => {
    const fill = (key: string) => {
      const b = make();
      b.tug.tier = [4, 4];
      b.money = [1e5, 1e5];
      b.tug.lo = [[key], [key]];
      ok(b, 1, { type: "queue", key, d: 1 });
      run(b, tugDue(b).rest + 40);
      const [e] = units(b, 1);
      e.hp = 1;
      b.tug.hits.push([e.id, 1e9, "trench0"]);
      run(b, 1);
      expect(tugSummary(b, 0).kills).toBe(1);
      return b.tug.meter[0];
    };
    expect(fill("ak")).toBeCloseTo(1 / R.full, 6);
    expect(fill("kol")).toBeGreaterThan(fill("ak"));
  });
});

describe("Tauziehen: the computer with the new orders", () => {
  it("saves in a lull, sends when pressed, calls the assault in a fight, and only asks for what is allowed", () => {
    const b = make();
    for (let i = 0; i < 10; i++) ok(b, 0, { type: "queue", key: "ak", d: 1 });
    const bot = () => tugBot(b, 0, mulberry32(1)).filter((a: any) => a.type === "hold" || a.type === "rush");
    expect(bot()).toEqual([{ type: "hold", on: true }]);
    ok(b, 0, { type: "hold", on: true });
    b.units.push(...Array.from({ length: 6 }, (_, i) => ({ id: 900 + i, team: 1, t: "sol", w: "ak", card: "ak", born: 0, x: TUG.hqX + 400, y: 1100, dead: false })));
    b.tug.meter = [1, 0];
    const asked = bot();
    expect(asked).toEqual([{ type: "hold", on: false }, { type: "rush" }]);
    for (const a of asked) ok(b, 0, a);
  });
});
