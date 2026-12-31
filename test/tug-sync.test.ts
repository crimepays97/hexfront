// @ts-nocheck - plain JS modules; the states are read field by field
// Two browsers, one "Tauziehen" match: late orders, rebuilds in pieces and kept copies must end in the same check sums (docs/packages/tauziehen-pvp.md, P1).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createSession, copyState, MAX_STEPS } from "../public/rt-session.js";
// @ts-ignore
import * as rules from "../public/rt.js";
// @ts-ignore
import { mulberry32 } from "../public/sim.js";
// @ts-ignore
import { tugSum, SUM_TICKS } from "../public/tug-sum.js";
// @ts-ignore
import { newTugMatch } from "../public/tug-match.js";
// @ts-ignore
import { TUG_LOADOUT } from "../public/tug-cards.js";

const { createRt, rtAdvance, rtEntry } = rules as any;
const LOADOUTS = [TUG_LOADOUT, TUG_LOADOUT];
const START = 10_000, LEAD = 3;
const msOf = (tick: number) => START + (tick * 1000) / 60;
const state = (seed: number, over: any = {}) => ({ ph: "play", seat: 0, seed, startAt: START, now: START, log: [], names: ["a", "b"], bots: [false, false], online: [true, true], winner: null, endTick: 0, tug: { v2: false, loadouts: LOADOUTS }, ...over });

/** The log of a match of two computers, as the server would have stamped it. */
function serverLog(seed: number, ticks: number) {
  const M = newTugMatch({ seed, loadouts: LOADOUTS, bot: [0, 1] });
  while (M.b.tick < ticks && !M.b.over) M.f.step(M.f, []);
  return { log: M.b.log.filter((e: any) => e.tick < ticks) as any[], played: M.b as any };
}
const reference = (seed: number, log: any[], ticks: number) => {
  const b = createRt(seed, { tug: { loadouts: LOADOUTS } });
  b.log = log.map((e) => ({ ...e }));
  rtAdvance(b, ticks);
  return b;
};
/** A browser: the orders reach it `min`..`min + spread` ticks after the server stamped them, in the order of the server. */
function client(seed: number, log: any[], dice: number, min: number, spread: number) {
  let now = START;
  const s = createSession(() => now), rnd = mulberry32(dice), queue: { at: number; e: any }[] = [];
  let at = 0;
  for (const e of log) { at = Math.max(at, e.tick - LEAD + min + Math.floor(rnd() * spread)); queue.push({ at, e }); }
  s.setState(state(seed));
  const c = {
    s, late: 0, most: 0, spawns: [] as number[],
    step() {
      s.catchUp(); // a rebuild only sets the state back
      const before = s.b.tick, ev: any[] = [];
      s.advance(ev);
      c.most = Math.max(c.most, s.b.tick - before);
      for (const x of ev) if (x.k === "spawn") c.spawns.push(x.u.id);
    },
    /** Runs the server clock to `end`, then tells the browser that the match is over there. */
    run(end: number) {
      for (let tick = 0; tick < end; tick += 6) {
        now = msOf(tick);
        while (queue.length && queue[0].at <= tick) { const { e } = queue.shift()!; if (e.tick < s.b.tick) c.late++; s.push(e); }
        c.step();
      }
      for (const { e } of queue) if (e.tick < s.b.tick) c.late++;
      queue.length = 0;
      s.setState(state(seed, { ph: "over", endTick: end - 1, log }));
      for (let i = 0; i < 1000 && (s.late !== null || s.b.tick < end) && !s.b.over; i++) c.step();
    },
  };
  return c;
}

