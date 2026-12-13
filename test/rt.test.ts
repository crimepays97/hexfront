import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, middleHolder, RT, rtAdvance, rtApply, rtStep, tickIn } from "../public/rt.js";
// @ts-ignore
import { cardPrice } from "../public/rt-cards.js";

// logs an action at the current tick and applies it now (what a replica would do when the log reaches that tick)
const rtDo = (b: any, team: 0 | 1, a: unknown) => {
  b.log.push({ tick: b.tick, team, a });
  b.li = b.log.length;
  return rtApply(b, team, a);
};
// the start money of the game is small; these tests need a rich player
const rt = (seed: number) => { const b = createRt(seed); b.money = [1_000_000, 1_000_000]; return b; };
const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
const mine = (b: any, team: number) => b.units.filter((u: any) => u.team === team && !u.dead);

describe("real-time match: orders, tick, money (E1)", () => {
  it("a click books the price at once; right click gives it back; nothing spawns before the tick", () => {
    const b = rt(1);
    const m0 = b.money[0];
    expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBeNull();
    expect(b.money[0]).toBe(m0 - cardPrice("kol") - cardPrice("ak"));
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: -1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: -1 })).toBe("bad");
    expect(b.money[0]).toBe(m0 - cardPrice("kol"));
    run(b, 19);
    expect(mine(b, 0).length).toBe(0);
  });
  it("at the 20 s tick the queue spawns at the own barracks, the order stands (counter stays, same units every tick) and the spawn costs nothing", () => {
    const b = rt(2);
    rtDo(b, 0, { type: "queue", key: "ak", d: 1 });
    rtDo(b, 0, { type: "queue", key: "ak", d: 1 });
    rtDo(b, 1, { type: "queue", key: "kol", d: 1 });
    const m = [...b.money];
    run(b, 20.05);
    expect(mine(b, 0).filter((u: any) => u.t === "sol").length).toBe(2);
    expect(mine(b, 1).filter((u: any) => u.t === "kol").length).toBe(1);
    expect(b.queue[0].ak).toBe(2);
    // money only grew by income during the 20 s
    expect(b.money[0] - m[0]).toBeGreaterThan(RT.income * 19);
    expect(b.money[0] - m[0]).toBeLessThan(RT.income * 1.11 * 21);
    const u = mine(b, 0)[0];
    expect(u.x).toBeLessThan(RT.inset + 200);
    expect(u.w).toBe("ak");
    // the next tick brings the same units again, money still only grows by income
    const m2 = b.money[0];
    run(b, 20);
    expect(mine(b, 0).filter((x: any) => x.t === "sol" && x.w === "ak").length + (b.units.filter((x: any) => x.team === 0 && x.dead).length)).toBeGreaterThanOrEqual(4);
    expect(b.queue[0].ak).toBe(2);
    expect(b.money[0] - m2).toBeGreaterThan(RT.income * 19);
  });
  it("without enough money a click is refused", () => {
    const b = rt(3);
    b.money[0] = 1000;
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBe("money");
    expect(b.queue[0].ak ?? 0).toBe(0);
  });
  it("prices as today: soldier 10.000 + weapon, vehicle + crew at 10.000 each", () => {
    expect(cardPrice("ak")).toBe(60_000);
    expect(cardPrice("pzf")).toBe(110_000);
    expect(cardPrice("sg")).toBe(70_000);
    expect(cardPrice("kol")).toBe(530_000);
  });
  it("the unit limit counts alive and queued units", () => {
    const b = rt(4);
    b.money[0] = 1e9;
    for (let i = 0; i < RT.maxUnits; i++) expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBe("limit");
  });
  it("tickIn counts down to the next 20 s tick", () => {
    const b = rt(5);
    expect(Math.round(tickIn(b))).toBe(20);
    run(b, 5);
    expect(Math.round(tickIn(b))).toBe(15);
  });
});

