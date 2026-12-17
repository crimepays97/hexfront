import { describe, it, expect } from "vitest";
// @ts-ignore
import { createSession, SAVE, DELAY_TICKS } from "../public/rt-session.js";

const mem = () => { let rec: any; return { get: async () => (rec ? structuredClone(rec) : undefined), put: async (r: any) => { rec = structuredClone(r); }, peek: () => rec }; };
const state = (log: any[] = []) => ({ ph: "play", seed: 7, seat: 0, names: ["a", "b"], bots: [false, false], online: [true, true], startAt: 0, now: 0, log, factions: ["krasny", "aegis"] });
const order = { tick: 100, team: 0, a: { type: "queue", key: "kol", d: 1 } };
const run = (s: any, to: number) => { while (s.b.tick < to) s.advance([]); };
const at = (tick: number) => ((tick + DELAY_TICKS) * 1000) / 60 + 1;
const view = (b: any) => JSON.stringify([b.tick, b.money, b.units.map((u: any) => [u.id, u.t, u.x, u.y, u.hp]), b.rng.get()]);

describe("saved state of the match", () => {
  const END = SAVE * 2 + 900;
  it("goes on from the last full minute after a reload and ends in the same state", async () => {
    const store = mem();
    let clock = at(END);
    const a = createSession(() => clock, store);
    a.setState({ ...state([order]), now: clock });
    await new Promise((r) => setTimeout(r, 0));
    run(a, END);
    expect(store.peek().tick).toBeGreaterThanOrEqual(SAVE * 2);
    const b = createSession(() => clock, store);
    b.setState({ ...state([order]), now: clock });
    expect(b.loading).toBeTruthy();
    expect(b.advance([])).toEqual([]);
    await new Promise((r) => setTimeout(r, 0));
    expect(b.loading).toBe(false);
    expect(b.b.tick).toBeGreaterThanOrEqual(SAVE * 2);
    run(b, END);
    expect(view(b.b)).toBe(view(a.b));
  });
  it("starts over when an action before the saved minute is new, or the match is another one", async () => {
    const store = mem();
    const clock = at(SAVE + 10);
    const a = createSession(() => clock, store);
    a.setState({ ...state(), now: clock });
    await new Promise((r) => setTimeout(r, 0));
    run(a, SAVE + 10);
    for (const st of [state([order]), { ...state(), seed: 8 }]) {
      const b = createSession(() => clock, store);
      b.setState({ ...st, now: clock });
      await new Promise((r) => setTimeout(r, 0));
      expect(b.b.tick).toBe(0);
    }
  });
});
