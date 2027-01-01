// @ts-ignore no type file
import { BODY, createBattle, DRIFT, hullRoom, jammed, MARCH_ADD, MAS, statsFor, stepBattle, STRIKE, UNITS, WEAPONS, armorOf, penOf } from "../public/sim.js";
import { describe, expect, it, beforeAll, afterAll, onTestFinished } from "vitest";
// @ts-ignore plain JS modules
import { createRt as createMatch, workerPrice, townHolder, townValue, rtEntry, oilDemand, oilRate, rate, refund, RT, rtAdvance, rtApply, rtStep, tickIn, front, points, strength } from "../public/rt.js";
// @ts-ignore
import { cardPrice, FORT_CARDS } from "../public/rt-cards.js";
import { HOUSE, goalOf } from "../public/houses.js";
// @ts-ignore
import { scoreModel } from "../public/console-view.js";

// these tests want an empty field; the starting MG nests have their own tests below
const createRt = (seed: number) => { const b = createMatch(seed, { city: false }); b.units.length = 0; return b; };

// logs an action at the current tick and applies it now (what a replica would do when the log reaches that tick)
const rtDo = (b: any, team: 0 | 1, a: unknown) => {
  b.log.push({ tick: b.tick, team, a });
  b.li = b.log.length;
  return rtApply(b, team, a);
};
// the start money of the game is small; these tests need a rich player
const rt = (seed: number) => { const b = createRt(seed, { houses: false }); b.money = [1_000_000, 1_000_000]; b.chips = [1e6, 1e6]; return b; };
const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
// lets everything under construction finish, without the income and oil of those seconds
const finish = (b: any) => { const m = [...b.money], o = [...b.oil]; run(b, RT.buildTicks / 60); b.money = m; b.oil = o; };
const mine = (b: any, team: number) => b.units.filter((u: any) => u.team === team && !u.dead);
const give = (b: any, team: number, t: string, n = 1) => { for (let i = 0; i < n; i++) rtApply(b, team as 0, { type: "queue", key: t, d: 1 }); };

describe("real-time match: orders, tick, money (E1)", () => {
  it("a click books the price at once; right click gives it back; nothing spawns before the tick", () => {
    const b = rt(1);
    const m0 = b.money[0];
    expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBeNull();
    expect(b.money[0]).toBe(m0 - cardPrice("kol") - cardPrice("ak"));
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: -1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: -1 })).toBe("bad");
    expect(b.money[0]).toBe(m0 - cardPrice("kol") - (cardPrice("ak") * 7) / 10); // one of two taken back, 30 % of it returned
    expect(refund("ak")).toBe((cardPrice("ak") * 3) / 10);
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
    expect(cardPrice("sg")).toBe(70_000);
    expect(cardPrice("kol")).toBe(530_000);
  });
  it("the standing order holds 30 places, a unit takes 1, 3, 5 or 7 by its tier; what stands on the field is not limited", () => {
    const b = rt(4);
    b.money[0] = 1e9; b.chips = [1e6, 1e6];
    for (let i = 0; i < 8; i++) expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBeNull();
    for (let i = 0; i < 4; i++) expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBeNull(); // tier III: five places each, 28 taken
    expect(rtApply(b, 0, { type: "queue", key: "mas", d: 1 })).toBe("queue"); // seven places do not fit into two
    for (let i = 0; i < 2; i++) expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBe("queue");
    expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBe("queue");
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1, n: 5 })).toBe("queue"); // one message for several clicks: stops at the limit
    expect(rtApply(b, 1, { type: "queue", key: "ak", d: 1 })).toBeNull(); // each player has his own 30
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: -1 })).toBeNull(); // taking one out makes room for one
    expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBe("queue");
    b.money[0] = 1e9; b.chips = [1e6, 1e6];
    run(b, 20); // the order stays and appears again with every tick: the field fills beyond 30
    run(b, 20);
    run(b, 20);
    expect(mine(b, 0).length).toBeGreaterThan(30); // 14 units per tick
  });
  it("tickIn counts down to the next 20 s tick", () => {
    const b = rt(5);
    expect(Math.round(tickIn(b))).toBe(20);
    run(b, 5);
    expect(Math.round(tickIn(b))).toBe(15);
  });
});

describe("real-time match: movement, middle, victory (E1)", () => {
  it("units without an enemy advance towards the enemy end; a ground unit that gets into the enemy strip is used up, scores by its tier and does not end the match", () => {
    const b = rt(6);
    b.money[0] = 1e9; b.chips = [1e6, 1e6];
    rtDo(b, 0, { type: "queue", key: "ak", d: 1 }); // on foot: aircraft cannot cross
    run(b, 20.05);
    const u = mine(b, 0)[0], start = u.x;
    run(b, 10);
    expect(u.x).toBeGreaterThan(start + 500);
    expect(b.over).toBe(false);
    run(b, 120);
    expect(u.home).toBe(true); // used up at the enemy base
    expect(b.town[0] % HOUSE.through[1]).toBe(0); // tier I: 10 points for each man that got through
    expect(b.town[0]).toBeGreaterThanOrEqual(HOUSE.through[1]);
    expect(b.over).toBe(false);
  });
  it("town points are kept without units; at the time limit more town points win", () => {
    const b: any = rt(7);
    b.town = [4, 9];
    b.units = [];
    b.tick = RT.timeLimit - 1;
    rtStep(b);
    expect(b.over).toBe(true);
    expect(b.winner).toBe(1);
    expect(strength(b).town).toEqual([4, 9]);
    expect(strength(b).total).toEqual([4, 9]);
  });
  it("the new Classic has no time limit: it goes on past 30 minutes until someone reaches the goal; its clock counts up", () => {
    const b: any = createMatch(7, { factions: ["aegis", "krasny"], probe: true, alt: true });
    const step = () => { b.hold = null; rtStep(b); }; // no pause for the situation cards here
    b.units = []; b.town = [4, 9]; b.tick = RT.timeLimit - 1;
    for (let i = 0; i < 5; i++) step();
    expect([b.over, b.tick]).toEqual([false, RT.timeLimit + 4]);
    b.tick = 2 * RT.timeLimit; b.town = [4, goalOf(b)]; step();
    expect([b.over, b.winner]).toEqual([true, 1]);
    const m = (played: number) => scoreModel({ lang: "de", me: 0, alive: [0, 0], alt: true, played, timeLeft: 0 } as any);
    expect(m(0)).toMatchObject({ time: "0:00", urgent: false, timeAria: "Spielzeit" });
    expect(m(65.9).time).toBe("1:05"); expect(m(3725).time).toBe("62:05");
  });
  it("deterministic: the same log gives the same result (server and browser agree)", () => {
    const mk = () => {
      const b = rt(8);
      b.money = [1e9, 1e9]; b.chips = [1e6, 1e6];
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
  it("only between the own end and the foremost own ground unit, paid, at most ten, three of a kind", () => {
    const b = rt(9);
    b.money = [1e9, 1e9]; b.chips = [1e6, 1e6];
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 300, y: 800 })).toBe("half"); // no unit, nothing taken
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    run(b, 20);
    const u = mine(b, 0).find((x: any) => x.t === "sol") as any;
    u.x = RT.w - 1000; // far on the enemy half
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: RT.w - 1100, y: 800 })).toBeNull();
    expect(mine(b, 0).some((o: any) => o.t === "mg")).toBe(true);
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: RT.w - 900, y: 800 })).toBe("half");
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 900, y: 800 })).toBeNull();
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 960, y: 800 })).toBeNull();
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 1100, y: 600 })).toBe("kind"); // three of a kind
    for (const [i, key] of ["pak", "pak", "pak", "mor", "mor", "mor", "camp"].entries()) expect(rtApply(b, 0, { type: "fort", key, x: 900 + i * 40, y: 400 })).toBeNull(); // 3 + 3 + 3 + 1 = 10
    expect(rtApply(b, 0, { type: "fort", key: "mor", x: 1500, y: 400 })).toBe("forts");
  });
});

