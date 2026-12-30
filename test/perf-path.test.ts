// Speed of the town paths (V551): the faster fields and the typed A* give exactly the old ways; the searches of the defence mode are staggered, deterministically.
import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
// @ts-ignore
import * as rt from "../public/rt.js";
// @ts-ignore
import * as city from "../public/city.js";
// @ts-ignore
import { simUnit, TACT } from "../public/sim.js";
// @ts-ignore
import { TAC } from "../public/tactics.js";
// @ts-ignore
import { pathDigest } from "./perf-path-lib.mjs";

/** 30 defenders against 30 attackers in the town; every 120 ticks a house falls. Returns the hash of all positions and the most searches seen in one tick. */
function defence(seed: number, ticks: number) {
  const b = rt.createRt(seed, { city: true }); b.oil = [1e9, 1e9];
  let s = 4242; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const keys = ["ak", "ak", "uzi", "gl", "jav", "snp", "kol", "btr"];
  for (let team = 0; team < 2; team++) for (let i = 0; i < 30; i++) {
    const half = team === 0 ? [0.22, 0.46] : [0.54, 0.78];
    const u = simUnit(b, { id: b.nid++, ...rt.spawnOf(keys[Math.floor(rnd() * keys.length)]), team, x: rt.RT.w * (half[0] + rnd() * (half[1] - half[0])), y: 300 + rnd() * (rt.RT.h - 600) }, 0);
    u.born = b.tick; if (team === 1) u.tac = TAC.DEF; b.units.push(u);
  }
  const h = createHash("sha1"); let most = 0;
  for (let i = 0; i < ticks; i++) {
    if (i > 0 && i % 120 === 0) { const alive = b.city.filter((c: any) => !c.dead); const c = alive[Math.floor(rnd() * alive.length)]; city.cityBlast(b, c.x, c.y, 5, 1e9, []); }
    rt.rtStep(b, []); b.over = false;
    if (b.pq?.t === b.tick) most = Math.max(most, b.pq.n);
    if (i % 60 === 0) h.update(JSON.stringify(b.units.map((u: any) => [u.id, Math.round(u.x * 1000), Math.round(u.y * 1000), Math.round(u.hp * 10)])));
  }
  return { hash: h.digest("hex").slice(0, 16), most, searches: most };
}

describe("town paths: speed-up without a change of the ways", () => {
  it("finds exactly the ways of the code before the speed-up (digest from V550: heap fields, Map A*)", () => {
    expect(pathDigest(rt, city)).toEqual({ digest: "eb13951a6d70bbe5", ways: 346, nulls: 254 });
  });
});

describe("defence mode: staggered path searches", () => {
  it("never starts more than TACT.pathPerTick searches in one tick", () => {
    expect(TACT.pathPerTick).toBeGreaterThan(0);
    const r = defence(5, 700);
    expect(r.most).toBeGreaterThan(0);
    expect(r.most).toBeLessThanOrEqual(TACT.pathPerTick);
  }, 60_000); // a long simulation: over the 5 s default on a busy machine
  it("is deterministic: two independent runs with the same seed give the same hash", () => {
    expect(defence(5, 700).hash).toBe(defence(5, 700).hash);
  }, 60_000);
});
