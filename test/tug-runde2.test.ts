// Tauziehen round 2, written from the order (docs/packages/tauziehen-masse.md), not from the builder's code.
import { createHash } from "node:crypto";
import { describe, expect, it, onTestFinished } from "vitest";
// @ts-ignore plain JS modules
import * as rules from "../public/rt.js";
// @ts-ignore
import { SHOT_ALT } from "../public/sim.js";
// @ts-ignore
import { TUG, TUG_LOADOUT, TUG_TIER } from "../public/tug-cards.js";

const { createRt, rtAdvance, rtApply, rtEntry, rtStep, rtValid } = rules as any;
const make = (seed = 1) => createRt(seed, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT] } });
const rich = (b: any, m = 1e7) => { b.money = [m, m]; return b; };
const act = (b: any, team: number, a: any) => rtApply(b, team, a);
const ok = (b: any, team: number, a: any) => expect(act(b, team, a), JSON.stringify(a)).toBe(null);
const allTiers = (b: any, team: number) => { while (b.tug.tier[team] < 4) ok(b, team, { type: "tierup" }); };
const run = (b: any, secs: number, ev: any[] = []) => rtAdvance(b, b.tick + Math.round(secs * 60), ev);
const card = (tier: number) => TUG_LOADOUT.find((k: string) => TUG_TIER[k] === tier) as string;
/** what flows to a side in `secs` seconds (no orders, so nothing is spent) */
const earned = (b: any, team: number, secs = 60) => { const m = b.money[team]; run(b, secs); return b.money[team] - m; };

describe("Runde 2: no limit on the order or the field", () => {
  it("1000 orders of every card of the loadout are all taken and each is paid", () => {
    const b = rich(make());
    allTiers(b, 0);
    let spent = 0;
    const m = b.money[0];
    for (const key of TUG_LOADOUT) {
      ok(b, 0, { type: "queue", key, d: 1, n: 1000 });
      expect(b.queue[0][key], key).toBe(1000);
      spent += 1000 * TUG.price[TUG_TIER[key]];
    }
    expect(m - b.money[0]).toBeCloseTo(spent, 4);
  });
  it("cancelling very many gives back 30 % to the cent, also one click at a time", () => {
    const b = rich(make());
    allTiers(b, 0);
    for (const tier of [1, 2, 3, 4]) {
      const key = card(tier), price = TUG.price[tier], m = b.money[0];
      ok(b, 0, { type: "queue", key, d: 1, n: 1000 });
      ok(b, 0, { type: "queue", key, d: -1, n: 400 });
      for (let i = 0; i < 600; i++) ok(b, 0, { type: "queue", key, d: -1 });
      expect(m - b.money[0], key).toBeCloseTo(1000 * price * 0.7, 4);
      expect(b.queue[0][key] ?? 0).toBe(0);
      expect(act(b, 0, { type: "queue", key, d: -1 })).toBe("none");
    }
  });
  it("a big click stops at the money: no debt, and the order holds exactly what was paid", () => {
    const b = make(), price = TUG.price[1], key = card(1);
    b.money[0] = 37 * price + price - 0.1;
    act(b, 0, { type: "queue", key, d: 1, n: 1000 });
    expect(b.queue[0][key]).toBe(37);
    expect(b.money[0]).toBeCloseTo(price - 0.1, 5);
  });
  it("the order travels over the net (rtValid / rtEntry), workerup too", () => {
    expect(rtValid({ type: "queue", key: "ak", d: 1, n: 1000 })).toBe(true);
    expect(rtEntry(1, 0, { type: "queue", key: "ak", d: -1, n: 500 }).a ?? rtEntry(1, 0, { type: "queue", key: "ak", d: -1, n: 500 })).toBeTruthy();
    expect(JSON.stringify(rtEntry(1, 1, { type: "workerup", junk: 1 }))).toContain('"workerup"');
  });
  it("300 units of one side stand on the field at once, none dropped", () => {
    const b = rich(make());
    for (const h of b.units) h.hp = h.mh = 1e9;
    ok(b, 0, { type: "queue", key: "ak", d: 1, n: 300 });
    run(b, 27);
    expect(b.st.spawned[0].ak).toBe(300);
    expect(b.units.filter((u: any) => u.card === "ak" && !u.dead).length).toBe(300);
  }, 120_000);
});

