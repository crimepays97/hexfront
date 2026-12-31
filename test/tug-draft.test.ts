// @ts-ignore plain JS module
import { rtValid as validOrder } from "../public/rt.js";
// @ts-ignore plain JS module
import { TUG_NEW as TUG_NEW_KEYS, tugCardPrice } from "../public/tug-cards.js";
// The draft of "Tauziehen" (pairs, decks, the room), the three new cards and the levels.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));

import { GameRoom, LOAD_MAX_MS } from "../src/game-room";
import { tugRecord } from "../src/balance-tug";
// @ts-ignore plain JS modules
import { DRAFT_MS, DRAFT_ROUNDS, UNIT_AIR, autoPick, draftDecks, draftStrikes, draftPick, draftRounds, draftTimeout, newDraft } from "../public/tug-draft.js";
// @ts-ignore
import { DRAFT_SLOTS, TUG, TUG_NEW, TUG_STRIKES, strikesOk, TUG_TIER, draftDeckOk, loadoutOk, lvlPrice } from "../public/tug-cards.js";
// @ts-ignore
import { eventOf, TUG_DRAW_MS } from "../public/tug-events.js";
// @ts-ignore
import { tugCheck } from "../public/tug.js";
// @ts-ignore
import * as rules from "../public/rt.js";
// @ts-ignore
import { camoOf, UNITS, WEAPONS } from "../public/sim.js";
// @ts-ignore
import { replay } from "../tools/tug-replay.mjs";
// @ts-ignore
import { tugSum } from "../public/tug-sum.js";

type Any = any; // eslint-disable-line
const { createRt, rtAdvance, rtApply, rtEntry } = rules as Any;

const decksOf = (seed: number, event = eventOf(seed)) => {
  const rounds = draftRounds(seed, event), picks = rounds.map((_: Any, r: number) => [autoPick(seed, 0, r), autoPick(seed, 1, r)]);
  return draftDecks(rounds, picks);
};

describe("the pairs and the decks", () => {
  it("the same seed gives the same pairs; no card stands in two of them; 6/4/4/2 each", () => {
    for (let seed = 1; seed < 200; seed++) {
      const rounds = draftRounds(seed, eventOf(seed)), all = rounds.flat(2);
      expect(all.length).toBe(DRAFT_ROUNDS * 4);
      expect(new Set(all).size).toBe(all.length);
      expect(draftRounds(seed, eventOf(seed))).toEqual(rounds);
      const [a, b] = decksOf(seed);
      expect(draftDeckOk(a) && draftDeckOk(b), String(seed)).toBe(true);
      expect(a.filter((k: string) => b.includes(k))).toEqual([]);
      expect([1, 2, 3, 4].map((t) => a.filter((k: string) => TUG_TIER[k] === t).length)).toEqual(DRAFT_SLOTS.slice(1));
    }
  });
  it("in a no-fly match nothing that flies is offered", () => {
    for (const k of Object.keys(TUG_TIER)) expect(UNIT_AIR.has(k), k).toBe(!!UNITS[k]?.air);
    for (let seed = 1; seed < 50; seed++) expect(draftRounds(seed, "nofly").flat(2).filter((k: string) => UNIT_AIR.has(k))).toEqual([]);
  });
  it("kept card to the chooser, the other one to the opponent", () => {
    const rounds = draftRounds(7, "gold"), picks = rounds.map(() => [0, 1]), [a, b] = draftDecks(rounds, picks);
    expect(a).toEqual(expect.arrayContaining([rounds[0][0][0], rounds[0][1][0]]));
    expect(b).toEqual(expect.arrayContaining([rounds[0][1][1], rounds[0][0][1]]));
  });
  it("a round ends when both chose, or by lot when the time is over", () => {
    let d = newDraft(3, "gold", 0);
    d = draftPick(d, 0, 0, 1, 100);
    expect([d.picks.length, d.now]).toEqual([0, [1, null]]);
    expect(draftPick(d, 0, 0, 0, 100)).toBeNull(); // no second choice
    expect(draftPick(d, 1, 3, 0, 100)).toBeNull(); // wrong round
    expect(draftTimeout(d, DRAFT_MS - 1)).toBeNull();
    d = draftTimeout(d, DRAFT_MS);
    expect(d.picks).toEqual([[1, autoPick(3, 1, 0)]]);
    for (let t = 1; !d.done; t++) d = draftTimeout(d, t * 100 * DRAFT_MS);
    expect(d.picks.length).toBe(DRAFT_ROUNDS);
  });
});