describe("oil and the yard", () => {

  it("machines burn oil from their spawn on; an empty storage stops them", () => {
    const b = createRt(11);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    give(b, 0, "kol", 2);
    run(b, 20);
    const before = b.oil[0];
    run(b, 10);
    expect(before - b.oil[0]).toBeCloseTo(40, 0);
    b.oil[0] = 0;
    const x = mine(b, 0).map((u: any) => u.x);
    run(b, 5);
    expect(b.dry[0]).toBe(true);
    expect(mine(b, 0).map((u: any) => u.x)).toEqual(x); // standing, but alive
  });
  it("needs at least 1 oil in the storage to move, whatever the tower produces", () => {
    const b = createRt(11);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    give(b, 0, "kol", 1);
    run(b, 20);
    b.oilLv[0] = 4;
    b.oil[0] = 0;
    rtAdvance(b, b.tick + 1);
    expect(b.dry[0]).toBe(true); // 16 oil/s against 1: still under 1 in the storage
    run(b, 1);
    expect(b.dry[0]).toBe(false);
  });
  it("a helicopter without oil crashes; an oil tower keeps it flying", () => {
    const b = createRt(12);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    give(b, 0, "dro");
    run(b, 20);
    b.oil[0] = 0;
    run(b, 1);
    expect(mine(b, 0).length).toBe(0);
    const c = createRt(12);
    c.money[0] = 10_000_000; c.chips = [1e6, 1e6];
    expect(rtApply(c, 0, { type: "build", key: "oil" })).toBeNull();
    give(c, 0, "dro");
    run(c, 20);
    c.oilLv[0] = 2; // the Cobra burns 3 oil/s: more than the first tower makes
    c.oil[0] = 0;
    run(c, 3);
    expect(mine(c, 0).length).toBe(1);
  });
  it("builds, upgrades, sells", () => {
    (RT as any).fog = true; onTestFinished(() => { (RT as any).fog = true; }); // the satellite station is only sold with fog
    const b = createRt(13);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    expect(rtApply(b, 0, { type: "upgrade" })).toBe("bad");
    expect(rtApply(b, 0, { type: "build", key: "oil" })).toBeNull();
    expect(rtApply(b, 0, { type: "build", key: "oil" })).toBe("built"); // also while it is still going up
    finish(b);
    for (let i = 0; i < 5; i++) expect(rtApply(b, 0, { type: "upgrade" })).toBeNull();
    expect(rtApply(b, 0, { type: "upgrade" })).toBe("built");
    expect(10_000_000 - b.money[0]).toBe(2_570_000);
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "sell", n: 500 })).toBeNull(); // only the 200 in storage
    expect(b.money[0] - m).toBe(200 * RT.oilPrice);
    expect(rtApply(b, 0, { type: "sell", n: 1 })).toBe("oil");
    for (const key of ["chip", "sat"]) expect(rtApply(b, 0, { type: "build", key })).toBeNull();
    expect(rtApply(b, 0, { type: "build", key: "chip" })).toBe("built");
    expect(rtApply(b, 0, { type: "build", key: "lab" })).toBe("bad"); // the research centre is gone
  });
  it("the next wave comes out where the arrow stands, and stays on the field", () => {
    const b = createRt(14);
    rtApply(b, 0, { type: "spawn", y: 400 });
    rtApply(b, 1, { type: "spawn", y: 5000 });
    give(b, 0, "ak");
    give(b, 1, "ak");
    run(b, 20);
    expect(Math.abs(mine(b, 0)[0].y - 400)).toBeLessThan(5); // a single soldier stands right at the arrow
    expect(b.spawnY[1]).toBe(RT.h - RT.spawnHalf);
  });
});

describe("aircraft and the victory line", () => {
  it("a helicopter that crosses the last line is used up and scores its tier points", () => {
    for (const team of [0, 1] as const) {
      const b = createRt(21);
      b.money[team] = 10_000_000; b.chips[team] = 1e6;
      rtApply(b, team, { type: "build", key: "oil" });
      rtApply(b, team, { type: "queue", key: "dro", d: 1 });
      run(b, 20 + 120);
      const used = b.units.filter((u: any) => u.team === team && u.through);
      expect(used.length).toBeGreaterThan(0); // they flew over the line and are used up
      expect(b.town[team]).toBe(60 * used.length); // tier III: 60 points each
      expect(b.over).toBe(false);
    }
  });
});

describe("time limit", () => {
  const unit = (id: number, t: string, team: number, x: number, extra: object = {}) =>
    ({ id, t, team, x, y: 100 + id * 60, hp: 1e9, mh: 1e9, cd: 1e9, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, ...extra });

  it("at the time limit the foremost ground unit wins, not the number of units; a helicopter ahead counts too", () => {
    const b: any = createRt(5);
    b.city = null;
    b.units = [unit(1, "kol", 0, 6000), unit(2, "kol", 0, 6100), unit(3, "kol", 0, 6200), unit(4, "tec", 1, RT.w - 7000), unit(5, "dro", 0, 10000)];
    b.tick = RT.timeLimit - 1;
    rtStep(b);
    expect(b.over).toBe(true);
    expect(b.winner).toBe(0);
  });

  it("the combat strength is tier points times the third reached, the same for both sides, ten for the breakthrough", () => {
    const b: any = createRt(5);
    b.units = [
      unit(1, "mas", 0, 100), // own third: 4 x 1
      unit(2, "kol", 0, RT.w / 2), // middle: 3 x 1.5
      unit(3, "sol", 0, RT.w - RT.zone + 1, { w: "uzi" }), // through: 1 x 10
      unit(4, "kol", 1, RT.w / 2),
      unit(5, "tec", 1, 1000), // enemy third for team 1: 2 x 2
      unit(6, "mgx", 1, 9000), // an emplacement does not count
    ];
    expect(points(b)).toEqual([8, 5]);
    expect(strength(b).total).toEqual([18.5, 8.5]); // nobody has won yet: no bonus
    b.winner = 0;
    expect(strength(b)).toMatchObject({ total: [28.5, 8.5], bonus: [10, 0] });
    expect(front(b)).toEqual([RT.w - RT.zone + 1, RT.w - 1000]);
  });
});