describe("Runde 2: tier 3 and 4 are dearer than before (round 1: 50 and 150, every tier-up 50; the first tier-up stays)", () => {
  it("unit prices and tier-ups", () => {
    expect(TUG.price[3]).toBeGreaterThan(50);
    expect(TUG.price[4]).toBeGreaterThan(150);
    expect(TUG.price[1]).toBeGreaterThan(10); // "all units a bit dearer"
    expect(TUG.price[2]).toBeGreaterThan(30);
    const b = rich(make());
    const paid = [0, 1, 2].map(() => { const m = b.money[0]; ok(b, 0, { type: "tierup" }); return m - b.money[0]; });
    expect(paid[0]).toBeGreaterThanOrEqual(50); // the order raises unit prices, the first tier-up stays
    expect(paid[1]).toBeGreaterThan(paid[0]);
    expect(paid[2]).toBeGreaterThan(paid[1]);
    expect(act(b, 0, { type: "tierup" })).toBe("top");
  });
});

describe("Runde 2: workers", () => {
  it("at most 6, and levelling does not make room for a seventh", () => {
    const b = rich(make());
    for (let i = 0; i < 6; i++) ok(b, 0, { type: "worker" });
    expect(act(b, 0, { type: "worker" })).toBe("workers");
    allTiers(b, 0);
    for (let i = 0; i < 18; i++) ok(b, 0, { type: "workerup" });
    expect(act(b, 0, { type: "worker" })).toBe("workers");
    expect([b.workers[0], b.tug.wl[0]]).toEqual([6, [4, 4, 4, 4, 4, 4]]);
  });
  it("one click levels one worker; each level doubles what that worker brings (measured in flowing money)", () => {
    const b = rich(make());
    for (const h of b.units) h.hp = h.mh = 1e9;
    const base = earned(b, 0, 60);
    ok(b, 0, { type: "worker" });
    const one = [earned(b, 0, 60) - base];
    for (let lv = 2; lv <= 4; lv++) {
      ok(b, 0, { type: "tierup" });
      ok(b, 0, { type: "workerup" });
      one.push(earned(b, 0, 60) - base);
    }
    expect(one[0]).toBeGreaterThan(0);
    for (let i = 1; i < 4; i++) expect(one[i] / one[i - 1], `level ${i + 1}`).toBeCloseTo(2, 5);
    ok(b, 0, { type: "worker" }); // a new worker starts at level 1
    expect(earned(b, 0, 60) - base).toBeCloseTo(one[3] + one[0], 4);
    ok(b, 0, { type: "worker" });
    const before = [...b.tug.wl[0]];
    ok(b, 0, { type: "workerup" });
    const changed = b.tug.wl[0].filter((v: number, i: number) => v !== before[i]);
    expect(changed.length).toBe(1);
    expect(b.money[1] - make().money[1]).not.toBeNaN();
    expect(b.tug.wl[1]).toEqual([]);
  });
  it("a worker's level never passes the unlocked tier; refused clicks cost nothing", () => {
    const b = rich(make());
    expect(act(b, 0, { type: "workerup" })).toBe("noworker");
    ok(b, 0, { type: "worker" });
    for (let tier = 1; tier <= 4; tier++) {
      if (tier > 1) { ok(b, 0, { type: "tierup" }); ok(b, 0, { type: "workerup" }); }
      const m = b.money[0];
      expect(act(b, 0, { type: "workerup" })).toBe("level");
      expect([b.tug.wl[0][0], b.money[0]]).toEqual([tier, m]);
    }
  });
  it("no money, no level; workerup does nothing outside Tauziehen", () => {
    const b = make();
    b.money = [TUG.workerPrice + TUG.tierPrice[2], 0];
    ok(b, 0, { type: "worker" });
    ok(b, 0, { type: "tierup" });
    expect(act(b, 0, { type: "workerup" })).toBe("money");
    expect(b.tug.wl[0]).toEqual([1]);
    const e = createRt(1);
    expect(act(e, 0, { type: "workerup" })).toBe("bad");
  });
});