function room() {
  const stats = new Proxy({}, { get: () => async () => null });
  const env: Any = { STAGING: "1", STATS: { idFromName: () => 0, get: () => stats }, LOBBY: { idFromName: () => 0, get: () => ({ wasRanked: async () => false, wasSearched: async () => false }) } };
  const m = new Map<string, Any>();
  const storage = {
    get: async (k: string) => structuredClone(m.get(k)),
    put: async (k: string | Record<string, Any>, v?: Any) => { for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) m.set(a, structuredClone(b)); },
    delete: async (k: string) => { m.delete(k); }, deleteAll: async () => m.clear(), setAlarm: async () => {}, deleteAlarm: async () => {},
  };
  const sockets: Any[] = [];
  const ctx = { storage, id: { toString: () => "room" }, waitUntil: (p: Promise<unknown>) => { void p; }, getWebSockets: () => sockets };
  const r = new (GameRoom as Any)(ctx, env) as GameRoom;
  const socket = () => {
    let att: Any = { seat: null };
    const ws = { readyState: 1, sent: [] as Any[], send: (t: string) => { ws.sent.push(JSON.parse(t)); }, close: () => {}, serializeAttachment: (a: Any) => { att = a; }, deserializeAttachment: () => att };
    sockets.push(ws);
    return ws;
  };
  return { r, m, socket, say: (ws: Any, msg: Any) => r.webSocketMessage(ws, JSON.stringify(msg)), g: () => m.get("game"), state: (ws: Any) => ws.sent.filter((x: Any) => x.type === "state").at(-1)!.state };
}

describe("the room runs the draft", () => {
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => vi.useRealTimers());
  async function drafting() {
    const w = room(), a = w.socket(), b = w.socket();
    for (const ws of [a, b]) await w.say(ws, { type: "join", tug: true, draft: true });
    for (const ws of [a, b]) await w.say(ws, { type: "ready" });
    for (const ws of [a, b]) await w.say(ws, { type: "loaded" });
    return { w, a, b };
  }
  it("the drawing starts only after both have loaded, or after the longest wait", async () => {
    const seats = async () => {
      const w = room(), a = w.socket(), b = w.socket();
      for (const ws of [a, b]) await w.say(ws, { type: "join", tug: true, draft: true });
      for (const ws of [a, b]) await w.say(ws, { type: "ready" });
      return { w, a, b };
    };
    const both = await seats();
    vi.advanceTimersByTime(4000);
    await both.w.say(both.a, { type: "loaded" });
    expect(both.w.g().tugDraft).toBeUndefined();
    vi.advanceTimersByTime(3000);
    await both.w.say(both.b, { type: "loaded" });
    expect(both.w.g().tugDraft).toMatchObject({ from: Date.now(), until: Date.now() + TUG_DRAW_MS + DRAFT_MS });

    const hung = await seats();
    await hung.w.say(hung.a, { type: "loaded" });
    vi.advanceTimersByTime(LOAD_MAX_MS - 1);
    await hung.w.r.alarm();
    expect(hung.w.g().tugDraft).toBeUndefined();
    vi.advanceTimersByTime(1);
    await hung.w.r.alarm();
    expect(hung.w.g().tugDraft).toMatchObject({ from: Date.now(), until: Date.now() + TUG_DRAW_MS + DRAFT_MS });
  });
  it("starts only when both have chosen all rounds; nobody sees the other's choice early", async () => {
    const { w, a, b } = await drafting();
    expect(w.g().phase).toBe("pick");
    expect(w.state(a).tug.draft.until).toBe(Date.now() + TUG_DRAW_MS + DRAFT_MS);
    await w.say(a, { type: "draft", round: 0, i: 1 });
    expect(w.state(b).tug.draft).toMatchObject({ mine: null, chosen: [true, false], picks: [] });
    await w.say(b, { type: "draft", round: 0, i: 0 });
    for (let r = 1; r < DRAFT_ROUNDS; r++) for (const ws of [a, b]) await w.say(ws, { type: "draft", round: r, i: 0 });
    const g = w.g(), seed = g.seed, picks = [[1, 0], ...Array(DRAFT_ROUNDS - 1).fill([0, 0])];
    expect(g.phase).toBe("play");
    expect(g.tugCards).toEqual(draftDecks(draftRounds(seed, eventOf(seed)), picks));
    expect(w.state(a).tug.loadouts).toEqual(g.tugCards); // a reload gets the same decks
    expect(w.state(a).tug.strikes).toEqual(draftStrikes(draftRounds(seed, eventOf(seed)), picks));
  });
  it("the alarm chooses for whoever did not", async () => {
    const { w, a } = await drafting();
    await w.say(a, { type: "draft", round: 0, i: 0 });
    for (let i = 0; i < DRAFT_ROUNDS; i++) { vi.advanceTimersByTime(TUG_DRAW_MS + DRAFT_MS + 300); await w.r.alarm(); }
    expect(w.g().phase).toBe("play");
    expect(w.g().tugCards.every(draftDeckOk)).toBe(true);
  });
});

