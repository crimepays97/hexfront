// Two against two (V586, docs/packages/zwei-gegen-zwei.md): four players, two sides, each partner with his own half of the base.
import { describe, expect, it } from "vitest";
import { createRt, fortCheck, maxQueueOf, queueTotal, rate, RT, rtAdvance, rtApply, rtEntry, rtPreview, rtSchedule, sample, sitePos, spawnRange, worksPos } from "../public/rt.js";
import { botPlan, botReact } from "../public/rt-bot.js";
import { matchStats } from "../public/match-stats.js";
import { houseTaken } from "../public/house-up.js";

const FACS = ["aegis", "krasny", "cartel", "freedom"];
const duo = (o: any = {}) => createRt(7, { players: 4, factions: FACS, ...o }) as any;
const own = (b: any, p: number) => b.units.filter((u: any) => u.own === p);

describe("two against two", () => {
  it("gives every player his own money, faction and start nest, two on each side", () => {
    const b = duo();
    expect(b.money).toEqual([RT.start, RT.start, RT.start, RT.start]);
    expect(b.factions).toEqual(FACS);
    for (const p of [0, 1, 2, 3]) {
      const nests = own(b, p).filter((u: any) => u.t === "mgx");
      expect(nests.length).toBe(1);
      expect(nests[0].team).toBe(p % 2);
      const [lo, hi] = spawnRange(p, true);
      expect(nests[0].y).toBeGreaterThan(lo); expect(nests[0].y).toBeLessThan(hi);
    }
  });

  it("holds 20 places per player, 30 one against one", () => {
    const b = duo({ houses: false });
    b.money.fill(9e8); b.oil.fill(9e8); b.chips.fill(9e6);
    expect(maxQueueOf(b, 0)).toBe(20);
    expect(maxQueueOf(createRt(7, { houses: false }), 0)).toBe(30);
    for (let i = 0; i < 20; i++) expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBe("queue");
    expect(rtApply(b, 2, { type: "queue", key: "uzi", d: 1 })).toBeNull(); // the partner has his own order
    expect(queueTotal(b.queue[2])).toBe(1);
  });

  it("keeps what a player buys, builds and researches to himself", () => {
    const b = duo({ houses: false });
    b.money.fill(9e6);
    expect(rtApply(b, 0, { type: "build", key: "sat" })).toBeNull();
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(b.money[2]).toBe(9e6);
    rtAdvance(b, RT.buildTicks + 10);
    expect(b.sat).toEqual([true, false, false, false]);
    expect(rate(b, 0)).not.toBe(rate(b, 2));
    expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBe("faction"); // the card of the partner's faction
  });

  it("lets every player spawn only in his own half, at most up to the middle", () => {
    const b = duo({ houses: false });
    const KEY = ["ak", "rek", "uzi", "gue"];
    b.money.fill(9e8);
    for (const p of [0, 1, 2, 3]) {
      const [lo, hi] = spawnRange(p, true);
      expect(hi - lo).toBe(RT.h / 2);
      for (const y of [0, RT.h / 2, RT.h]) { rtApply(b, p, { type: "spawn", y }); expect(b.spawnY[p]).toBeGreaterThanOrEqual(lo + RT.spawnHalf); expect(b.spawnY[p]).toBeLessThanOrEqual(hi - RT.spawnHalf); }
      rtApply(b, p, { type: "spawn", y: lo === 0 ? RT.h : 0 }); // as close to the partner as it goes
      for (let i = 0; i < 9; i++) rtApply(b, p, { type: "queue", key: KEY[p], d: 1 });
    }
    expect(spawnRange(0, true)).not.toEqual(spawnRange(2, true));
    expect(spawnRange(1, true)).not.toEqual(spawnRange(3, true));
    const ev: any[] = [];
    rtAdvance(b, RT.ticks + 1, ev);
    for (const e of ev.filter((x) => x.k === "spawn")) { const [lo, hi] = spawnRange(e.u.own, true); expect(e.u.y).toBeGreaterThanOrEqual(lo - 5); expect(e.u.y).toBeLessThanOrEqual(hi + 5); }
    expect(new Set(ev.filter((x) => x.k === "spawn").map((e) => e.u.own))).toEqual(new Set([0, 1, 2, 3]));
  });

  it("allows the large tunnel exit (a spawn point) only in the own half", () => {
    const b = duo({ houses: false, factions: ["freedom", "krasny", "freedom", "aegis"] });
    b.money.fill(9e8);
    b.units.push({ ...own(b, 0)[0], id: 999, t: "sol", w: "gue", own: 2, x: 3000, y: 4000 });
    expect(fortCheck(b, 0, { key: "tex", x: 1000, y: RT.h / 2 + 500 })).toBe("lane");
    expect(fortCheck(b, 0, { key: "tex", x: 1000, y: RT.h / 2 - 500 })).toBeNull();
    expect(fortCheck(b, 2, { key: "tex", x: 1000, y: RT.h / 2 + 500 })).toBeNull();
  });

  it("puts the buildings of partners side by side, each inside his half", () => {
    for (const p of [0, 1, 2, 3]) {
      const [lo, hi] = spawnRange(p, true);
      for (const at of [...["oil", "chip", "sat", "meth", "silo"].map((k) => sitePos(p, k, true)), ...["factory", "airfield", "hq"].map((k) => worksPos(p, k, true))]) {
        expect(at.y).toBeGreaterThan(lo); expect(at.y).toBeLessThan(hi);
        expect(p % 2 ? at.x > RT.w : at.x < 0).toBe(true);
      }
    }
  });

  it("partners never fight each other and win together", () => {
    const b = duo({ houses: false });
    b.money.fill(9e8);
    for (let i = 0; i < 6; i++) { rtApply(b, 0, { type: "queue", key: "ak", d: 1 }); rtApply(b, 2, { type: "queue", key: "uzi", d: 1 }); }
    const ev: any[] = [];
    rtAdvance(b, RT.ticks + 600, ev);
    const team = new Map(b.units.map((u: any) => [u.id, u.team]));
    for (const u of b.units) if (u.tg) expect(team.get(u.tg)).not.toBe(u.team);
    expect(ev.some((e) => e.k === "death")).toBe(false);
    b.town[0] = 5000;
    rtAdvance(b, b.tick + 2, ev);
    expect(b.winner).toBe(0);
  });

  it("only the owner commands his units and emplacements", () => {
    const b = duo({ houses: false });
    b.money.fill(9e8);
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    rtAdvance(b, RT.ticks + 1);
    const u = own(b, 0).find((q: any) => q.t === "sol");
    expect(rtApply(b, 2, { type: "tac", ids: [u.id], mode: 1 })).toBe("bad");
    expect(rtApply(b, 0, { type: "tac", ids: [u.id], mode: 1 })).toBeNull();
    rtAdvance(b, RT.ticks + 400);
    expect(rtApply(b, 0, { type: "fort", key: "mg", x: 300, y: 600 })).toBeNull();
    const mg = own(b, 0).find((q: any) => q.t === "mg");
    expect(rtApply(b, 2, { type: "demolish", id: mg.id })).toBe("bad");
    expect(rtApply(b, 0, { type: "demolish", id: mg.id })).toBeNull();
  });

  it("two Cartel partners each have their own boss, never in the same house", () => {
    const b = duo({ factions: ["cartel", "aegis", "cartel", "aegis"] });
    expect(b.units.filter((u: any) => u.w === "bos").map((u: any) => u.own).sort()).toEqual([0, 2]);
    b.hz.own.fill(0);
    expect(rtApply(b, 0, { type: "bossmove", k: 0 })).toBeNull();
    b.hz.inside[2] = { k: 1, u: {}, sid: -1, at: 0 };
    expect(rtApply(b, 0, { type: "bossmove", k: 1 })).toBe("bad");
  });

  it("a captured roof emplacement goes to the partner who stands closest", () => {
    const b = duo();
    const bb = b.hz.bb[0], cx = (bb[0] + bb[1]) / 2, cy = (bb[2] + bb[3]) / 2;
    const gun = { ...own(b, 0)[0], id: 900, t: "mg", roof: b.hz.mem[0][0], own: 1, team: 1 };
    b.units.push(gun, { ...gun, id: 901, t: "sol", w: "uzi", roof: undefined, own: 2, team: 0, x: cx, y: cy });
    houseTaken(b, 0, 0);
    expect([gun.team, gun.own]).toEqual([0, 2]);
  });

  it("the preview of one player leaves the match and the partner alone", () => {
    const b = duo({ houses: false });
    const p = rtPreview(b, 2, [{ type: "queue", key: "uzi", d: 1 }]) as any;
    expect(p.queue[2].uzi).toBe(1);
    expect(b.queue[2].uzi).toBeUndefined();
    expect(p.money[2]).toBeLessThan(b.money[2]);
    expect(p.money[0]).toBe(b.money[0]);
  });

  it("log entries carry the player 0 to 3; one against one a third player is refused", () => {
    expect(rtEntry(5, 3, { type: "worker" })).toEqual({ tick: 5, team: 3, a: { type: "worker" } });
    expect(rtEntry(5, 4, { type: "worker" })).toBeNull();
    expect(rtApply(createRt(1, { houses: false }), 2, { type: "worker" })).toBe("bad");
  });

  it("four bots play the same match twice, and the statistics add up the partners", () => {
    const run = () => {
      const b = duo(), memo = [{}, {}, {}, {}];
      let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      while (b.tick < 5 * RT.ticks) {
        if (b.tick % RT.ticks === RT.ticks - 200) for (const p of [0, 1, 2, 3]) for (const a of botPlan(b, p, rnd, "medium", memo[p])) rtSchedule(b, p, a);
        if (b.tick % 400 === 0) for (const p of [0, 1, 2, 3]) for (const a of botReact(b, p, rnd, "hard", memo[p])) rtSchedule(b, p, a);
        rtAdvance(b, b.tick + 20);
      }
      return b;
    };
    const a = run(), c = run();
    const sum = (b: any) => JSON.stringify([b.money, b.town, b.units.map((u: any) => [u.id, u.own, u.x, u.y, u.hp])]);
    expect(sum(a)).toBe(sum(c));
    for (const p of [0, 1, 2, 3]) expect(Object.values(a.st.spawned[p]).length).toBeGreaterThan(0);
    const st = matchStats(a) as any[];
    expect(st.length).toBe(2);
    expect(st[0]["g.income"]).toBeCloseTo(a.st.income[0] + a.st.income[2], -1);
    expect(sample(a).teams.length).toBe(2);
    expect(structuredClone({ ...a, rng: null, log: null })).toBeTruthy(); // the saved state in the browser
  }, 60000);
});