describe("spacing", () => {
  it("units do not stick together: ground units and aircraft keep a gap", () => {
    const b = createRt(31);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    rtApply(b, 0, { type: "build", key: "oil" });
    for (const key of ["ak", "ak", "ak", "dro", "dro"]) rtApply(b, 0, { type: "queue", key, d: 1 });
    run(b, 20);
    for (const u of mine(b, 0)) { u.x = 1000; u.y = 800; } // all on one spot
    run(b, 3);
    for (const air of ["sol", "dro"]) {
      const g = mine(b, 0).filter((u: any) => u.t === air);
      const min = air === "sol" ? 2 * 8 + 22 : 2 * 7 + 22;
      for (let i = 0; i < g.length; i++)
        for (let j = i + 1; j < g.length; j++) expect(Math.hypot(g[i].x - g[j].x, g[i].y - g[j].y)).toBeGreaterThan(min - 1);
    }
  });
});

describe("workers", () => {
  it("selling a worker gives back 70 % of its price and steps price and income back", () => {
    const b: any = createMatch(1);
    for (let i = 0; i < 3; i++) rtApply(b, 0, { type: "worker" });
    const m = b.money[0], inc = rate(b, 0);
    expect(rtApply(b, 0, { type: "worker", d: -1 })).toBeNull();
    expect(b.workers[0]).toBe(2);
    expect(b.money[0] - m).toBe(Math.round(workerPrice(2) * 0.7));
    expect(rate(b, 0)).toBe(inc - RT.workerPay);
    expect(rtApply(b, 0, { type: "worker", d: -1 })).toBeNull();
    expect(rtApply(b, 0, { type: "worker", d: -1 })).toBeNull();
    expect(rtApply(b, 0, { type: "worker", d: -1 })).toBe("bad");
  });
  it("cost 2.5 % more each and raise the income", () => {
    const b = createRt(41);
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(RT.start - b.money[0]).toBe(40_000 + 41_000 + 42_025);
    const m = b.money[0];
    run(b, 10);
    expect(b.money[0] - m).toBeCloseTo((RT.income + 3 * RT.workerPay) * 10, 0);
    b.money[0] = 0;
    expect(rtApply(b, 0, { type: "worker" })).toBe("money");
  });
});

describe("score bar", () => {
  it("shows the time left, the balance of forces and the foremost units", async () => {
    // @ts-ignore console-view.js has no type file
    const { scoreModel } = await import("../public/console-view.js");
    const m = scoreModel({ lang: "de", me: 1, alive: [1, 3], town: [7.9, 12.2], holder: 1, timeLeft: RT.timeLimit / 60 - 0.5 });
    expect(m).toMatchObject({ time: "30:00", me: 3, foe: 1, share: 0.75, tMe: 12, tFoe: 7, hold: "me", town: "Punkte", urgent: false });
    expect(scoreModel({ lang: "de", me: 1, alive: [1, 3], town: [1, 2], holder: 0 }).hold).toBe("foe");
    expect(scoreModel({ lang: "de", me: 1, alive: [1, 3], town: [1, 2], holder: null }).hold).toBe("");
    expect(scoreModel({ lang: "en", me: 0, alive: [0, 0], timeLeft: 59 })).toMatchObject({ time: "0:59", share: 0.5, urgent: true });
  });
});

describe("preview of clicked orders", () => {
  it("shows orders at once without touching the match and refuses what the rules would refuse", async () => {
    // @ts-ignore rt.js has no type file
    const { rtPreview } = await import("../public/rt.js");
    const b = rt(9);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    run(b, 0.1);
    b.units.push({ t: "sol", team: 0, x: 900, y: 500, dead: false, empty: false } as any);
    const p = rtPreview(b, 0, [{ type: "worker" }, { type: "build", key: "oil" }, { type: "queue", key: "ak", d: 1 }, { type: "fort", key: "mg", x: 500, y: 500 }]);
    expect([p.workers[0], p.works[0].oil, p.queue[0].ak, p.units.length]).toEqual([1, RT.buildTicks, 1, 2]);
    expect(b.works[0]).toEqual({});
    expect([b.workers[0], b.oilLv[0], b.queue[0].ak, b.units.length, b.money[0], b.nid]).toEqual([0, 0, undefined, 1, b.money[0], 5]); // 5: the four starting nests took ids 1 to 4
    b.queue[0].ak = 10;
    expect(rtApply(rtPreview(b, 0), 0, { type: "queue", key: "jav", d: 1 })).toBeNull(); // no limit on the field
  });
});

describe("clean-up", () => {
  it("removes the dead 30 s after their death", () => {
    const b = rt(13);
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    run(b, 20);
    const u = mine(b, 0)[0] as any;
    u.hp = 0;
    run(b, 25);
    expect(b.units).toContain(u);
    run(b, 8);
    expect(b.units).not.toContain(u);
  });
});

describe("air strike", () => {
  it("costs money, hits only the enemy around the target after STRIKE.from seconds", () => {
    const b = rt(12);
    b.money = [2_000_000, 0]; b.chips = [1e6, 1e6];
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    b.money[1] = 60_000;
    rtApply(b, 1, { type: "queue", key: "ak", d: 1 });
    run(b, 20);
    const own = mine(b, 0)[0] as any, foe = mine(b, 1)[0] as any;
    own.x = foe.x = 3000; own.y = foe.y = 800; foe.cd = own.cd = 99;
    expect(rtApply(b, 0, { type: "strike", x: 3000, y: 800 })).toBeNull();
    expect(rtApply(b, 1, { type: "strike", x: 3000, y: 800 })).toBe("money");
    for (let i = 0; i < (STRIKE.from + 0.1) * 60; i++) { own.x = foe.x = 3000; own.y = foe.y = 800; run(b, 1 / 60); } // held in place
    expect(foe.dead).toBe(true);
    expect(own.dead).toBe(false);
  });
});

describe("sight", () => {
  const walk = (dx: number, dy: number) => {
    const b = createBattle([[{ id: 1, t: "sol", w: "ak", team: 0, x: 1000, y: 800 }], [{ id: 2, t: "mg", team: 1, x: 1000 + dx, y: 800 + dy }]], [{}, {}], 3) as any;
    b.rt = true; b.w = 7200; b.airLine = 280; b.over = false;
    b.units[1].cd = 999;
    for (const u of b.units) u.empty = false;
    for (let i = 0; i < 60; i++) stepBattle(b, []);
    return b.units[0];
  };
  it("marches straight ahead until an enemy is within four times its range", () => {
    const far = walk(2500, 1900); // 3140 away, sight is 2800
    expect(far.y).toBe(800);
    expect(far.x).toBeGreaterThan(1000);
    expect(walk(800, 800).y).toBeGreaterThan(810); // 1131 away: turns towards it
  });
});

