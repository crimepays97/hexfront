// @ts-nocheck - plain JS modules; the states are read field by field
// The fortifications of "Tauziehen" (public/tug-keep.js): buying, the fixed direction, what each work does, the wall breaker, the seal, two browsers.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply, rtEntry, rtValid } from "../public/rt.js";
import { tugCheck, tugRate } from "../public/tug.js";
import { statsFor, simUnit } from "../public/sim.js";
import { tugSum } from "../public/tug-sum.js";
import { TUG, TUG_LOADOUT } from "../public/tug-cards.js";
import { tugReport } from "../public/balance-tug.js";
import { tugRecord } from "../src/balance-tug";
import { newTugMatch } from "../public/tug-match.js";

const LO = [TUG_LOADOUT, TUG_LOADOUT];
const make = (v2 = true) => { const b = createRt(7, { tug: { loadouts: LO, v2, event: null } }); b.money = [1e6, 1e6]; b.tug.tier = [4, 4]; return b; };
const run = (b, ticks) => rtAdvance(b, b.tick + ticks, []);
const house = (b, t) => b.units.find((u) => u.id === b.tug.hq[t]);
/** Buys and finishes stages up to `level` in `dir`. */
const grow = (b, team, level, dir = "wall") => {
  for (let n = b.tug.keep[team].level + 1; n <= level; n++) {
    expect(rtApply(b, team, { type: "keep", ...(n === 2 ? { dir } : {}) })).toBeNull();
    run(b, TUG.keep.build + 1);
  }
};
/** An enemy of `team`'s house, `d` before it. */
const foe = (b, team, d, t = "plz", y = 0) => {
  const u = simUnit(b, { id: b.nid++, t, team: 1 - team, x: team === 0 ? TUG.hqX + d : b.w - TUG.hqX - d, y: TUG.ch / 2 + y, hpMax: 100000 }, 99);
  u.born = b.tick; u.card = "kol"; u.tac = 4; u.ht = 0; u.hat = 0; u.cd = 1e9;
  b.units.push(u);
  return u;
};

