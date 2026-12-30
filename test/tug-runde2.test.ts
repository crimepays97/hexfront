// Tauziehen round 2, written from the order (docs/packages/tauziehen-masse.md), not from the builder's code.
import { createHash } from "node:crypto";
import { describe, expect, it, onTestFinished } from "vitest";
// @ts-ignore plain JS modules
import * as rules from "../public/rt.js";
// @ts-ignore
import { RANGE_ALT, SHOT_ALT } from "../public/sim.js";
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

/** Orders `n` of the first card for both sides and runs the delivery, looking at every tick. */
const deliver = (n: number) => {
  const b = rich(make(3));
  for (const h of b.units) h.hp = h.mh = 1e9;
  for (const t of [0, 1]) ok(b, t, { type: "queue", key: "ak", d: 1, n });
  const born: any[] = [];
  const outside: string[] = [];
  const see = (u: any, what: string) => { if (u.x < 0 || u.x > b.w || u.y < 0 || u.y > b.ch) outside.push(`${what} ${u.id} ${Math.round(u.x)}/${Math.round(u.y)}`); };
  while (b.tick < TUG.takt + 8 * 60) {
    const ev: any[] = [];
    rtStep(b, ev);
    for (const e of ev) if (e.k === "spawn") { born.push({ team: e.u.team, x: e.u.x, y: e.u.y }); see(e.u, "spawn"); }
    for (const u of b.units) if (!u.dead) see(u, "walk");
  }
  return { b, born, outside };
};

describe("Runde 2: the delivery spreads over the wider lane", () => {
  it("wider than the 500 of round 1", () => { expect(TUG.ch).toBeGreaterThan(500); });
  it("90 cards a side: all leave, across the width on both halves, both sides alike, nobody outside", () => {
    const { b, born, outside } = deliver(90);
    for (const team of [0, 1]) {
      const ys = born.filter((u) => u.team === team).map((u) => u.y);
      expect(ys.length).toBe(90);
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(500); // more than the whole old lane
      expect(ys.filter((y) => y < b.ch / 2).length).toBeGreaterThan(30);
      expect(ys.filter((y) => y > b.ch / 2).length).toBeGreaterThan(30);
    }
    const ys = (t: number) => born.filter((u) => u.team === t).map((u) => u.y).sort((p, q) => p - q);
    expect(ys(0)).toEqual(ys(1));
    expect(outside.slice(0, 3)).toEqual([]);
  }, 120_000);
  it("a very big order (900 cards a side, nothing limits it) still leaves no one outside the field", () => {
    const { born, outside } = deliver(900);
    expect(born.length).toBe(1800);
    expect(outside.slice(0, 3)).toEqual([]);
  }, 300_000);
});

describe("Runde 2: determinism and fairness", () => {
  const orders: any[] = [{ type: "tierup" }, { type: "worker" }, { type: "workerup" }, { type: "tierup" }, { type: "fort", key: "mg", x: 0, y: 0 },
    { type: "queue", key: "ak", d: 1, n: 12 }, { type: "queue", key: "rpg", d: 1, n: 4 }, { type: "queue", key: "rkt", d: 1, n: 2 }, { type: "queue", key: "kol", d: 1 }];
  const match = (seed: number, first: number, secs: number) => {
    const b = rich(make(seed), 3000);
    for (const a of orders) for (const t of [first, 1 - first]) ok(b, t, a);
    run(b, secs);
    return b;
  };
  const state = (b: any) => JSON.stringify([b.tick, b.money, b.winner, b.tug.lost, b.tug.wl, b.units.map((u: any) => [u.team, u.x, u.y, u.hp]).sort()]);
  it("twice the same match gives the same state", () => {
    expect(state(match(5, 0, 90))).toBe(state(match(5, 0, 90)));
  }, 120_000);
  it("which side's clicks come first makes no difference", () => {
    expect(state(match(5, 1, 90))).toBe(state(match(5, 0, 90)));
  }, 120_000);
  it("mirrored orders: over 8 seeds neither side destroys clearly more, neither wins them all", () => {
    const sum = [0, 0], wins = [0, 0];
    const late = TUG.overtime; TUG.overtime = 7 * 60 * 60; onTestFinished(() => { TUG.overtime = late; }); // short overtime: every seed ends by 8:40
    for (let seed = 1; seed <= 8; seed++) {
      const b = match(seed, 0, 525);
      expect(b.over).toBe(true);
      sum[0] += b.tug.lost[0]; sum[1] += b.tug.lost[1];
      if (b.winner !== null) wins[b.winner]++;
    }
    expect(Math.min(...sum) / Math.max(...sum), `lost ${sum} wins ${wins}`).toBeGreaterThan(0.85);
    expect(Math.abs(wins[0] - wins[1]), `wins ${wins}`).toBeLessThanOrEqual(4);
  }, 600_000);
});