describe("special infantry", () => {
  const duel = (w: string, t: string, secs: number, dist = 500) => {
    const b = createBattle([[{ id: 1, t: "sol", w, team: 0, x: 700, y: 800 }], [{ id: 2, t, team: 1, x: 700 + dist, y: 800, w: "ak" }]], [{}, {}], 3) as any;
    b.units[1].cd = 999;
    for (const u of b.units) u.empty = false;
    for (let i = 0; i < secs * 60; i++) stepBattle(b, []);
    return b.units[1].mh - b.units[1].hp;
  };
  it("the stinger only shoots at aircraft, grenade launcher and javelin only at ground targets", () => {
    expect(duel("pzf", "kol", 3)).toBe(0);
    expect(duel("pzf", "dro", 3)).toBeGreaterThan(0);
    expect(duel("gl", "dro", 3)).toBe(0);
    expect(duel("jav", "sol", 3)).toBe(0);
  });
  it("a javelin takes 450 off a battle tank", () => {
    expect(duel("jav", "kol", 4)).toBe(450 - armorOf("kol")); // Panzerung 10 (Ben 21.12.2026)
  });
  it("a grenade hits everyone close to where it bursts", () => {
    const b = createBattle([[{ id: 1, t: "sol", w: "gl", team: 0, x: 700, y: 800 }], [0, 1, 2].map((i) => ({ id: 2 + i, t: "sol", w: "ak", team: 1, x: 1200 + i * 25, y: 800 }))], [{}, {}], 3) as any;
    for (const u of b.units.slice(1)) u.cd = 999;
    for (let i = 0; i < 200; i++) stepBattle(b, []);
    expect(b.units.slice(1).filter((u: any) => u.hp < u.mh).length).toBeGreaterThanOrEqual(2);
  });
});

describe("start", () => {
  it("250k and two fortified MG nests each, spread over the width, out of each other's reach", () => {
    const b = createMatch(1);
    expect(b.money).toEqual([250_000, 250_000]);
    expect(b.units.map((u: any) => [u.t, u.team, u.x, u.y])).toEqual([["mgx", 0, 2880, RT.h * 0.25], ["mgx", 0, 2880, RT.h * 0.75], ["mgx", 1, RT.w - 2880, RT.h * 0.75], ["mgx", 1, RT.w - 2880, RT.h * 0.25]]);
    // together the two circles of a side cover the whole width at their x
    expect(RT.h / 4).toBeLessThanOrEqual(UNITS.mgx.r);
    expect(UNITS.mgx.hp).toBe(UNITS.mg.hp * 1.5);
    expect([UNITS.mgx.r, UNITS.mg.r]).toEqual([1350, 900]);
    expect(FORT_CARDS).not.toContain("mgx"); // cannot be bought
    rtAdvance(b, b.tick + 600);
    expect(b.units.every((u: any) => u.hp === u.mh)).toBe(true);
  });
  it("artillery cannot shoot what is closer than 500, so riflemen and gangsters finish it off", () => {
    for (const w of ["ak", "uzi"]) {
      const b = createMatch(2);
      b.units.length = 0;
      const at = (id: number, t: string, team: number, x: number, extra = {}) => ({ id, t, team, x, y: 800, hp: 1, mh: 1, cd: 0.5, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, ...extra });
      const c = createBattle([[{ id: 1, t: "mor", team: 0, x: 1000, y: 800 }], [0, 1, 2, 3, 4, 5].map((i) => ({ id: 2 + i, t: "sol", w, team: 1, x: 1450, y: 650 + i * 60 }))], [{}, {}], 4) as any;
      c.rt = true; c.w = RT.w; c.airLine = 280; c.over = false;
      for (const u of c.units) u.empty = false;
      for (let i = 0; i < 40 * 60 && !c.units.find((u: any) => u.id === 1).dead; i++) stepBattle(c, []); // up to its death: the wreck fire (Ben 19.12.2026) burns whoever walks on after that
      expect(c.units.find((u: any) => u.id === 1).dead).toBe(true);
      expect(c.units.filter((u: any) => u.team === 1 && u.hp < u.mh)).toEqual([]);
    }
  });
});

describe("lifetime", () => {
  it("a spawned unit leaves after RT.lifeCycles ticks (7 = 140 s) without a corpse; emplacements stay; at most that many waves are alive", () => {
    const b = createMatch(7);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    b.queue[0] = { kol: 1 };
    b.oil = [0, 0]; // without oil the tanks stand, so none of them reaches the enemy end
    b.units = b.units.filter((u: any) => u.team === 0); // nobody to fight
    const rifles = () => b.units.filter((u: any) => u.t === "kol" && !u.dead);
    rtAdvance(b, b.tick + RT.ticks * RT.lifeCycles + 10);
    const first = rifles()[0];
    expect(RT.lifeCycles).toBe(7);
    expect(rifles().length).toBe(RT.lifeCycles);
    const ev: any[] = [];
    while (b.tick < RT.ticks * (RT.lifeCycles + 1)) rtStep(b, ev);
    expect(ev.filter((e) => e.k === "expire").map((e) => e.u)).toEqual([first]);
    expect(b.units.includes(first)).toBe(false);
    expect(rifles().length).toBe(RT.lifeCycles);
    expect(b.units.filter((u: any) => u.t === "mgx").length).toBe(2);
  });
  it("marches faster while no enemy is near", () => {
    const c = createBattle([[{ id: 1, t: "sol", w: "ak", team: 0, x: 500, y: 800 }], []], [{}, {}], 3) as any;
    c.rt = true; c.w = RT.w; c.airLine = 280; c.over = false;
    c.units[0].empty = false;
    for (let i = 0; i < 60; i++) stepBattle(c, []);
    expect(c.units[0].x - 500).toBeCloseTo(65 + MARCH_ADD, 0);
  });
});

describe("march speed", () => {
  it("stays boosted until an enemy is within the unit's own range plus 300", () => {
    const speed = (gap: number) => {
      const c = createBattle([[{ id: 1, t: "sol", w: "ak", team: 0, x: 500, y: 800 }], [{ id: 2, t: "mg", team: 1, x: 500 + gap, y: 800 }]], [{}, {}], 3) as any;
      c.rt = true; c.w = 8640; c.airLine = 280; c.over = false;
      c.units[1].cd = 999;
      for (const u of c.units) u.empty = false;
      for (let i = 0; i < 30; i++) stepBattle(c, []);
      return (c.units[0].x - 500) * 2;
    };
    expect(speed(1400)).toBeCloseTo(65 + MARCH_ADD, 0); // in sight, but further than 700 + 500
    expect(speed(980)).toBeCloseTo(65, 0);
  });
});