describe("Tauziehen fortifications", () => {
  it("does not exist without the new rules", () => {
    const b = make(false);
    expect(b.tug.keep).toBeUndefined();
    for (const type of ["keep", "breaker", "seal"]) expect(rtApply(b, 0, { type })).toBe("bad");
  });
  it("is bought stage by stage, the direction is chosen once, at stage 2", () => {
    const b = make();
    b.tug.tier = [1, 1];
    expect(tugCheck(b, 0, { type: "keep", dir: "wall" })).toBe("bad");
    const hp = house(b, 0).mh;
    expect(rtApply(b, 0, { type: "keep" })).toBeNull();
    expect(rtApply(b, 0, { type: "keep" })).toBe("building");
    expect(house(b, 0).mh).toBe(hp);
    run(b, TUG.keep.build);
    expect(b.tug.keep[0].level).toBe(1);
    expect(house(b, 0).mh).toBe(hp + TUG.keep.hp.base);
    expect(tugCheck(b, 0, { type: "keep" })).toBe("bad");
    expect(rtApply(b, 0, { type: "keep", dir: "guns" })).toBeNull();
    run(b, TUG.keep.build + 1);
    expect(tugCheck(b, 0, { type: "keep", dir: "wall" })).toBe("bad");
    expect(tugCheck(b, 0, { type: "keep" })).toBe("keeptier");
    b.tug.tier = [4, 4]; b.money[0] = 0;
    expect(tugCheck(b, 0, { type: "keep" })).toBe("money");
  });
  it("accepts the orders and passes the direction through", () => {
    expect(rtValid({ type: "keep", dir: "x" })).toBe(false);
    expect(rtEntry(1, 0, { type: "keep", dir: "spark", z: 1 }).a).toEqual({ type: "keep", dir: "spark" });
    for (const type of ["keep", "breaker", "seal"]) expect(rtEntry(1, 1, { type }).a).toEqual({ type });
  });
  it.each([0, 1])("guns of side %i: free emplacements that hit harder and farther", (t) => {
    const b = make();
    expect(rtApply(b, t, { type: "fort", key: "mg", x: 0, y: 0 })).toBeNull();
    const mg = () => b.units.find((u) => u.id === b.tug.forts[t].mg), d0 = statsFor(b, mg()).d;
    grow(b, t, 2, "guns");
    expect(Object.keys(b.tug.forts[t]).sort()).toEqual(["mg", "mor", "pak"]);
    expect(statsFor(b, mg()).d).toBeCloseTo(d0 * 1.6);
    grow(b, t, 3);
    expect(statsFor(b, mg()).r).toBe(1100);
    const u = foe(b, t, 800, "plz", 300), hp = u.hp;
    grow(b, t, 4);
    run(b, TUG.keep.salvo.every);
    expect(u.hp).toBeLessThan(hp);
  });
  it.each([0, 1])("wall of side %i: repair, towers and the seal", (t) => {
    const b = make();
    grow(b, t, 2);
    house(b, t).hp -= 1000; const low = house(b, t).hp;
    run(b, 600);
    expect(house(b, t).hp).toBeGreaterThan(low);
    grow(b, t, 3);
    const u = foe(b, t, 500), hp = u.hp;
    run(b, 60);
    expect(u.hp).toBeLessThanOrEqual(hp - TUG.keep.towers.dps * 2 * 0.5);
    expect(tugCheck(b, t, { type: "seal" })).toBe("noseal");
    grow(b, t, 4);
    expect(rtApply(b, t, { type: "seal" })).toBeNull();
    const full = house(b, t).hp;
    b.tug.hits.push([b.tug.hq[t], 500, "x"]);
    run(b, 1);
    expect(house(b, t).hp).toBe(full);
    expect(tugCheck(b, t, { type: "seal" })).toBe("sealcool");
  });
  it.each([0, 1])("spark of side %i: the mast slows, arc and coil strike, money flows", (t) => {
    const walk = (level) => {
      const b = make();
      if (level) grow(b, t, level, "spark");
      const u = foe(b, t, 900, "sol");
      u.w = "uzi"; u.card = "uzi"; u.tac = 0; u.hp = u.mh = 1e9;
      const x = u.x; run(b, 30);
      return Math.abs(u.x - x);
    };
    expect(walk(2)).toBeLessThan(walk(0) * 0.9);
    const b = make();
    grow(b, t, 2, "spark");
    const full = () => { const at = b.tick; b.tick = 1e7; const r = tugRate(b, t); b.tick = at; return r; }; // without the run-up of the start
    const rate = full();
    const u = foe(b, t, 700), hp = u.hp;
    grow(b, t, 3);
    expect(hp - u.hp).toBeGreaterThanOrEqual(TUG.keep.arc.damage);
    expect(full()).toBeCloseTo(rate + TUG.keep.pay * b.tug.pay[t]);
    grow(b, t, 4);
    expect(u.held).toBeGreaterThan(0);
  });
  it.each([0, 1])("side %i: the wall breaker needs an enemy house of stage 2, crosses the long lane, hits and stuns", (t) => {
    const b = make(), e = 1 - t;
    expect(rtApply(b, t, { type: "breaker" })).toBe("nokeep");
    grow(b, e, 2, "guns");
    expect(rtApply(b, t, { type: "breaker" })).toBeNull();
    expect(rtApply(b, t, { type: "breaker" })).toBe("ordered");
    const hp = house(b, e).hp;
    const get = () => b.units.find((u) => u.card === "brk");
    for (let i = 0; i < 100 && !get(); i++) run(b, 60);
    expect(get().team).toBe(t);
    b.units = b.units.filter((u) => u.card === "brk" || u.hq); // nothing in its way, no roof guns
    b.tug.forts = [{}, {}];
    let secs = 0;
    for (; secs < 200 && house(b, e).hp === hp; secs++) run(b, 60);
    expect(secs).toBeLessThan(100);
    expect(Math.abs(get().x - (e === 0 ? TUG.hqX : b.w - TUG.hqX))).toBeCloseTo(TUG.breaker.range, 0);
    expect(hp - house(b, e).hp).toBe(TUG.breaker.damage);
    expect(b.tug.keep[e].stun).toBeGreaterThan(b.tick - 60);
  });
  it("two browsers with the same orders end with the same sums", () => {
    const M = newTugMatch({ seed: 11, loadouts: LO, bot: [0, 1], v2: true });
    for (let i = 0; i < 2; i++) M.b.money[i] = 1500;
    M.b.tug.tier = [4, 4];
    while (M.b.tick < 7200 && !M.b.over) M.f.step(M.f, []);
    expect(M.b.log.some((e) => e.a.type === "keep")).toBe(true);
    const again = createRt(11, { tug: { loadouts: LO, v2: true } });
    again.money = [1500, 1500]; again.tug.tier = [4, 4];
    again.log = M.b.log.map((e) => ({ ...e }));
    for (let at = 500; at <= M.b.tick; at += 500) rtAdvance(again, at);
    rtAdvance(again, M.b.tick);
    expect(tugSum(again)).toBe(tugSum(M.b));
  }, 120_000);
  it("is part of the report of a match, which the server takes", () => {
    const orders = [{ type: "keep" }, { type: "keep", dir: "wall" }, { type: "breaker" }, { type: "seal" }].map((a, i) => ({ tick: 100 + i, team: 0, a }));
    const r = tugReport({ level: "easy", loadout: TUG_LOADOUT, orders, ticks: 6000, over: false, winner: null, v2: true });
    expect(r).toMatchObject({ units: { brk: [1, 102] }, build: { keep1: 100, keep2: 101, wall: 101 } });
    expect(tugRecord(r)).not.toBeNull();
  });
});

// the house has 100,000 hit points: every fixed number around it is scaled with 100/36
describe("Tauziehen: numbers of the fortifications", () => {
  it("health per stage, repair and the damage of the wall breaker", () => {
    expect(TUG.keep.hp).toEqual({ base: 8300, wall: [0, 0, 16700, 25000, 41700], guns: [0, 0, 0, 6100, 8300], spark: [0, 0, 0, 8300, 12500] });
    expect(TUG.keep.repair.rate).toEqual([0, 0, 83, 208, 208]);
    expect(TUG.breaker.damage).toBe(2800);
  });
});
