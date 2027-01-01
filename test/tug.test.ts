import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import * as rules from "../public/rt.js";
// @ts-ignore
import { TUG, TUG_LOADOUT, TUG_NEW, TUG_TIER, loadoutOk } from "../public/tug-cards.js";
// @ts-ignore
import { tugCheck, tugRate } from "../public/tug.js";
// @ts-ignore
import { newTugMatch } from "../public/tug-match.js";

const { createRt, rtAdvance, rtApply, rtPreview, rtSchedule, rtStep, rate, RT } = rules as any; // rt.d.ts only knows the old shape
const make = (seed = 1, a = TUG_LOADOUT, c = TUG_LOADOUT) => createRt(seed, { tug: { loadouts: [a, c] } });
const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
const rich = (b: any) => { b.money = [1e5, 1e5]; return b; };
const units = (b: any, team: number) => b.units.filter((u: any) => u.team === team && !u.dead && u.born !== undefined);
const house = (b: any, team: number) => b.units.find((u: any) => u.id === b.tug.hq[team]);
const men = (b: any, team: number, key: string) => units(b, team).filter((u: any) => u.card === key).length;
const order = (b: any, team: number, key: string, n = 1) => { for (let i = 0; i < n; i++) expect(rtApply(b, team, { type: "queue", key, d: 1 })).toBe(null); };
const full = (b: any, team: number) => { for (let t = b.tug.tier[team]; t < 4; t++) rtApply(b, team, { type: "tierup" }); };

describe("Tauziehen: setup and loadout", () => {
  it("a wide lane with two houses, nothing else", () => {
    const b = make();
    expect([b.w, b.ch, b.city.length]).toEqual([4000, 1400, 0]);
    expect(b.money).toEqual([72, 72]);
    expect(b.units.map((u: any) => [u.t, u.hp, u.mh, !!u.hq])).toEqual([["bun", 100_000, 100_000, true], ["bun", 100_000, 100_000, true]]);
  });
  it("the switch for the new rules is off unless the server sets it", () => {
    expect([make().tug.v2, createRt(1, { tug: { loadouts: [], v2: true } }).tug.v2]).toEqual([false, true]);
  });
  it("loadout: 11 different units, 5/3/2/1, 40 to choose from (three more only in the draft)", () => {
    expect(Object.keys(TUG_TIER).filter((k) => !TUG_NEW.includes(k)).length).toBe(40);
    expect(loadoutOk(TUG_LOADOUT)).toBe(true);
    expect(loadoutOk(TUG_LOADOUT.slice(1))).toBe(false);
    expect(loadoutOk(["uzi", ...TUG_LOADOUT.slice(1, 10), "uzi"])).toBe(false);
    expect(loadoutOk(["ak", "ak", ...TUG_LOADOUT.slice(2)])).toBe(false);
    expect(make(1, ["nix"]).tug.lo[0]).toEqual(TUG_LOADOUT);
  });
});

describe("Tauziehen: the new rules (tug.v2)", () => {
  const v2 = () => createRt(1, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2: true, event: null } });
  it("a long lane, the houses and the trenches at its ends", () => {
    const b = v2();
    expect([b.w, house(b, 0).x, house(b, 1).x]).toEqual([10400, TUG.hqX, 10400 - TUG.hqX]);
    expect(TUG.v2.trenchX[0] + TUG.v2.trenchX[1]).toBe(10400);
  });
  it("the first delivery comes after 5 s, then every 15 s, with much more money", () => {
    const b = v2();
    expect(b.money).toEqual([120, 120]);
    order(b, 0, "uzi");
    run(b, 4.5);
    expect(units(b, 0).length).toBe(0);
    run(b, 1);
    expect(units(b, 0).length).toBe(1);
    run(b, 14);
    expect(units(b, 0).length).toBe(1);
    run(b, 1.5);
    expect(units(b, 0).length).toBe(2);
    b.tick = TUG.v2.ramp.ticks; // past the run-up
    const had = b.money[0];
    run(b, 60);
    expect(b.money[0] - had).toBeCloseTo(60 * 2 * 2.5, 0); // orders round to 0.1
  });
  it("the income runs up from 45 % to the full rate at 4:00; the old rules do not", () => {
    const b = v2(), old = make();
    const at = (m: any, min: number) => { m.tick = min * 60 * 60; return tugRate(m, 0); };
    expect([at(b, 0), at(b, 2), at(b, 5)].map((r) => +r.toFixed(3))).toEqual([2.25, 3.625, 5]);
    expect([at(old, 0), at(old, 2), at(old, 5)]).toEqual([2, 2, 2]);
  });
  it("in overtime the traps of both sides are off", () => {
    const b = v2();
    expect(tugCheck(b, 0, { type: "ignite" })).not.toBe("late");
    b.tick = TUG.overtime;
    expect([tugCheck(b, 0, { type: "ignite" }), tugCheck(b, 1, { type: "flood" })]).toEqual(["late", "late"]);
  });
});