describe("patch 14.12.", () => {
  const field = (units: any[]) => {
    const c = createBattle([units.filter((u) => u.team === 0), units.filter((u) => u.team === 1)], [{}, {}], 5) as any;
    c.rt = true; c.w = 8640; c.airLine = 280; c.over = false;
    for (const u of c.units) u.empty = false;
    return c;
  };
  it("marching units walk round an emplacement in their way instead of sticking to it", () => {
    for (const t of ["mgx", "mor", "pak"]) for (const dy of [0, 6, -10]) {
      const c = field([{ id: 1, t, team: 0, x: 1500, y: 1688 }, { id: 2, t: "sol", w: "pzf", team: 0, x: 1200, y: 1688 + dy }, { id: 3, t: "kol", team: 0, x: 1100, y: 1688 - dy }]);
      for (let i = 0; i < 14 * 60; i++) stepBattle(c, []);
      expect(c.units[1].x).toBeGreaterThan(1700);
      expect(c.units[2].x).toBeGreaterThan(1700);
    }
  });
  it("men walk round a standing vehicle, and a row of them, instead of shoving it along", () => {
    for (const row of [[0], [-140, 0, 140]]) {
      const tanks = row.map((dy, i) => ({ id: 10 + i, t: "kol", team: 0, x: 1500, y: 1688 + dy }));
      const c = field([...tanks, { id: 2, t: "sol", w: "ak", team: 0, x: 1200, y: 1688 }]);
      for (const u of c.units) if (u.t === "kol") u.cons = 1e9; // held where it is
      for (let i = 0; i < 8 * 60; i++) stepBattle(c, []);
      for (const u of c.units.filter((v: any) => v.t === "kol")) expect([u.x, u.y]).toEqual([1500, 1688 + row[u.id - 10]]);
      expect(c.units.find((v: any) => v.id === 2).x).toBeGreaterThan(1700);
    }
  });
  it("vehicles never drive into each other: they keep the room of their hulls and line up side by side", () => {
    const c = field([...["mas", "mas", "kol", "tec", "mini"].map((t, i) => ({ id: 1 + i, t, team: 0, x: 900 + 30 * i, y: 1650 + 20 * i })), { id: 9, t: "mg", team: 1, x: 4200, y: 1688 }]);
    for (const u of c.units) u.hp = u.mh = 1e9;
    for (let t = 0; t < 30 * 60; t++) {
      stepBattle(c, []);
      if (t < 90) continue; // they start on one spot
      const v = c.units.filter((u: any) => BODY[u.t as keyof typeof BODY]);
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) expect(hullRoom(v[i], v[j]).room).toBeGreaterThan(0);
    }
  });
  it("also next to the side line", () => {
    const c = field([{ id: 1, t: "mgx", team: 0, x: 1500, y: 40 }, { id: 2, t: "sol", w: "ak", team: 0, x: 1200, y: 30 }]);
    for (let i = 0; i < 8 * 60; i++) stepBattle(c, []);
    expect(c.units[1].x).toBeGreaterThan(1700);
  });
  it("the fortified nest has no sight and never turns: it only fires at what is in range", () => {
    const c = field([{ id: 1, t: "mgx", team: 0, x: 2000, y: 1688 }, { id: 2, t: "mg", team: 1, x: 2000 + 1500, y: 1688 + 300 }]);
    c.units[1].cd = 999;
    for (let i = 0; i < 3 * 60; i++) stepBattle(c, []);
    expect(c.units[1].hp).toBe(c.units[1].mh); // 1530 away: out of range, the nest does not even look at it
    expect(c.units[0].tg ?? null).toBeNull();
    c.units[1].x = 2000 + 800;
    for (let i = 0; i < 3 * 60; i++) stepBattle(c, []);
    expect(c.units[1].hp).toBeLessThan(c.units[1].mh); // 854 away: in range
    expect(c.units[0].a ?? 0).toBe(0); // still facing the enemy end
  });
  it("new numbers", () => {
    expect([WEAPONS.snp.s, WEAPONS.flame.r, WEAPONS.flame.hp, WEAPONS.pzf.r, WEAPONS.pzf.d, WEAPONS.jav.cd, WEAPONS.jav.d]).toEqual([50, 700, 200, 800, 200, 8, 450]);
  });
});

describe("GNSS licence (fog of war)", () => {
  beforeAll(() => { (RT as any).fog = true; }); afterAll(() => { (RT as any).fog = true; }); // the rule rests while the fog is out of the game (nebel-aus.test.ts)
  it("needs the satellite station, costs 5.000 per second and lapses without money", () => {
    const b = createMatch(5);
    expect(rtApply(b, 0, { type: "gnss", on: true })).toBe("bad"); // no satellite station
    b.money[0] = 1_000_000; b.chips = [1e6, 1e6];
    expect(rtApply(b, 0, { type: "build", key: "sat" })).toBeNull();
    finish(b);
    expect(rtApply(b, 0, { type: "gnss", on: true })).toBeNull();
    const m0 = b.money[0], m1 = b.money[1];
    for (let i = 0; i < 60; i++) rtStep(b);
    expect(Math.round(b.money[1] - m1 - (b.money[0] - m0))).toBe(RT.gnssCost); // exactly the licence more than the other side
    b.money[0] = 10;
    const ev: { k: string }[] = [];
    for (let i = 0; i < RT.payTicks; i++) rtStep(b, ev); // the next booking of money
    expect(b.gnss[0]).toBe(false);
    expect(ev.some((e) => e.k === "gnssOff")).toBe(true);
    expect(rtApply(b, 0, { type: "gnss", on: false })).toBeNull();
  });
});

describe("air strike cooldown", () => {
  it("a team waits 30 s between two air strikes", () => {
    const b = createMatch(6);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    expect(rtApply(b, 0, { type: "strike", x: 6000, y: 1500 })).toBeNull();
    expect(rtApply(b, 0, { type: "strike", x: 6000, y: 1500 })).toBe("cool");
    for (let i = 0; i < RT.strikeCool; i++) rtStep(b);
    expect(rtApply(b, 0, { type: "strike", x: 6000, y: 1500 })).toBeNull();
  });
});

describe("speed of the match", () => {
  it("counts ticks from the last change of speed", async () => {
    // @ts-ignore plain JS module
    const { clockTick } = await import("../public/rt.js");
    const c = { startAt: 1000, speed: 1, speedAt: 0, speedTick: 0 };
    expect(clockTick(c, 3000)).toBe(120);
    Object.assign(c, { speedTick: clockTick(c, 3000), speedAt: 3000, speed: 3 });
    expect(clockTick(c, 3000)).toBe(120);
    expect(clockTick(c, 4000)).toBe(300);
  });
});

describe("money in steps of 0.2 s", () => {
  it("books the income every RT.payTicks ticks, not in between", () => {
    const b = createMatch(9);
    let last = b.money[0], changes = 0;
    for (let i = 0; i < 60; i++) { rtStep(b); if (b.money[0] !== last) { changes++; last = b.money[0]; } }
    expect(changes).toBe(60 / RT.payTicks); // five bookings in one second
  });
});

describe("infantry always hits", () => {
  it("every rifle and Hoodlum bullet hits a target standing at the edge of range", () => {
    for (const [w, dist, dmg, cd] of [["ak", 480, 15, 0.5], ["uzi", 290, 3.25, 0.065]] as const) {
      const b = createMatch(3); b.units = [];
      const base = { cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, hp: 1e6, mh: 1e6 };
      b.units.push({ ...base, id: 1, t: "sol", w, team: 0, x: 4000, y: 1600 });
      b.units.push({ ...base, id: 2, t: "sol", w: "ak", team: 1, x: 4000 + dist, y: 1600 });
      let shots = 0;
      for (let i = 0; i < 600; i++) {
        const ev: { k: string; u?: { team: number } }[] = [];
        b.units[0].x = 4000; b.units[1].x = 4000 + dist; b.units[1].cd = 1e9;
        rtStep(b, ev);
        for (const e of ev) if (e.k === "fire" && e.u?.team === 0) shots++;
      }
      for (let i = 0; i < 60; i++) { b.units[0].cd = 1e9; b.units[1].cd = 1e9; rtStep(b); } // the last bullets arrive
      expect(Math.round((1e6 - b.units[1].hp) / dmg)).toBe(shots);
      expect(shots).toBeGreaterThan(8 / cd);
    }
  });
});

