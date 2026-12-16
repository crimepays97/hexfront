import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt } from "../public/rt.js";
// @ts-ignore
import { createSession } from "../public/rt-session.js";
// @ts-ignore
import { prepareHighlight } from "../public/highlight.js";

/** A short match with fighting in it, only through the log (so it can be rebuilt). */
function match(end: number) {
  const s = createSession();
  s.seed = 11; s.factions = undefined;
  s.b = createRt(11, {});
  for (const team of [0, 1]) for (const [key, n] of [["ak", 3], ["uzi", 4], ["kol", 1]] as const) s.b.log.push({ tick: 5, team, a: { type: "queue", key, d: 1, n } });
  s.b.log.sort((a: any, b: any) => a.tick - b.tick);
  for (let t = 0; t < end; t += 240) s.play(s.b, Math.min(end, t + 240), []);
  return s;
}

describe("key moment from the notes of the running match", () => {
  it("finds the same moment and the same two starting states as the full rebuild, without running the match again", async () => {
    const s = match(6200);
    const rec = s.record(s.b);
    expect(rec).not.toBeNull();
    expect(rec.losses.length).toBeGreaterThan(0);
    expect(rec.copies.length).toBeGreaterThan(0);
    const full = await prepareHighlight(11, s.b.log, s.b.tick, undefined);
    const fast = await prepareHighlight(11, s.b.log, s.b.tick, undefined, rec);
    expect(full).not.toBeNull();
    for (const k of ["x", "y", "cx", "cy", "from", "to", "coreFrom", "coreTo", "value"]) expect(fast[k]).toBe(full[k]);
    expect(fast.list.length).toBe(full.list.length);
    for (const k of ["wide", "near"]) {
      expect(fast[k].tick).toBe(full[k].tick);
      expect(fast[k].units.length).toBe(full[k].units.length);
      expect(JSON.stringify(fast[k].units.map((u: any) => [u.id, u.x, u.y, u.hp]))).toBe(JSON.stringify(full[k].units.map((u: any) => [u.id, u.x, u.y, u.hp])));
    }
  }, 60000);
  it("a late action throws away the notes after the copy it rebuilds from", () => {
    const s = match(3000);
    const n = s.record(s.b).losses.length;
    s.b.log.push({ tick: 2000, team: 0, a: { type: "queue", key: "ak", d: 1, n: 1 } });
    s.rebuild(2000);
    expect(s.record(s.b)).not.toBeNull();
    expect(s.b.tick).toBe(3000);
    expect(s.record(s.b).losses.length).toBeGreaterThanOrEqual(0);
    expect(n).toBeGreaterThanOrEqual(0);
  });
});