describe("Tauziehen: two browsers stay the same", () => {
  it("10 matches, each with at least 20 late orders: no different sum, never more than MAX_STEPS in one call", () => {
    const END = 12_000;
    let ignites = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const { log, played } = serverLog(seed, END);
      const ref = reference(seed, log, END);
      expect(tugSum(ref)).toBe(tugSum(played)); // built online == built offline
      expect(ref.sums.length).toBe(Math.floor(ref.tick / SUM_TICKS));
      ignites += log.filter((e) => e.a.type === "ignite").length;
      for (const c of [client(seed, log, seed, 20, 60), client(seed, log, seed + 100, 40, 240)]) {
        c.run(END);
        expect(c.late).toBeGreaterThanOrEqual(20);
        expect(c.s.resyncs).toBeGreaterThan(0);
        expect(c.most).toBeLessThanOrEqual(MAX_STEPS);
        expect(c.s.b.tick).toBe(ref.tick);
        expect(c.s.b.sums).toEqual(ref.sums);
        expect(tugSum(c.s.b)).toBe(tugSum(ref));
      }
    }
    expect(ignites).toBeGreaterThan(0); // trench orders were among them
  }, 180_000);

  it("a tampered state is seen, resync builds it again from the log in pieces", () => {
    const { log } = serverLog(3, 3000), ref = reference(3, log, 4800);
    const c = client(3, log, 1, 0, 1);
    c.run(2400);
    c.s.b.money[0] += 0.1;
    c.s.setState(state(3, { ph: "over", endTick: 4799, log }));
    for (let i = 0; i < 100 && c.s.b.tick < 4800; i++) c.step();
    expect(c.s.b.sums.map((x: any) => x.hash)).not.toEqual(ref.sums.map((x: any) => x.hash));
    const old = c.s.b;
    c.s.resync();
    expect([c.s.b !== old, c.s.b.tick]).toEqual([true, 0]);
    for (let i = 0; i < 100 && c.s.b.tick < 4800; i++) c.step();
    expect(c.most).toBeLessThanOrEqual(MAX_STEPS);
    expect(c.s.b.sums).toEqual(ref.sums);
    // one hit point more is enough
    const sum = tugSum(c.s.b);
    c.s.b.units[0].hp += 1;
    expect(tugSum(c.s.b)).not.toBe(sum);
  }, 60_000);

  it("events of ticks already shown are not sent a second time after a rebuild", () => {
    const { log } = serverLog(4, 6000), c = client(4, log, 1, 0, 1);
    c.run(6000);
    const seen = c.spawns.length;
    expect(seen).toBeGreaterThan(0);
    c.s.resync();
    for (let i = 0; i < 100 && c.s.b.tick < 6000; i++) c.step();
    expect(c.spawns.length).toBe(seen);
  }, 60_000);

  it("a kept copy (copyState) goes on like the original", () => {
    const { log } = serverLog(5, 4000), a = reference(5, log, 1500);
    const b = copyState(a);
    b.rng = mulberry32(0); b.rng.set(a.rng.get()); b.log = a.log.map((e: any) => ({ ...e }));
    rtAdvance(a, 4000); rtAdvance(b, 4000);
    expect(b.sums).toEqual(a.sums);
    expect(tugSum(b)).toBe(tugSum(reference(5, log, 4000)));
  });

  it("an order older than every kept copy, and an ignite that arrives after the end: rebuilt from tick 0 in pieces", () => {
    // one side orders, the other does nothing: the match ends by itself after more than 7200 ticks
    const log = [0, 1, 2, 3, 4].map((i) => rtEntry(100 + i * 600, 0, { type: "queue", key: "ak", d: 1 }));
    const end = reference(6, log, 100_000);
    expect([end.over, end.tick > 7500]).toEqual([true, true]);
    const c = client(6, log, 1, 0, 1);
    c.run(end.tick);
    expect([c.s.b.over, c.s.b.winner]).toEqual([true, 0]);
    // a trench order for a tick long before the oldest copy (SNAP * KEEP = 7200 ticks), arriving when this browser already saw the end
    const ignite = rtEntry(end.tick - 7400, 1, { type: "ignite" });
    const full = [...log, ignite].sort((x, y) => x.tick - y.tick), ref = reference(6, full, 100_000);
    c.s.push(ignite);
    c.s.catchUp();
    expect([c.s.b.tick, c.s.b.over]).toEqual([0, false]);
    c.s.setState(state(6, { ph: "over", endTick: ref.tick - 1, log: full }));
    for (let i = 0; i < 1000 && !c.s.b.over; i++) c.step();
    expect(c.most).toBeLessThanOrEqual(MAX_STEPS);
    expect([c.s.b.over, c.s.b.winner, c.s.b.tick]).toEqual([true, ref.winner, ref.tick]);
    expect(tugSum(c.s.b)).toBe(tugSum(ref));
    expect(c.s.b.sums).toEqual(ref.sums);
  }, 60_000);
});