describe("guns always hit", () => {
  it("MG nest, MiG tank, tank and anti-tank gun hit a moving target with every shot", () => {
    for (const [t, tgt, dist, dm] of [["mg", "sol", 650, 13], ["mini", "sol", 700, 5], ["kol", "kol", 550, 400], ["pak", "kol", 600, 200]] as const) {
      const b = createMatch(4); b.units = [];
      const base = { cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, hp: 1e7, mh: 1e7 };
      b.units.push({ ...base, id: 1, t, team: 0, x: 4000, y: 1600, a: 0, ta: 0 });
      b.units.push({ ...base, id: 2, t: tgt, w: tgt === "sol" ? "ak" : undefined, team: 1, x: 4000 + dist, y: 1600, a: Math.PI });
      let shots = 0;
      for (let i = 0; i < 900; i++) {
        const ev: { k: string; u?: { team: number } }[] = [];
        b.units[0].x = 4000; b.units[1].x = 4000 + dist; b.units[1].y = 1600 + 200 * Math.sin(i / 60); b.units[1].cd = 1e9;
        if (i > 840) b.units[0].cd = 1e9; // the last shots arrive
        rtStep(b, ev);
        for (const e of ev) if (e.k === "fire" && e.u?.team === 0) shots++;
      }
      expect(shots).toBeGreaterThan(0);
      expect((1e7 - b.units[1].hp) / Math.max(1, dm - Math.max(0, armorOf(tgt) - penOf(t)))).toBeCloseTo(shots, 5) /* Panzerung (Ben 21.12.2026) */;
    }
  });
});

describe("helicopter salvo", () => {
  it("fires three rounds of 20 close together, then pauses", () => {
    const b = createMatch(6); b.units = [];
    const base = { cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, hp: 1e6, mh: 1e6 };
    b.units.push({ ...base, id: 1, t: "dro", team: 0, x: 4000, y: 1600 });
    b.units.push({ ...base, id: 2, t: "kol", team: 1, x: 4400, y: 1600, a: Math.PI });
    const fires: number[] = [];
    for (let i = 0; i < 80; i++) {
      const ev: { k: string; u?: { team: number } }[] = [];
      b.units[1].cd = 1e9; rtStep(b, ev);
      for (const e of ev) if (e.k === "fire" && e.u?.team === 0) fires.push(b.tick);
    }
    expect(fires.length).toBe(6); // two salvos
    expect(fires[1] - fires[0]).toBeLessThan(10); // 0.1 s apart
    expect(fires[3] - fires[2]).toBeGreaterThan(25); // the pause
    expect(1e6 - b.units[1].hp).toBe(6 * (20 - Math.max(0, armorOf("kol") - penOf("dro")))); // Panzerung 10 (Ben 21.12.2026)
  });
});

describe("a bullet only hits its own target", () => {
  it("vanishes when its target is gone, and never flies on into the unit behind", () => {
    const b = createMatch(8, { city: false }); b.units = [];
    const base = { cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, hp: 1e6, mh: 1e6 };
    b.units.push({ ...base, id: 1, t: "sol", w: "ak", team: 0, x: 4000, y: 1600 });
    b.units.push({ ...base, id: 2, t: "sol", w: "ak", team: 1, x: 4450, y: 1600, cd: 1e9 });
    b.units.push({ ...base, id: 3, t: "sol", w: "ak", team: 1, x: 4470, y: 1600, cd: 1e9 });
    while (!b.bullets.length) rtStep(b); // the first shot is in the air
    b.units[0].cd = 1e9;
    b.units[1].dead = true; b.units[1].hp = 0; // its target dies before it arrives
    const hp = [b.units[1].hp, b.units[2].hp];
    for (let i = 0; i < 60; i++) rtStep(b);
    expect(b.bullets.length).toBe(0);
    expect(b.units.find((u) => u.id === 3)!.hp).toBe(hp[1]);
  });
});

describe("construction time", () => {
  it("lets an emplacement shoot and a building work only after 5 s", () => {
    const b = createRt(21);
    b.money = [10_000_000, 10_000_000]; b.chips = [1e6, 1e6];
    const base = { cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, hp: 1e6, mh: 1e6 };
    b.units.push({ ...base, id: 900, t: "sol", w: "ak", team: 0, x: 2000, y: 1600, cd: 1e9 });
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 1500, y: 1600 })).toBeNull();
    b.units.push({ ...base, id: 901, t: "sol", w: "ak", team: 1, x: 2100, y: 1600, cd: 1e9 });
    expect(rtApply(b, 0, { type: "build", key: "chip" })).toBeNull();
    const nest = b.units.find((u: any) => u.t === "mg");
    for (let i = 0; i < RT.buildTicks - 1; i++) rtStep(b);
    expect([nest.cons, b.chip[0], b.units.find((u: any) => u.id === 901).hp]).toEqual([1, false, 1e6]);
    const ev: any[] = [];
    rtStep(b, ev);
    expect(ev.filter((e) => e.k === "built").length).toBe(2);
    for (let i = 0; i < 60; i++) rtStep(b);
    expect(b.chip[0]).toBe(true);
    expect(b.units.find((u: any) => u.id === 901).hp).toBeLessThan(1e6);
  });
});

describe("targeting emplacements", () => {
  it("a unit whose locked target ran off turns to a nearer emplacement instead of chasing past it", () => {
    const b: any = createBattle([[{ id: 1, t: "sol", w: "ak", team: 0, x: 2000, y: 1600, crew: [] }], [{ id: 2, t: "sol", w: "uzi", team: 1, x: 2600, y: 1600, crew: [] }, { id: 3, t: "mg", team: 1, x: 2000, y: 2400, crew: [] }]] as any, [{}, {}], 1);
    b.rt = true; b.w = 8640; b.airLine = 280; b.over = false;
    for (const u of b.units) { u.empty = false; u.hp = u.mh = 1e6; }
    const [me, runner] = b.units;
    stepBattle(b, []);
    runner.x = 3600;
    const y0 = me.y;
    for (let i = 0; i < 30; i++) stepBattle(b, []);
    expect(me.y).toBeGreaterThan(y0 + 10); // heading for the nest
  });
});

describe("research center", () => {
  it("is bought once, needs the building and works on units already in the field", () => {
    const b: any = createRt(21);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    give(b, 0, "uzi", 1);
    give(b, 0, "kol", 1);
    run(b, 20);
    const [man, tank] = ["sol", "kol"].map((t) => mine(b, 0).find((u: any) => u.t === t));
    const hp = [man.mh, tank.mh];
    expect(rtApply(b, 0, { type: "research", key: "diy" })).toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "diy" })).toBe("built"); // already under way
    rtAdvance(b, b.tick + RT.researchTicks + 1);
    expect(rtApply(b, 0, { type: "research", key: "westen" })).toBeNull();
    rtAdvance(b, b.tick + RT.researchTicks - 1);
    expect(man.mh).toBe(hp[0]); // not yet
    rtAdvance(b, b.tick + 2);
    expect([man.mh, tank.mh]).toEqual([hp[0] * 1.3, hp[1]]);
    expect(rtApply(b, 0, { type: "research", key: "armor" })).toBe("bad"); // active armor is gone (Bene 19.12.2026)
  });
  it("changes weapons, income and oil output", () => {
    const b: any = createRt(22);
    b.lab[0] = true;
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    b.workers[0] = 2;
    b.oilLv[0] = 1;
    const before = [rate(b, 0), oilRate(b, 0)];
    expect(rtApply(b, 0, { type: "research", key: "diy" })).toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "napalm" })).toBeNull(); // two researches at a time (Bene 23.12.2026)
    expect(rtApply(b, 0, { type: "research", key: "combat" })).toBe("busy"); // the third one waits
    for (const key of ["diy", "napalm", "combat"]) { rtAdvance(b, b.tick + 3000); if (!b.research[0][key]) expect(rtApply(b, 0, { type: "research", key })).toBeNull(); }
    rtAdvance(b, b.tick + 3000);
    expect(rate(b, 0)).toBe(before[0]);
    expect(oilRate(b, 0)).toBe(before[1]);
    const s = (w: string, team = 0) => statsFor(b, { t: "sol", w, team });
    expect([s("ak").r, s("ak").s, s("flame").d]).toEqual([850, 75, 6.25]);
    expect(s("uzi").cd).toBeCloseTo(0.065 / 1.2, 9);
    expect(s("ak", 1).r).toBe(750);
  });
});