describe("Tauziehen: money and orders", () => {
  it("72 at the start, 2/s, a worker brings 0.5/s, at most 6, money flows", () => {
    const b = make();
    run(b, 60);
    expect(b.money[0]).toBeCloseTo(192, 5);
    const c = make();
    c.money = [216, 30];
    for (let i = 0; i < 6; i++) expect(rtApply(c, 0, { type: "worker" })).toBe(null);
    expect([c.money[0], c.workers[0], tugRate(c, 0)]).toEqual([0, 6, 5]);
    run(c, 60);
    expect(c.money[0]).toBeCloseTo(300, 5);
    c.money[0] = 100;
    expect(rtApply(c, 0, { type: "worker" })).toBe("workers");
    expect(rtApply(c, 0, { type: "worker", d: -1 })).toBe("bad");
  });
  it("workers are levelled one by one up to the unlocked tier; every level doubles what that worker brings", () => {
    const b = rich(make());
    expect(rtApply(b, 0, { type: "workerup" })).toBe("noworker");
    rtApply(b, 0, { type: "worker" });
    rtApply(b, 0, { type: "worker" });
    expect(rtApply(b, 0, { type: "workerup" })).toBe("level");
    rtApply(b, 0, { type: "tierup" });
    let m = b.money[0];
    expect(rtApply(b, 0, { type: "workerup" })).toBe(null);
    expect([b.tug.wl[0], m - b.money[0], tugRate(b, 0)]).toEqual([[2, 1], 70, 3.5]);
    rtApply(b, 0, { type: "workerup" });
    expect(rtApply(b, 0, { type: "workerup" })).toBe("level");
    full(b, 0);
    m = b.money[0];
    for (let i = 0; i < 4; i++) expect(rtApply(b, 0, { type: "workerup" })).toBe(null);
    expect([b.tug.wl[0], m - b.money[0], tugRate(b, 0)]).toEqual([[4, 4], 2 * 180 + 2 * 420, 10]);
  });
  it("one price per tier; cancelling gives 30 % back", () => {
    const b = rich(make());
    full(b, 0);
    for (const [key, price, back] of [["ak", 24, 7.2], ["snp", 80, 24], ["kol", 220, 66], ["mas", 700, 210]] as const) {
      const m = b.money[0];
      order(b, 0, key);
      expect(m - b.money[0]).toBeCloseTo(price, 5);
      rtApply(b, 0, { type: "queue", key, d: -1 });
      expect(b.money[0]).toBeCloseTo(m - price + back, 5);
    }
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: -1 })).toBe("none");
  });
  it("no limit on the order but the money; locked tiers, cards outside the loadout", () => {
    const b = rich(make());
    expect(rtApply(b, 0, { type: "queue", key: "snp", d: 1 })).toBe("tier");
    expect(rtApply(b, 0, { type: "queue", key: "zar", d: 1 })).toBe("card");
    full(b, 0);
    order(b, 0, "mas", 5);
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1, n: 100 })).toBe(null);
    expect([b.queue[0].mas, b.queue[0].ak]).toEqual([5, 100]);
    b.money[1] = 23;
    expect(rtApply(b, 1, { type: "queue", key: "ak", d: 1 })).toBe("money");
  });
  it("tiers are bought one after the other for 120, 350, 900", () => {
    const b = make();
    b.money = [1370, 119];
    expect(rtApply(b, 1, { type: "tierup" })).toBe("money");
    for (let i = 0; i < 3; i++) expect(rtApply(b, 0, { type: "tierup" })).toBe(null);
    expect([b.tug.tier[0], b.money[0], rtApply(b, 0, { type: "tierup" })]).toEqual([4, 0, "top"]);
  });
});

