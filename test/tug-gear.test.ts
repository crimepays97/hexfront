import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtAdvance } from "../public/rt.js";
import { statsFor } from "../public/sim.js";
import { MODULES } from "../public/fits.js";
import { tugBot } from "../public/tug-bot.js";
import { tugLoadout, tugLoadoutFor, tugPrice, tugPriceFor } from "../public/tug.js";
import { COMBO, gearCode, gearPool } from "../public/tug-gear.js";
import { TUG, TUG_BONUS, TUG_TIER } from "../public/tug-cards.js";

const match = (seed: number) => createRt(seed, { tug: { loadouts: [null, null], v2: true, event: null } });
const all = (b: any) => Object.keys(TUG_TIER).map((k) => [tugLoadout(b, k), tugPrice(b, k)]);

describe("tug: drawn gear", () => {
  it("follows the seed, and the price stays within 10 %", () => {
    expect(all(match(7))).toEqual(all(match(7)));
    expect(all(match(7))).not.toEqual(all(match(8)));
    for (const k of Object.keys(TUG_TIER)) {
      const base = (TUG.v2.cardPrice as any)[k] ?? TUG.price[TUG_TIER[k]];
      for (let seed = 1; seed < 30; seed++) expect(Math.abs(tugPriceFor(seed, k, null) - base)).toBeLessThanOrEqual(base * 0.1);
    }
    expect(tugLoadoutFor(7, "med")).toEqual([]);
    expect(tugLoadout(createRt(7, { tug: {} }), "ak")).toEqual([]);
  });
  it("draws a module that is new in the workshop", () => {
    (MODULES as any).probe = { s: "w", c: ["inf"], fx: { dm: 1.5 }, price: 0.5 };
    try {
      expect(gearPool("ak")).toContain("probe");
      expect(Array.from({ length: 200 }, (_, s) => gearCode(s, "ak"))).toContain("probe.~");
    } finally { delete (MODULES as any).probe; }
  });
});

describe("tug: combo", () => {
  it("gives the stages, speeds up and runs out", () => {
    const b: any = match(3), ev: any[] = [];
    const man = (team: number, i: number) => ({ id: b.nid++, t: "sol", w: "ak", team, x: 3000 + 4000 * team, y: 100 + i * 60, hp: 1, mh: 1, born: 0, card: "ak", cd: 9, a: 0, vx: 0, vy: 0 });
    const kill = (n: number) => { const u = Array.from({ length: n }, (_, i) => man(1, i)); b.units.push(...u); for (const o of u) b.tug.hits.push([o.id, 99, "blast0"]); rtAdvance(b, b.tick + 1, ev); };
    const own: any = man(0, 0);
    const slow = statsFor(b, own).s;
    for (const [n, level] of [[5, 1], [5, 2], [10, 3]]) { kill(n); expect(b.tug.combo[0].level).toBe(level); expect(statsFor(b, own).s / slow).toBeCloseTo(COMBO.speed[level]); }
    expect(ev.filter((e) => e.k === "combo").map((e) => e.level)).toEqual([1, 2, 3]);
    rtAdvance(b, b.tick + COMBO.ticks + 1, []);
    expect(b.tug.combo[0]).toMatchObject({ n: 0, level: 0 });
    expect(statsFor(b, own).s).toBeCloseTo(slow);
  });
});

describe("tug: bonus draw", () => {
  const E = TUG_BONUS.every, strikes = [["salvo", "emp"], ["salvo", "emp"]];
  // jumps to the tick before draw number `nr`
  const drawn = (seed: number, nr = 1) => {
    const b: any = createRt(seed, { tug: { loadouts: [null, null], v2: true, event: null, strikes } }), ev: any[] = [];
    b.tug = { ...b.tug, bonus: { nextAt: nr * E, last: [null, null] } };
    b.tick = nr * E - 1;
    const money = [...b.money];
    rtAdvance(b, nr * E, ev);
    return { b, money, keys: ev.find((e) => e.k === "bonus")?.keys };
  };
  const find = (key: string) => { for (let s = 1; ; s++) { const d = drawn(s); if (d.keys[0] === key) return d; } };
  it("comes every five minutes, the same for the same seed", () => {
    expect((match(5) as any).tug.bonus).toEqual({ nextAt: E, last: [null, null] });
    expect(drawn(5).keys).toEqual(drawn(5).keys);
    expect(drawn(5).b.tug.bonus).toEqual({ nextAt: 2 * E, last: drawn(5).keys });
  });
  it("the computer uses the extra strike without money and during the wait", () => {
    const b: any = createRt(2, { tug: { loadouts: [null, null], v2: true, event: null, strikes } });
    for (let i = 0; i < 6; i++) b.units.push({ id: b.nid++, t: "sol", w: "ak", team: 1, x: 5000, y: 500 + i * 10, hp: 100, mh: 100, born: 0, card: "ak" });
    b.money[0] = 0;
    b.tug.blastAt = [{ salvo: E, emp: E }, {}];
    const calls = () => tugBot(b, 0, () => 0).filter((a: any) => a.type === "blast");
    expect(calls()).toEqual([]);
    b.tug.boon[0].free = 1;
    expect(calls()).toHaveLength(1);
    expect(rtApply(b, 0, calls()[0])).toBeNull();
    expect(b.money[0]).toBe(0);
  });
  it("every draw works", () => {
    const c = find("crate");
    expect(c.b.money[0] - c.money[0]).toBeGreaterThanOrEqual(TUG_BONUS.pool.crate.money);
    const s = find("strike"), call = { type: "blast", key: "salvo", x: 500, y: 500 };
    s.b.money[0] = 0;
    expect(rtApply(s.b, 0, call)).toBeNull();
    expect(s.b.tug.boon[0].free).toBe(0);
    expect(rtApply(s.b, 0, call)).toBe("money");
    const d = find("double");
    d.b.money[0] = 1000;
    expect(rtApply(d.b, 0, { type: "queue", key: "ak", d: 1 })).toBeNull();
    while (d.b.tug.boon[0].double) rtAdvance(d.b, d.b.tick + 1, []);
    rtAdvance(d.b, d.b.tick + 60, []);
    expect(d.b.st.spawned[0].ak).toBe(2);
    const r = find("rage"), u = { id: r.b.nid++, t: "sol", w: "ak", team: 1, x: 7000, y: 100, hp: 100, mh: 100, born: 0, card: "ak", cd: 9, a: 0, vx: 0, vy: 0 };
    const by = { ...u, id: r.b.nid++, team: 0, x: 3000 };
    r.b.units.push(u, by);
    r.b.tug.hits.push([u.id, 10, by.id]);
    rtAdvance(r.b, r.b.tick + 1, []);
    expect(u.hp).toBeCloseTo(100 - 10 * TUG_BONUS.pool.rage.factor);
  });
});