const LO = ["uzi", "ak", "gl", "spr", "bku", "nin", "snp", "rkt", "tgr", "med", "kol", "dro", "hal", "shm", "mas", "lob"];
const make = (seed = 11, a: string[] = LO, c: string[] = LO, event: string | null = null) => createRt(seed, { tug: { loadouts: [a, c], v2: true, event } });
const run = (b: Any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
const rich = (b: Any) => { b.money = [1e5, 1e5]; return b; };
const house = (b: Any, t: number) => b.units.find((u: Any) => u.id === b.tug.hq[t]);
const order = (b: Any, team: number, key: string, n = 1) => { for (let i = 0; i < n; i++) expect(rtApply(b, team, { type: "queue", key, d: 1 })).toBe(null); };

describe("the three new cards", () => {
  it("only the draft has them", () => {
    expect(loadoutOk(["uzi", "ak", "spr", "bku", "nin", "snp", "rkt", "tgr", "kol", "dro", "mas"])).toBe(false);
    expect(draftDeckOk(LO)).toBe(true);
    for (const k of TUG_NEW) expect(TUG_TIER[k]).toBe(1);
  });
  it("the bomb runner blows up in the enemy group, the house takes little", () => {
    const b = rich(make());
    order(b, 0, "spr", 3);
    order(b, 1, "ak", 6);
    const ev: Any[] = [];
    rtAdvance(b, 60 * 60, ev);
    expect(ev.some((e) => e.k === "nade")).toBe(true);
    expect(b.units.filter((u: Any) => u.card === "spr" && u.team === 0 && u.dead).length).toBeGreaterThan(0);
  });
  it("the Uzi biker hurts and stays short of the enemy house", () => {
    const b = rich(make());
    order(b, 0, "bku", 2);
    house(b, 1).hp = house(b, 1).mh = 1e9;
    let far = 0;
    for (let i = 0; i < 100; i++) { run(b, 1); for (const u of b.units) if (u.card === "bku" && !u.dead) far = Math.max(far, u.x); }
    expect(far).toBeLessThanOrEqual(b.w - TUG.hqX - TUG.stop);
    expect(house(b, 1).hp).toBeLessThan(1e9);
  });
  it("the ninja kills infantry out of the cloak, never the house or a tank", () => {
    const b = rich(make());
    order(b, 0, "nin", 4);
    order(b, 1, "uzi", 1);
    const ev: Any[] = [];
    let cloaked = 0, shown = 0;
    for (let i = 0; i < 60 * 60; i++) {
      rtAdvance(b, b.tick + 1, ev);
      for (const u of b.units) if (u.card === "nin" && !u.dead) { if (camoOf(b, u)) cloaked++; else shown++; }
    }
    const chops = ev.filter((e) => e.k === "chop");
    expect(chops.length).toBeGreaterThan(0);
    expect(cloaked).toBeGreaterThan(shown);
    expect(shown).toBeGreaterThan(0);
    for (const e of chops) expect(b.units.find((u: Any) => u.id === e.tg)?.t ?? "sol").toBe("sol");
    expect(house(b, 1).hp).toBe(house(b, 1).mh);
    expect(WEAPONS.nin.foot).toBe(1);
  });
});

describe("levels of a card", () => {
  it("costs money, stops at 3 and raises running and new units", () => {
    const b = rich(make());
    order(b, 0, "ak", 1);
    run(b, 20);
    const u = b.units.find((x: Any) => x.card === "ak" && !x.dead), hp = u.mh, money = b.money[0];
    expect(rtApply(b, 0, { type: "lvl", key: "ak" })).toBe(null);
    expect(money - b.money[0]).toBeCloseTo(lvlPrice("ak", 2), 1); // an order rounds the money to 0.01
    run(b, 0.1);
    expect(u.mh).toBeCloseTo(hp * 1.25);
    expect(rtApply(b, 0, { type: "lvl", key: "ak" })).toBe(null);
    expect(tugCheck(b, 0, { type: "lvl", key: "ak" })).toBe("maxlvl");
    run(b, 20);
    for (const x of b.units.filter((y: Any) => y.card === "ak" && !y.dead && y.hp === y.mh)) expect(x.mh).toBeCloseTo(hp * 1.5);
    expect(tugCheck(b, 0, { type: "lvl", key: "kol" })).toBe("tier");
    expect(tugCheck(b, 0, { type: "lvl", key: "flame" })).toBe("bad");
  });
  it("is not there under the old rules", () => {
    expect(tugCheck(createRt(1, { tug: { loadouts: [] } }), 0, { type: "lvl", key: "ak" })).toBe("bad");
  });
  it("travels in the log, and a replay comes to the same state", () => {
    const b = make(5, decksOf(5)[0], decksOf(5)[1], eventOf(5)), lo = b.tug.lo;
    const key = lo[0].find((k: string) => TUG_TIER[k] === 1)!;
    b.log = [rtEntry(30, 0, { type: "lvl", key }), rtEntry(60, 0, { type: "queue", key, d: 1 })];
    rtAdvance(b, 3000);

    const r = replay({ kind: "tug-replay", seed: 5, loadouts: lo, v2: true, log: b.log, tick: b.tick, winner: b.winner, final: tugSum(b), sums: b.sums ?? [] });
    expect(r.diff).toBeNull();
  });
});

it("the report of a drafted match is accepted", () => {
  const [lo] = decksOf(9);
  expect(tugRecord({ level: "medium", loadout: lo, result: "win", ticks: 4000, trench: 0, units: { [lo[0]]: [2, 100] }, build: { lvl2: 300 } })).not.toBeNull();
});

describe("tactical strikes", () => {
  const S = [["salvo", "airstrike"], ["emp", "fire"]];
  const armed = () => rich(createRt(11, { tug: { loadouts: [LO, LO], v2: true, event: null, strikes: S } }));
  const foes = (b: Any) => b.units.filter((u: Any) => u.team === 1 && u.card === "ak" && !u.dead);
  it("the draft gives each side two different ones of four", () => {
    for (let seed = 1; seed < 100; seed++) {
      const rounds = draftRounds(seed, "gold"), picks = rounds.map((_: Any, r: number) => [autoPick(seed, 0, r), autoPick(seed, 1, r)]), s = draftStrikes(rounds, picks);
      expect(s.every(strikesOk)).toBe(true);
      expect(new Set(s.flat()).size).toBe(4);
    }
  });
  it("costs money, cools down, hits the enemies on the spot after its warning and the house only a little", () => {
    const b = armed();
    order(b, 1, "ak", 6);
    run(b, 25);
    const list = foes(b), u = list[0], at = { type: "blast", key: "salvo", x: u.x - 270, y: u.y }, money = b.money[0], hp = list.length;
    expect(rtApply(b, 0, at)).toBe(null);
    expect(money - b.money[0]).toBeCloseTo(TUG_STRIKES.salvo.price, 1);
    expect(tugCheck(b, 0, at)).toBe("cool");
    expect(tugCheck(b, 0, { ...at, key: "emp" })).toBe("bad"); // not his
    run(b, 1);
    expect(foes(b).length).toBe(hp); // still the warning
    run(b, 3);
    expect(foes(b).length).toBeLessThan(hp);
    expect(b.tug.blast).toEqual([]);
    expect(house(b, 0).hp).toBe(house(b, 0).mh);
  });
  it("all four run; air strike and EMP use the pictures of the game", () => {
    const b = armed();
    for (const [t, key] of [[0, "salvo"], [0, "airstrike"], [1, "emp"], [1, "fire"]] as const) expect(rtApply(b, t, rtEntry(1, t, { type: "blast", key, x: 4000, y: 700 }).a ?? { type: "blast", key, x: 4000, y: 700 })).toBe(null);
    const ev: Any[] = [];
    rtAdvance(b, b.tick + 700, ev);
    expect([b.strikes.length, b.emps.length]).toEqual([1, 1]);
    expect(ev.map((e) => e.k)).toEqual(expect.arrayContaining(["jet", "empset", "emphit", "molfire", "nade", "keepaim"]));
    expect(house(b, 0).hp).toBe(house(b, 0).mh);
  });
  it("there is none without a draft", () => {
    expect(tugCheck(make(), 0, { type: "blast", key: "salvo", x: 100, y: 100 })).toBe("bad");
  });
});

describe("the orders of the new units pass the filter of the order log", () => {
  it("a bought unit of every new kind stays in the log", () => {
    for (const key of TUG_NEW_KEYS as string[]) expect(validOrder({ type: "queue", key, d: 1 }), key).toBe(true);
  });
});

describe("Tauziehen: each card has its own price (new rules)", () => {
  it("the new rules price card by card, the old ones by tier", () => {
    expect([tugCardPrice(true, "ak"), tugCardPrice(true, "rpg"), tugCardPrice(true, "mas")]).toEqual([26, 34, 760]);
    expect([tugCardPrice(false, "ak"), tugCardPrice(false, "rpg"), tugCardPrice(false, "mas")]).toEqual([24, 24, 700]);
    expect(Object.keys(TUG_TIER).filter((k) => k !== "brk" && !TUG.v2.cardPrice[k])).toEqual([]);
  });
});