describe("Tauziehen: delivery every 20 s", () => {
  it("first at 0:20, again every 20 s at no cost, a row of cards across the width at once", () => {
    const b = make();
    order(b, 0, "ak", 3);
    run(b, 19.9);
    expect(units(b, 0).length).toBe(0);
    run(b, 0.1);
    expect(units(b, 0).length).toBe(3);
    const ys = units(b, 0).map((u: any) => u.y).sort((x: number, y: number) => x - y);
    expect(ys[2] - ys[0]).toBeGreaterThan(200);
    const m = b.money[0];
    run(b, 20);
    expect(units(b, 0).length).toBe(6);
    expect(b.money[0] - m).toBeCloseTo(40, 0);
    expect(b.queue[0].ak).toBe(3);
  });
  it("recruits and snipers come in pairs and count half each", () => {
    const b = rich(make(1, ["rek", ...TUG_LOADOUT.slice(1)]));
    rtApply(b, 0, { type: "tierup" });
    order(b, 0, "rek");
    order(b, 0, "snp");
    run(b, 22);
    expect(units(b, 0).map((u: any) => u.card).sort()).toEqual(["rek", "rek", "snp", "snp"]);
  });
  it("a big order leaves the house whole, in rows, well before the next delivery; no limit on the field", () => {
    const b = rich(make());
    order(b, 0, "ak", 150);
    house(b, 1).hp = house(b, 1).mh = 1e9;
    run(b, 26);
    expect([men(b, 0, "ak"), b.tug.out[0].length]).toEqual([150, 0]);
    run(b, 40);
    expect(men(b, 0, "ak")).toBeGreaterThan(150);
  }, 60_000);
});

describe("Tauziehen: emplacements on the house", () => {
  it("60 each, once each, cannot be hurt, shoot", () => {
    const b = make();
    b.money = [200, 200];
    for (const key of ["mg", "pak", "mor"]) expect(rtApply(b, 0, { type: "fort", key, x: 0, y: 0 })).toBe(null);
    expect([b.money[0], rtApply(b, 0, { type: "fort", key: "mg", x: 0, y: 0 }), rtApply(b, 0, { type: "fort", key: "camp", x: 0, y: 0 })]).toEqual([20, "built", "bad"]);
    const forts = b.units.filter((u: any) => u.safe);
    const at = forts.map((u: any) => [u.x, u.y, u.hp]);
    b.money[1] = 144;
    order(b, 1, "ak", 3);
    order(b, 1, "rpg", 3);
    run(b, 60);
    expect(forts.map((u: any) => [u.x, u.y, u.hp])).toEqual(at);
    expect(forts.some((u: any) => (b.stat[u.id]?.dmg ?? 0) > 0)).toBe(true);
  });
});

describe("Tauziehen: the fire trench", () => {
  const at = (b: any, team: number, x: number) => { const u = units(b, team)[0]; u.x = x; u.y = TUG.ch / 2; return u; };
  it("mirrored, first from 1:00, then 75 s of recharge; refused clicks say why", () => {
    const b = make();
    expect(rtApply(b, 0, { type: "ignite" })).toBe("cool");
    run(b, 60);
    expect([TUG.trench.x[0] + TUG.trench.x[1], rtApply(b, 0, { type: "ignite" }), rtApply(b, 1, { type: "ignite" })]).toEqual([TUG.w, null, null]);
    expect(rtApply(b, 0, { type: "ignite" })).toBe("cool");
    run(b, 75);
    expect(rtApply(b, 0, { type: "ignite" })).toBe(null);
  });
  it("burns the enemy on the ground inside the strip, not the own men, not who stands outside", () => {
    const b = rich(make());
    for (const h of b.units) h.hp = h.mh = 1e9;
    order(b, 0, "ak", 1);
    order(b, 1, "ak", 2);
    run(b, 60);
    const hurt = at(b, 1, TUG.trench.x[0]), safe = units(b, 1).find((u: any) => u !== hurt), own = at(b, 0, TUG.trench.x[0] - 200);
    safe.x = TUG.w - 300;
    for (const u of [hurt, safe, own]) { u.hp = u.mh = 1e6; u.cd = 1e9; } // nobody shoots: only the fire counts
    const had = hurt.hp;
    rtApply(b, 0, { type: "ignite" });
    const ev: any[] = [];
    rtStep(b, ev);
    expect(ev.filter((e) => e.k === "ignite")).toEqual([{ k: "ignite", team: 0 }]);
    run(b, 0.49); // the first hit comes half a second after the spark
    expect([had - hurt.hp, safe.hp, own.hp]).toEqual([TUG.trench.damage, 1e6, 1e6]);
  });
});