// Reference values made with the code of feature/tauziehen 8dbab6bf: `git archive 8dbab6bf public` into an empty
// folder and this very scenario run there with node; the working tree gave the same three values (29.12.2026).
// 30.12.2026, all ranges tripled and shots three times as fast (both on purpose, Tauziehen apart): endless and classic have new values of
// this code; from here on they only show that these two modes did not change since then, no longer that they match 8dbab6bf.
describe("Runde 2: Endless and Classic compute as on 8dbab6bf", () => {
  const REF: [string, any, string][] = [
    ["endless", {}, "e7df5e622f0a027d839c33b0fd1c3e61bde6d955"],
    ["classic", { probe: true }, "e7df5e622f0a027d839c33b0fd1c3e61bde6d955"],
    ["classicAlt", { probe: true, alt: true }, "457ff729c4704fd448cffff85c31766e3d9f9ac7" /* V754: Bene's new map of the Classic */],
  ];
  it.each(REF)("%s", (name, opts, want) => {
    (rules as any).RT.fog = true; onTestFinished(() => { (rules as any).RT.fog = false; }); // the old code had fog; it is out of the game for now (nebel-aus.test.ts)
    const far = { ...RANGE_ALT }; for (const k in RANGE_ALT) (RANGE_ALT as any)[k] = 0; SHOT_ALT.all = SHOT_ALT.tank = SHOT_ALT.sniper = SHOT_ALT.lob = 1; onTestFinished(() => { Object.assign(RANGE_ALT, far); SHOT_ALT.tank = 1.5; SHOT_ALT.sniper = 1.25; SHOT_ALT.all = 2.5; SHOT_ALT.lob = 2; }); // nor did its units reach 250 farther (reichweite-alt.test.ts)
    const b = createRt(11, opts);
    delete b.hz.need; delete b.hz.bon; // nor did hospital and bazaar take longer than other houses (bonushaeuser.test.ts)
    b.money = [5e6, 5e6]; b.chips = [1e6, 1e6];
    for (const t of [0, 1]) {
      rtApply(b, t, { type: "worker" });
      for (const key of t ? ["kol", "ak", "ak", "gl"] : ["ak", "uzi", "uzi", "rpg"]) rtApply(b, t, { type: name === "classicAlt" ? "now" : "queue", key, d: 1 });
    }
    if (name === "classicAlt") for (const t of [0, 1]) rtApply(b, t, { type: "deploy", units: t ? { kol: 1, ak: 4 } : { ak: 5, uzi: 4 } });
    const h = createHash("sha1");
    for (let i = 1; i <= 150 * 60; i++) { rtStep(b, []); if (i % 600 === 0) h.update(JSON.stringify([b.money, b.workers, b.units.map((u: any) => [u.id, u.t, u.x, u.y, u.hp, !!u.dead])])); }
    expect(h.digest("hex")).toBe(want);
  }, 120_000);
});
