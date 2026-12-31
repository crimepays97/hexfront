// "Tauziehen" one against one in the room (docs/packages/tauziehen-pvp.md P2): the lock, no writes for a link match, order limits.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));

vi.mock("../src/auth", async (orig) => ({ ...(await orig<Any>()), userOf: async () => ({ uid: "fake:ada", name: "Ada" }) }));

import worker from "../src/index";
import { GameRoom, TUG_PER_GAME, TUG_PER_SEC, VERSION } from "../src/game-room";
// @ts-ignore plain JS module, shared with the browser
import { TUG_LOADOUT } from "../public/tug-cards.js";

type Any = any; // eslint-disable-line

function world(staging: boolean) {
  const writes: string[] = [];
  const stats = new Proxy({}, { get: (_, k: string) => async () => { if (k !== "liveStart" && k !== "liveEnd" && k !== "tugPair") writes.push(k); return null; } });
  const env: Any = { STAGING: staging ? "1" : undefined, STATS: { idFromName: () => 0, get: () => stats }, LOBBY: { idFromName: () => 0, get: () => ({ wasRanked: async () => true, wasSearched: async () => false }) } };
  const m = new Map<string, Any>();
  const storage = {
    get: async (k: string) => structuredClone(m.get(k)),
    put: async (k: string | Record<string, Any>, v?: Any) => { for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) m.set(a, structuredClone(b)); },
    delete: async (k: string) => { m.delete(k); }, deleteAll: async () => m.clear(), setAlarm: async () => {}, deleteAlarm: async () => {},
  };
  const sockets: Any[] = [];
  const ctx = { storage, id: { toString: () => "room" }, waitUntil: (p: Promise<unknown>) => { void p; }, getWebSockets: () => sockets };
  const make = () => new (GameRoom as Any)(ctx, env) as GameRoom;
  const w = {
    env, writes, m, room: make(),
    restartObject: () => { w.room = make(); },
    socket(uid?: string) {
      let att: Any = { seat: null, uid };
      const ws = { readyState: 1, sent: [] as Any[], send: (t: string) => { ws.sent.push(JSON.parse(t)); }, close: () => {}, serializeAttachment: (a: Any) => { att = a; }, deserializeAttachment: () => att };
      sockets.push(ws);
      return ws;
    },
    say: (ws: Any, msg: Any) => w.room.webSocketMessage(ws, JSON.stringify(msg)),
    g: () => m.get("game"),
    state: (ws: Any) => ws.sent.filter((x: Any) => x.type === "state").at(-1)!.state,
    errors: (ws: Any) => ws.sent.filter((x: Any) => x.type === "error").map((x: Any) => x.code),
  };
  return w;
}

const join = { type: "join", tug: true, cards: TUG_LOADOUT };

async function playing(uids: (string | undefined)[] = ["a", "b"]) {
  const w = world(true);
  const s = uids.map((u) => w.socket(u));
  for (const ws of s) await w.say(ws, join);
  for (const ws of s) await w.say(ws, { type: "ready" });
  for (const ws of s) await w.say(ws, { type: "loaded" });
  expect(w.g().phase).toBe("play");
  vi.setSystemTime(w.g().startAt + 10_000);
  return { w, a: s[0], b: s[1] };
}

beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
afterEach(() => vi.useRealTimers());

describe("the lock", () => {
  it("Tauziehen is open without the test switch (live since V788)", async () => {
    const w = world(false), a = w.socket("a");
    await w.say(a, join);
    expect(a.sent[0]).toMatchObject({ type: "joined", seat: 0, tug: true });
  });
  it("a normal match still works without the switch", async () => {
    const w = world(false), a = w.socket("a");
    await w.say(a, { type: "join", name: "Ada" });
    expect(a.sent[0]).toMatchObject({ type: "joined", seat: 0 });
    expect(a.sent[0].tug).toBeUndefined();
    expect(w.state(a).tug).toBeUndefined();
  });
  it("there is no opponent search for it", async () => {
    for (const STAGING of [undefined, "1"]) {
      const r = await worker.fetch!(new Request("https://t.test/api/match?mode=tug", { method: "POST" }) as Any, { STAGING, ADMIN_UIDS: "fake:ada", DISCORD_FAKE: undefined } as Any) as Response;
      expect(r.status).toBe(404);
    }
  });
});