describe("EMP", () => {
  it("strikes after 3 s for 15 s: units inside crawl and lock-on weapons are dead", () => {
    const b: any = createRt(23);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    give(b, 0, "kol", 1);
    run(b, 20);
    const tank = mine(b, 0).find((u: any) => u.t === "kol");
    expect(rtApply(b, 0, { type: "emp", x: tank.x + 450, y: tank.y })).toBeNull();
    expect(rtApply(b, 0, { type: "emp", x: tank.x, y: tank.y })).toBe("cool");
    expect(jammed(b, tank)).toBe(false);
    run(b, 4);
    expect(jammed(b, tank)).toBe(true);
    const x = tank.x;
    run(b, 1);
    expect(tank.x - x).toBeGreaterThan(0);
    expect(tank.x - x).toBeCloseTo((UNITS.kol.s + MARCH_ADD) * 0.25, 0); // a quarter of its marching speed
    run(b, 15);
    expect(jammed(b, tank)).toBe(false);
  });
  it("keeps Stinger and Javelin from firing", () => {
    for (const w of ["pzf", "jav"]) {
      const b: any = createRt(24);
      const foe = w === "pzf" ? { t: "dro" } : { t: "kol" };
      const n: any = createBattle([[{ id: 9001, t: "sol", w, team: 0, x: 4000, y: 1600 }], [{ id: 9002, ...foe, team: 1, x: 4400, y: 1600 }]] as any, [{}, {}], 1);
      for (const u of n.units) { u.hp = u.mh = 1e6; b.units.push(u); }
      n.units[1].cd = 1e9;
      b.emps = [{ id: 1, team: 1, x: 4000, y: 1600, tick: b.tick - 200 }];
      run(b, 8);
      expect(n.units[1].hp).toBe(1e6);
    }
  });
});

describe("queue", () => {
  it("takes up to five out of the order at once", () => {
    const b: any = createRt(25);
    give(b, 0, "uzi", 3);
    expect(rtApply(b, 0, { type: "queue", key: "uzi", d: -1, n: 5 })).toBeNull();
    expect(b.queue[0].uzi).toBe(0);
    expect(b.money[0]).toBe(RT.start - 3 * cardPrice("uzi") + 3 * refund("uzi"));
  });
});

describe("money cheats", () => {
  it("takes money away again, but not below zero", () => {
    const b: any = createRt(27);
    b.money[0] = 1_500_000; b.chips = [1e6, 1e6];
    const take = { type: "give", res: "money", amount: -1_000_000, to: 0 };
    expect(rtApply(b, 0, take)).toBeNull();
    expect(b.money[0]).toBe(500_000);
    expect(rtApply(b, 0, take)).toBeNull();
    expect(b.money[0]).toBe(0);
    expect(rtApply(b, 0, { type: "give", res: "oil", amount: -5, to: 0 })).toBe("bad");
  });
});

describe("fog of war in the rules", () => {
  beforeAll(() => { (RT as any).fog = true; }); afterAll(() => { (RT as any).fog = true; }); // the rule rests while the fog is out of the game (nebel-aus.test.ts)
  const meet = (gnss: boolean, scout: boolean) => {
    const b: any = createRt(28);
    const at = (id: number, team: number, t: string, x: number, w?: string) => ({ id, team, t, w, x, y: 1600 });
    const n: any = createBattle([[at(1, 0, "sol", 3600, "snp"), ...(scout ? [at(3, 0, "sol", 4300, "snp")] : [])], [at(2, 1, "sol", 6000, "ak")]] as any, [{}, {}], 1);
    for (const u of n.units) { u.cd = 1e9; b.units.push(u); }
    b.gnss = [gnss, false];
    rtStep(b, []);
    return n.units.find((u: any) => u.id === 2).hid;
  };
  it("hides an enemy deep in the fog until a unit comes near or the licence runs", () => {
    expect(meet(false, false)).toBe(true);
    expect(meet(false, true)).toBe(false);
    expect(meet(true, false)).toBe(false);
  });
});

describe("Javelin against aircraft", () => {
  it("shoots a helicopter down, and the Stinger is gone from the shop", () => {
    const b: any = createRt(30);
    const n: any = createBattle([[{ id: 1, t: "sol", w: "jav", team: 0, x: 4000, y: 1600 }], [{ id: 2, t: "dro", team: 1, x: 4700, y: 1600 }]] as any, [{}, {}], 1);
    n.units[1].cd = 1e9;
    for (const u of n.units) b.units.push(u);
    b.gnss = [true, false];
    b.dry = [false, true];
    run(b, 12);
    expect(n.units[1].dead).toBe(true);
    expect(rtApply(b, 0, { type: "queue", key: "pzf", d: 1 })).toBe("bad");
  });
});