describe("Tauziehen: end of the match", () => {
  it("units walk to the enemy house and destroy it", () => {
    const b = make();
    house(b, 1).hp = 200;
    order(b, 0, "ak", 3);
    const ev: any[] = [];
    rtAdvance(b, 60 * 60, ev);
    expect([b.over, b.winner]).toEqual([true, 0]);
    expect(ev.filter((e) => e.k === "win")).toEqual([{ k: "win", team: 0 }]);
    expect(rtApply(b, 0, { type: "worker" })).toBe("over");
  });
  it("from 12:00 both houses lose 1 % per second, over at 13:40; level = draw, else who destroyed more", () => {
    const b = make();
    run(b, 12 * 60);
    expect(house(b, 0).hp).toBe(100_000);
    run(b, 50);
    expect(house(b, 0).hp).toBe(50_000); // 50 s of 1 % of the maximum
    run(b, 49.9);
    expect(b.over).toBe(false);
    run(b, 0.2);
    expect([b.over, b.winner, b.tick]).toEqual([true, null, 820 * 60]);
    const c = make();
    c.tug.lost = [0, 10]; // side 0 destroyed units of side 1
    run(c, 900);
    expect([c.over, c.winner]).toEqual([true, 0]);
  });
  it("destroyed units are booked per man", () => {
    const b = make();
    order(b, 0, "ak", 3);
    order(b, 1, "ak", 1);
    run(b, 80);
    expect(b.tug.lost[1]).toBeGreaterThan(0);
    expect(b.tug.lost[1] % 18).toBe(0);
  });
});

describe("Tauziehen: determinism and preview", () => {
  const play = (copy: boolean) => {
    let b = make(7);
    b.money = [2000, 2000];
    for (const t of [0, 1]) {
      for (const a of [{ type: "tierup" }, { type: "tierup" }, { type: "tierup" }, { type: "worker" }, { type: "fort", key: t ? "mor" : "mg", x: 0, y: 0 }]) rtSchedule(b, t, a);
      for (const key of t ? ["kol", "snp", "ak"] : ["dro", "rkt", "gl", "uzi"]) rtSchedule(b, t, { type: "queue", key, d: 1 });
    }
    rtAdvance(b, 3000);
    if (copy) { const { rng, log, ...rest } = b; const c: any = structuredClone(rest); c.rng = rng; c.log = log; b = c; }
    rtAdvance(b, 9000);
    return JSON.stringify([b.tick, b.money, b.winner, b.tug, b.units.map((u: any) => [u.id, u.x, u.y, u.hp])]);
  };
  it("same seed and log give the same state, also across a copy", () => {
    expect(play(false)).toBe(play(false));
    expect(play(true)).toBe(play(false));
  }, 60_000);
  it("rtPreview leaves the match alone", () => {
    const b = rich(make());
    const before = JSON.stringify([b.money, b.queue, b.tug, b.workers, b.units.length, b.nid]);
    const p = rtPreview(b, 0, [{ type: "queue", key: "ak", d: 1 }, { type: "tierup" }, { type: "worker" }, { type: "fort", key: "mg", x: 0, y: 0 }]);
    expect([p.queue[0].ak, p.tug.tier[0], p.workers[0], p.units.length]).toEqual([1, 2, 1, 3]);
    expect(JSON.stringify([b.money, b.queue, b.tug, b.workers, b.units.length, b.nid])).toBe(before);
  });
  it("newTugMatch: orders go through the log, orders on their way count", () => {
    const M = newTugMatch({ seed: 3, bot: [] });
    for (let i = 0; i < 3; i++) expect(M.act(0, { type: "queue", key: "ak", d: 1 })).toBe(null);
    expect(M.act(0, { type: "queue", key: "ak", d: 1 })).toBe("money");
    for (let i = 0; i < 60; i++) M.f.step(M.f, []);
    expect([M.b.queue[0].ak, M.b.log.length, M.f.over]).toEqual([3, 3, null]);
    expect(tugCheck(M.b, 0, { type: "tierup" })).toBe("money");
    expect(Object.keys(M.f.tac[0].left)).toContain("mor");
  });
});