describe("what a link match writes", () => {
  for (const [what, end] of [
    ["win", async (w: Any, a: Any) => w.say(a, { type: "over", winner: 0, tick: 500 })],
    ["draw", async (w: Any, a: Any) => w.say(a, { type: "over", draw: true, tick: 500 })],
    ["resign", async (w: Any, a: Any) => w.say(a, { type: "resign" })],
  ] as const) {
    it(what, async () => {
      for (const uids of [["a", "b"], [undefined, undefined]]) {
        const { w, a } = await playing(uids);
        await end(w, a);
        const waits = what === "win" && !!uids[0]; // two accounts: the balance waits for the other browser
        expect(w.g()).toMatchObject({ phase: "over", ...(waits ? {} : { counted: true }) });
        expect(w.writes).toEqual(what === "resign" && uids[0] ? ["tugArchive", "tugResult"] : []); // the archive: season and lifetime numbers (tug-store.test.ts)
      }
    });
  }
  it("both dropping at once", async () => {
    const { w, a, b } = await playing();
    for (const ws of [a, b]) { ws.readyState = 3; await w.room.webSocketClose(ws as Any, 1012); }
    expect(w.g().aborted).toBe(true);
    expect(w.writes).toEqual([]);
  });
});

describe("the balance and the rematch", () => {
  const over = { type: "over", winner: 0, tick: 500 };
  it("counts once, when both browsers agree; not when the match is unrated", async () => {
    const { w, a, b } = await playing();
    await w.say(a, over);
    await w.say(b, over);
    expect(w.writes).toEqual(["tugArchive", "tugResult"]);
    const two = await playing();
    (two.w.room as Any).g.unrated = true;
    await two.w.say(two.a, over);
    await two.w.say(two.b, over);
    expect(two.w.writes).toEqual([]);
  });
  it("changes the sides and starts without another click", async () => {
    const { w, a, b } = await playing();
    const [first, second] = w.g().players.map((p: Any) => p.token), seed = w.g().seed;
    (w.room as Any).g.tugCards = [["one"], ["two"]];
    await w.say(a, over);
    await w.say(b, over);
    await w.say(a, { type: "restart" });
    expect(w.state(b).again).toEqual([true, false]);
    await w.say(b, { type: "restart" });
    expect(w.g().phase).toBe("pick");
    expect(w.g().seed).not.toBe(seed);
    expect(w.g().players.map((p: Any) => p.token)).toEqual([second, first]);
    expect(w.g().tugCards).toEqual([["two"], ["one"]]);
    expect([w.state(a).seat, w.state(b).seat]).toEqual([1, 0]);
    for (const ws of [a, b]) await w.say(ws, { type: "loaded" });
    expect(w.g().phase).toBe("play");
  });
});

describe("orders", () => {
  const order = { type: "action", action: { type: "queue", key: "uzi", d: 1 } };
  it(`at most ${TUG_PER_SEC} a second and ${TUG_PER_GAME} a match per seat`, async () => {
    const { w, a, b } = await playing();
    for (let i = 0; i < TUG_PER_SEC + 2; i++) await w.say(a, order);
    expect(w.g().log.length).toBe(TUG_PER_SEC);
    await w.say(b, order); // the other seat has its own count
    expect(w.g().log.length).toBe(TUG_PER_SEC + 1);
    w.g().log.length = 0;
    const seat0 = { tick: 1, team: 0, a: order.action };
    (w.room as Any).g.log = Array.from({ length: TUG_PER_GAME }, () => seat0);
    vi.advanceTimersByTime(2000);
    await w.say(a, order);
    expect(w.errors(a).at(-1)).toBe("bad");
    await w.say(b, order);
    expect(w.g().log.length).toBe(TUG_PER_GAME + 1);
  });
  it("other kinds, the other seat, pause, speed and bot stay out of the log", async () => {
    const { w, a } = await playing();
    for (const action of [{ type: "spawn", y: 1 }, { type: "give", res: "money", amount: 5, to: 0 }, { type: "speed", v: 2 }]) await w.say(a, { type: "action", action });
    await w.say(a, { ...order, as: 1 });
    for (const type of ["pause", "speed", "bot"]) await w.say(a, { type, v: 2, level: "easy" });
    expect(w.errors(a)).toEqual(Array(7).fill("bad"));
    expect(w.g().log).toEqual([]);
  });
});

it("an older version restarts the room as a Tauziehen room with the same cards", async () => {
  const { w, a } = await playing();
  await w.say(a, { type: "over", winner: 0, tick: 500 });
  w.g().v = VERSION - 1;
  w.restartObject();
  const back = w.socket("a");
  await w.say(back, { ...join, token: a.sent.find((m: Any) => m.type === "joined").token });
  expect(back.sent[0]).toMatchObject({ type: "joined", seat: 0, tug: true });
  expect(w.state(back)).toMatchObject({ v: VERSION, ph: "lobby", tug: { loadouts: [null, null] }, draw: false, unrated: false });
  await w.say(a, { type: "ready" });
  const second = w.state(back);
  expect(second.ready).toEqual([true, false]);
  expect(w.g()).toMatchObject({ tug: true, tugCards: [TUG_LOADOUT, TUG_LOADOUT] });
});