describe("technical", () => {
  it("hardly drifts after a short hop from standing: a new target only just out of range", () => {
    const b: any = createRt(3);
    const add = (o: any) => { const u = { hp: 1000, mh: 1000, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, ...o }; b.units.push(u); return u; };
    const tec = add({ id: 1, t: "tec", team: 0, x: 3000, y: 1600 });
    add({ id: 2, t: "sol", w: "ak", team: 1, x: 3000 + UNITS.tec.r + 40, y: 1600, hp: 100000, mh: 100000, cons: 1e9 });
    const ev: any[] = [];
    let most = 0;
    for (let i = 0; i < 300; i++) { stepBattle(b, ev); most = Math.max(most, Math.abs(tec.yaw ?? 0)); }
    expect(most).toBeLessThan(0.1);
    expect(tec.x - 3000).toBeLessThan(120);
  });
  it("drives at its target head-on, then stands side-on and keeps its gun on it", () => {
    const b: any = createRt(3);
    const add = (o: any) => { const u = { hp: 1000, mh: 1000, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, ...o }; b.units.push(u); return u; };
    const tec = add({ id: 1, t: "tec", team: 0, x: 2000, y: 1600 }); // a long run-up earns the whole drift
    add({ id: 2, t: "sol", w: "ak", team: 1, x: 4300, y: 1600, hp: 100000, mh: 100000, cons: 1e9 });
    const ev: any[] = [];
    for (let i = 0; i < 30; i++) stepBattle(b, ev);
    expect(tec.yaw ?? 0).toBe(0);
    let fast = 0;
    for (let i = 0; i < 600 && !tec.yaw; i++) { stepBattle(b, ev); if (!tec.sk) fast = tec.v; }
    expect(fast).toBeCloseTo(UNITS.tec.s + MARCH_ADD, 0); // no slowing down before the drift
    expect(4300 - tec.x).toBeGreaterThan(UNITS.tec.r + 120);
    for (let i = 0; i < 150; i++) stepBattle(b, ev);
    expect(4300 - tec.x).toBeLessThan(UNITS.tec.r);
    expect(tec.v).toBe(0);
    expect(Math.abs(tec.yaw)).toBeCloseTo(DRIFT.yaw, 1);
    expect(tec.ga).toBeCloseTo(Math.atan2(1600 - tec.y, 4300 - tec.x), 2);
    expect(ev.filter((e) => e.k === "fire" && e.u === tec).length).toBeGreaterThan(2);

    // the next enemy in range: the truck stays as it stands, only the gun swings over
    const [a, yaw, x] = [tec.a, tec.yaw, tec.x];
    b.units.find((u: any) => u.id === 2).dead = true;
    add({ id: 3, t: "sol", w: "ak", team: 1, x: tec.x, y: tec.y + 500, hp: 100000, mh: 100000, cons: 1e9 });
    for (let i = 0; i < 60; i++) stepBattle(b, ev);
    expect([tec.a, tec.yaw, tec.x]).toEqual([a, yaw, x]);
    expect(tec.ga).toBeCloseTo(Math.PI / 2, 2);
  });
});

describe("GNSS licence lock", () => {
  it("cannot be cancelled or ordered again for 60 s", () => {
    const b: any = createRt(3);
    b.sat = [true, true];
    b.money = [1e9, 1e9]; b.chips = [1e6, 1e6];
    expect(rtApply(b, 0, { type: "gnss", on: true })).toBe(null);
    expect(rtApply(b, 0, { type: "gnss", on: false })).toBe("gnsslock");
    b.tick += RT.gnssLock;
    expect(rtApply(b, 0, { type: "gnss", on: false })).toBe(null);
    expect(rtApply(b, 0, { type: "gnss", on: true })).toBe("gnsslock");
  });
});

describe("Mastodon", () => {
  it("destroys a battle tank with one shot", () => {
    const b: any = createRt(3);
    b.city = null;
    b.money = [1e9, 1e9]; b.chips = [1e6, 1e6];
    b.units = [
      { id: 1, t: "mas", team: 0, x: 3000, y: 1500, hp: 3600, mh: 3600, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false },
      { id: 2, t: "kol", team: 1, x: 3800, y: 1500, hp: 1200, mh: 1200, cd: 9, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false },
    ];
    for (let i = 0; i < 90; i++) stepBattle(b, []);
    expect(b.units.some((u: any) => u.id === 2 && !u.dead)).toBe(false);
  });
});

describe("Mastodon gun", () => {
  it("swings only 10 degrees to a side: for a target beside it the whole hull turns first", () => {
    const b: any = createRt(3);
    b.city = null;
    b.money = [1e9, 1e9]; b.chips = [1e6, 1e6];
    b.units = [
      { id: 1, t: "mas", team: 0, x: 3000, y: 1500, a: 0, hp: 3600, mh: 3600, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false },
      { id: 2, t: "kol", team: 1, x: 3000, y: 2300, hp: 1200, mh: 1200, cd: 30, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false },
    ];
    const mas = b.units[0];
    let first = -1, widest = 0;
    for (let i = 0; i < 60 * 10; i++) {
      stepBattle(b, []);
      widest = Math.max(widest, Math.abs(mas.go ?? 0));
      if (first < 0 && mas.cd > 0) first = i;
    }
    expect(widest).toBeLessThanOrEqual(MAS.arc + 1e-9);
    expect(first / 60).toBeGreaterThan(3); // a quarter turn of the hull takes its time
    expect(b.units.find((u: any) => u.id === 2).dead).toBe(true);
  });
});

describe("oil of vehicles that are gone", () => {
  it("is not burned after reaching the enemy base, being destroyed or expiring", () => {
    const b: any = createRt(31);
    b.money[0] = 10_000_000; b.chips = [1e6, 1e6];
    give(b, 0, "kol", 1);
    run(b, 20);
    const tank = mine(b, 0).find((u: any) => u.t === "kol");
    const demand = () => oilDemand(b, 0);
    expect(demand()).toBeGreaterThan(0);
    tank.x = RT.w - 10; // into the enemy end strip: used up
    rtAdvance(b, b.tick + 2);
    expect(tank.home).toBe(true);
    expect(demand()).toBe(0);
    tank.home = false; tank.dead = true;
    expect(demand()).toBe(0);
    tank.dead = false; tank.born = b.tick - RT.lifeCycles * RT.ticks; // its time is up at the next tick of the ticker
    rtAdvance(b, b.tick + RT.ticks);
    expect(b.units).not.toContain(tank);
  });
});

describe("fortification levels", () => {
  it("one emplacement is upgraded against money, no research (Bene 19.12.2026): level 2 of the MG nest 200.000 (Bene 23.12.2026), level 3 the whole card price", () => {
    const b: any = createRt(22, { houses: false });
    b.money[0] = 50_000_000;
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    run(b, 20);
    (b.units.find((x: any) => x.team === 0 && x.t === "sol") as any).x = RT.w - 1000;
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: RT.w - 1100, y: 800 })).toBeNull();
    run(b, 5);
    const nest = () => b.units.find((u: any) => u.t === "mg" && u.team === 0 && !u.dead && UNITS.mg.bld);
    const hp0 = nest().mh, price = cardPrice("mg"), id = nest().id;
    expect(Object.hasOwn(RT.research, "fort2")).toBe(false);
    let m = b.money[0];
    expect(rtApply(b, 0, { type: "fortup", id })).toBeNull();
    expect(m - b.money[0]).toBe(200_000);
    expect(rtApply(b, 0, { type: "fortup", id })).toBe("bad"); // already ordered this tick
    run(b, 2);
    expect(nest().lv).toBe(2);
    expect(nest().mh).toBeCloseTo(hp0 * 1.35, 3);
    m = b.money[0];
    expect(rtApply(b, 0, { type: "fortup", id })).toBeNull();
    expect(m - b.money[0]).toBe(price);
    run(b, 2);
    expect(nest().lv).toBe(3);
    expect(nest().mh).toBeCloseTo(hp0 * 1.8, 3);
    expect(rtApply(b, 0, { type: "fortup", id })).toBe("bad"); // the top level
    expect(rtApply(b, 1, { type: "fortup", id })).toBe("bad"); // not the enemy's
    expect(cardPrice("mg")).toBe(price);
  });
});

it("ignite is an order the server stamps (\"Tauziehen\"); the other modes refuse it", () => {
  expect(rtEntry(5, 1, { type: "ignite", x: 1 })).toEqual({ tick: 5, team: 1, a: { type: "ignite" } });
  expect(rtApply(createMatch(1, { city: false }), 0, { type: "ignite" })).toBe("bad");
});