describe("Endless is untouched by Tauziehen", () => {
  it("its field, town, start money, income, order and 20 s spawn are as before", () => {
    const b = createRt(1);
    expect(b.tug).toBeUndefined();
    expect([b.w, b.money[0], rate(b, 0)]).toEqual([RT.w, RT.start, RT.income]);
    expect(b.city.length).toBeGreaterThan(0);
    expect(b.units.filter((u: any) => u.t === "mgx").length).toBe(4);
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBe(null);
    const ev: any[] = [];
    for (let i = 0; i < RT.ticks; i++) rtStep(b, ev);
    expect(ev.filter((e) => e.k === "spawn").length).toBe(1);
  });
});

describe("Tauziehen: every unit of the list", () => {
  it("comes out of the house; all but the biker and the ambulance damage the enemy house", () => {
    const idle: string[] = [];
    for (const key of Object.keys(TUG_TIER).filter((k) => !TUG_NEW.includes(k))) { // the new three: tug-draft.test.ts
      const lo = [...TUG_LOADOUT];
      if (!lo.includes(key)) lo[lo.findIndex((k) => TUG_TIER[k] === TUG_TIER[key])] = key;
      const b = rich(make(5, lo, lo));
      full(b, 0);
      order(b, 0, key);
      run(b, 60);
      expect(b.st.spawned[0][key], key).toBeGreaterThan(0);
      if (house(b, 1).hp === TUG.hqHp) idle.push(key);
    }
    expect(idle).toEqual(["bik", "med"]);
  }, 120_000);
});

describe("Tauziehen: houses, helpers and a full field", () => {
  it("a medical truck never heals a head quarters, at most two of a side live", () => {
    const b = rich(make(1, ["uzi", "ak", "gl", "rpg", "flame", "snp", "rkt", "med", "kol", "dro", "mas"]));
    full(b, 0);
    order(b, 0, "med", 3);
    house(b, 0).hp = 9_000;
    run(b, 150);
    expect(units(b, 0).filter((u: any) => u.card === "med").length).toBe(2);
    expect(house(b, 0).hp).toBe(9_000);
  });
  it("the machete biker stays in front of the enemy house", () => {
    const b = rich(make(1, ["uzi", "ak", "gl", "rpg", "bik", "snp", "rkt", "tgr", "kol", "dro", "mas"]));
    order(b, 0, "bik", 2);
    let far = 0;
    for (let i = 0; i < 90; i++) { run(b, 1); for (const u of units(b, 0)) far = Math.max(far, u.x); }
    expect(far).toBeGreaterThan(3200);
    expect(far).toBeLessThanOrEqual(TUG.w - TUG.hqX - TUG.stop);
  });
  it("units from the outer lanes of the wide field reach the enemy house too", () => {
    const b = rich(make());
    order(b, 0, "flame", 9); // one card per lane, out to 520 from the middle
    house(b, 1).hp = house(b, 1).mh = 1e9;
    run(b, 90);
    expect(units(b, 0).length).toBeGreaterThanOrEqual(9);
    for (const u of units(b, 0).slice(0, 9)) expect(b.stat[u.id]?.dmg ?? 0, String(u.id)).toBeGreaterThan(0);
  }, 60_000);
});