describe("real-time match: movement, middle, victory (E1)", () => {
  it("units without an enemy advance towards the enemy end; the first unit in the enemy strip wins at once", () => {
    const b = rt(6);
    b.money[0] = 1e9;
    rtDo(b, 0, { type: "queue", key: "dro", d: 1 }); // fast: 110/s
    run(b, 20.05);
    const start = mine(b, 0)[0].x;
    run(b, 10);
    expect(mine(b, 0)[0].x).toBeGreaterThan(start + 500);
    expect(b.over).toBe(false);
    run(b, 120);
    expect(b.over).toBe(true);
    expect(b.winner).toBe(0);
    expect(mine(b, 0)[0].x).toBeGreaterThan(RT.w - RT.zone);
  });
  it("two armies meet and fight; the middle bonus goes to the side with more units on the enemy half", () => {
    const b = rt(7);
    b.money = [1e9, 1e9];
    for (let i = 0; i < 6; i++) rtDo(b, 0, { type: "queue", key: "ak", d: 1 });
    rtDo(b, 1, { type: "queue", key: "ak", d: 1 });
    run(b, 20.05);
    expect(middleHolder(b)).toBeNull();
    // move one soldier of team 0 over the middle by hand: it then holds the middle
    mine(b, 0)[0].x = RT.w / 2 + 100;
    run(b, 1);
    expect(middleHolder(b)).toBe(0);
    expect(b.bonusOf[0]).toBe(true);
    expect(b.bonusOf[1]).toBe(false);
  });
  it("deterministic: the same log gives the same result (server and browser agree)", () => {
    const mk = () => {
      const b = rt(8);
      b.money = [1e9, 1e9];
      return b;
    };
    const a = mk();
    const log: any[] = [];
    const act = (team: 0 | 1, key: string) => {
      rtDo(a, team, { type: "queue", key, d: 1 });
      log.push(a.log[a.log.length - 1]);
    };
    act(0, "ak");
    act(1, "ak");
    act(0, "kol");
    rtAdvance(a, 60 * 45);
    const c = mk();
    c.log = log;
    rtAdvance(c, 60 * 45);
    const snap = (b: any) => JSON.stringify(b.units.map((u: any) => [u.id, u.t, u.team, Math.round(u.x * 1000), Math.round(u.y * 1000), Math.round(u.hp * 1000)]));
    expect(snap(c)).toBe(snap(a));
    expect(Math.round(c.money[0])).toBe(Math.round(a.money[0]));
  });
});

describe("real-time match: fortifications (E1)", () => {
  it("placed at once on the own half, paid, at most five, never on the enemy half", () => {
    const b = rt(9);
    b.money = [1e9, 1e9];
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 900, y: 800 })).toBeNull();
    expect(mine(b, 0).some((u: any) => u.t === "mg")).toBe(true);
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: RT.w - 900, y: 800 })).toBe("half");
    expect(rtApply(b, 1, { type: "fort", key: "pak", x: 900, y: 800 })).toBe("half");
    for (let i = 0; i < 4; i++) expect(rtApply(b, 0, { type: "fort", key: "pak", x: 900 + i * 40, y: 400 })).toBeNull();
    expect(rtApply(b, 0, { type: "fort", key: "pak", x: 1500, y: 400 })).toBe("forts");
  });
});

describe("time limit", () => {
  it("a stand-off ends at the time limit: more units on the enemy half wins", () => {
    const b = rt(5);
    // one unit of team 1 on team 0's half, none the other way round
    b.queue = [{}, {}];
    rtDo(b, 1, { type: "queue", key: "ak", d: 1 });
    run(b, 20.05);
    const u = b.units.find((x: any) => x.team === 1 && x.t === "sol");
    u!.x = RT.w / 2 - 100; u!.y = 10; u!.hp = 1e9; // far from the strip, on team 0's half
    b.tick = RT.timeLimit - 1;
    rtStep(b);
    expect(b.over).toBe(true);
    expect(b.winner).toBe(1);
  });
});
