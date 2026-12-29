// The rules against dodging a ranked loss and the search per mode (docs/packages/ranked-luecke-spielsuche.md): the real GameRoom and Lobby
// over an in-memory storage. Every row of the table has its counter-check: a match outside the ranked search behaves as before.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));

import { GameRoom } from "../src/game-room";
import { Lobby } from "../src/lobby";

type Any = any; // eslint-disable-line

function storage() {
  const m = new Map<string, Any>();
  const s = {
    m, alarm: 0 as number,
    get: async (k: string) => structuredClone(m.get(k)),
    put: async (k: string | Record<string, Any>, v?: Any) => { for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) m.set(a, structuredClone(b)); },
    delete: async (k: string) => { m.delete(k); },
    deleteAll: async () => m.clear(),
    setAlarm: async (t: number) => { s.alarm = t; },
    deleteAlarm: async () => { s.alarm = 0; },
  };
  return s;
}

function world() {
  const calls = { record: [] as Any[], aborted: [] as Any[], cards: [] as Any[] };
  const stats = {
    record: async (r: Any) => calls.record.push(r), recordAborted: async (r: Any) => calls.aborted.push(r), recordGuest: async () => {},
    liveStart: async () => {}, liveEnd: async () => {}, pairCount: async () => 0,
    cards: async (...a: Any[]) => { calls.cards.push(a); return [null, null]; },
  };
  const env: Any = { STATS: { idFromName: () => 0, get: () => stats }, GAME_ROOM: { idFromName: (n: string) => n, get: () => ({ isWaiting: async () => true }) } };
  const lobbyStore = storage();
  const lobby = new (Lobby as Any)({ storage: lobbyStore, blockConcurrencyWhile: (f: () => Any) => f() }, env) as Lobby;
  env.LOBBY = { idFromName: () => 0, get: () => lobby };
  return { env, calls, lobby, lobbyStore };
}

function socket(uid: string | undefined) {
  let att: Any = { seat: null, uid };
  const ws = {
    readyState: 1, sent: [] as Any[],
    send: (t: string) => { ws.sent.push(JSON.parse(t)); },
    close: () => {},
    serializeAttachment: (a: Any) => { att = a; },
    deserializeAttachment: () => att,
  };
  return ws;
}

/** How the two players came together. "mismatch": the ranked search paired the other mode than the room plays. */
type Way = "ranked" | "invite" | "unranked" | "mismatch";

async function match(way: Way = "ranked", alt = false, uids: [string | undefined, string | undefined] = ["a", "b"]) {
  const w = world();
  const mode = alt ? "alt" : "classic";
  let name = "invite0001";
  if (way === "ranked" || way === "mismatch") {
    const searched = way === "ranked" ? mode : alt ? "classic" : "alt";
    name = await w.lobby.matchRanked(null, "a", 1000, searched);
    expect(await w.lobby.matchRanked(null, "b", 1000, searched)).toBe(name);
  } else if (way === "unranked") {
    name = await w.lobby.match(null, mode);
    expect(await w.lobby.match(null, mode)).toBe(name);
  }
  const store = storage();
  await store.put("gameName", name);
  const sockets: Any[] = [];
  const ctx = { storage: store, id: { toString: () => "room" }, waitUntil: (p: Promise<unknown>) => { void p; }, getWebSockets: () => sockets };
  const make = () => new (GameRoom as Any)(ctx, w.env) as GameRoom;
  let room = make();
  const say = (ws: Any, msg: Any) => room.webSocketMessage(ws, JSON.stringify(msg));
  const g = () => store.m.get("game");
  const tokens: string[] = [];
  for (const uid of uids) {
    const ws = socket(uid); sockets.push(ws);
    await say(ws, { type: "join", name: uid ?? "guest", alt });
    tokens.push(ws.sent.find((m: Any) => m.type === "joined").token);
  }
  const s = [sockets[0], sockets[1]];
  for (const ws of s) await say(ws, { type: "ready" });
  for (let i = 0; i < 8 && g().phase !== "play"; i++) { vi.advanceTimersByTime(31_000); await room.alarm(); }
  expect(g().phase).toBe("play");
  vi.setSystemTime(g().startAt);
  const t: Any = {
    ...w, store, s, g, tokens,
    /** The real time since tick 0. */
    at: (secs: number) => vi.setSystemTime(g().startAt + secs * 1000),
    tick: () => Math.floor(((Date.now() - g().startAt) / 1000) * 60),
    over: (seat: number, winner: number, tick = t.tick()) => say(s[seat], { type: "over", winner, tick, stats: [{ "g.kills": 1 }, { "g.kills": 2 }] }),
    say: (seat: number, msg: Any) => say(s[seat], msg),
    drop: async (seat: number, code = 1001) => {
      s[seat].readyState = 3;
      await room.webSocketClose(s[seat], code);
      sockets.splice(sockets.indexOf(s[seat]), 1);
    },
    back: async (seat: number) => {
      s[seat] = socket(uids[seat]); sockets.push(s[seat]);
      await say(s[seat], { type: "join", token: tokens[seat], alt });
    },
    wait: (secs: number) => vi.advanceTimersByTime(secs * 1000),
    /** Fires the alarm of the room if it is due (as Cloudflare would). */
    ring: async () => { if (store.alarm && store.alarm <= Date.now()) await room.alarm(); },
    restartObject: () => { room = make(); },
    state: (seat: number) => s[seat].sent.filter((m: Any) => m.type === "state").at(-1).state,
  };
  return t;
}

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-29T12:00:00Z")); vi.stubGlobal("WebSocket", { READY_STATE_OPEN: 1 }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("row 1: after the first minute, 60 s away", () => {
  it("the one who stayed wins, counted, and the state says forfeit; a restart of the object keeps the deadline", async () => {
    const m = await match();
    m.at(70); await m.drop(1);
    expect(m.store.alarm).toBe(Date.now() + 60_000);
    m.wait(59); await m.ring();
    expect(m.g().phase).toBe("play");
    m.restartObject(); m.wait(2); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", winner: 0, forfeit: true, counted: true });
    expect(m.state(0)).toMatchObject({ ph: "over", winner: 0, forfeit: true });
    expect(m.calls.record).toHaveLength(1);
    expect(m.calls.record[0]).toMatchObject({ winner: 0, ranked: true, stats: null, mode: "classic" });
  });
  it("coming back with the token ends the timer", async () => {
    const m = await match();
    m.at(70); await m.drop(1); m.wait(30); await m.back(1);
    m.wait(60); await m.ring();
    expect(m.g().phase).toBe("play");
    expect(m.calls.record).toHaveLength(0);
  });
  it("who leaves with an open win claim does not lose by leaving: not counted", async () => {
    const m = await match();
    m.at(70); await m.over(1, 1); await m.drop(1);
    m.wait(31); await m.ring(); m.wait(60); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.g().forfeit).toBeUndefined();
    expect(m.calls.record).toHaveLength(0);
  });
  it("the same when the answer time was started anew by the opponent's return", async () => {
    const m = await match();
    m.at(30); await m.drop(0); // first minute: no timer
    m.at(70); await m.over(1, 1); await m.drop(1);
    m.wait(40); await m.back(0); // the answer time now ends after the 60 s of the one who left
    m.wait(31); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.calls.record).toHaveLength(0);
  });
  it("the loser who leaves after the winner reported still loses", async () => {
    const m = await match();
    m.at(70); await m.over(0, 0); await m.drop(1);
    m.wait(31); await m.ring(); m.wait(30); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", winner: 0, forfeit: true });
    expect(m.calls.record[0]).toMatchObject({ winner: 0, ranked: true });
  });
  it("counter-check: invite and unranked keep the match open", async () => {
    for (const way of ["invite", "unranked"] as Way[]) {
      const m = await match(way);
      m.at(70); await m.drop(1); m.wait(120); await m.ring();
      expect(m.g().phase).toBe("play");
      expect(m.g().dropped).toBeUndefined();
      expect(m.calls.record).toHaveLength(0);
    }
  });
});

describe("row 2: first minute, or both away", () => {
  it("first minute: not counted, even with a claim of the one who stayed", async () => {
    const m = await match();
    m.at(40); await m.drop(1); m.wait(120); await m.ring();
    expect(m.g().phase).toBe("play");
    await m.over(0, 0); m.wait(31); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.calls.record).toHaveLength(0);
  });
  it("both away, only one comes back: nobody wins, after 60 s the match ends unrated", async () => {
    const m = await match();
    m.at(70); await m.drop(1); m.wait(20); await m.drop(0);
    m.wait(200); await m.ring();
    expect(m.g().phase).toBe("play");
    await m.back(0); m.wait(59); await m.ring();
    expect(m.g().phase).toBe("play");
    m.wait(2); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.g().forfeit).toBeUndefined();
    expect(m.state(0)).toMatchObject({ ph: "over", unrated: true });
    expect(m.calls.record).toHaveLength(0);
  });
  it("both away and both back: a later leaver loses as usual", async () => {
    const m = await match();
    m.at(70); await m.drop(1); m.wait(20); await m.drop(0); await m.back(0); m.wait(20); await m.back(1);
    m.wait(120); await m.ring();
    expect(m.g().phase).toBe("play");
    await m.drop(1); m.wait(61); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", winner: 0, forfeit: true });
  });
  it("a server close code stays aborted", async () => {
    const m = await match();
    m.at(70); await m.drop(1, 1012); m.wait(120); await m.ring();
    expect(m.g()).toMatchObject({ phase: "play", aborted: true });
    expect(m.calls.aborted[0].ranked).toBe(true);
    expect(m.calls.record).toHaveLength(0);
  });
});

describe("row 3: the own loss", () => {
  it("ends the match; the winner's numbers come within 30 s", async () => {
    const m = await match();
    m.at(90); await m.over(1, 0);
    expect(m.g()).toMatchObject({ phase: "over", winner: 0 });
    expect(m.calls.record).toHaveLength(0);
    m.wait(5); await m.over(0, 0);
    expect(m.calls.record[0]).toMatchObject({ winner: 0, ranked: true, stats: [{ "g.kills": 1 }, { "g.kills": 2 }] });
    m.wait(60); await m.ring();
    expect(m.calls.record).toHaveLength(1);
  });
  it("counts without them after 30 s, also after a restart of the object", async () => {
    const m = await match();
    m.at(90); await m.over(1, 0); await m.drop(0); await m.drop(1);
    m.restartObject(); m.wait(31); await m.ring();
    expect(m.calls.record[0]).toMatchObject({ winner: 0, ranked: true, stats: null });
  });
  it("a rematch does not throw the result away", async () => {
    const m = await match();
    m.at(90); await m.over(1, 0);
    await m.say(1, { type: "restart" });
    expect(m.calls.record).toHaveLength(0);
    await m.say(0, { type: "restart" });
    expect(m.calls.record).toHaveLength(1);
    expect(m.g()).toMatchObject({ phase: "pick", winner: null });
  });
  it("counter-check: invite waits for both reports", async () => {
    const m = await match("invite");
    m.at(90); await m.over(1, 0); m.wait(120); await m.ring();
    expect(m.calls.record).toHaveLength(0);
    await m.over(0, 0);
    expect(m.calls.record[0].ranked).toBe(false);
  });
});

describe("row 4: the own win", () => {
  it("the match goes on until the other one confirms", async () => {
    const m = await match();
    m.at(90); await m.over(0, 0);
    expect(m.g()).toMatchObject({ phase: "play", winner: null });
    m.wait(3); await m.over(1, 0);
    expect(m.g()).toMatchObject({ phase: "over", winner: 0 });
    expect(m.calls.record[0]).toMatchObject({ winner: 0, ranked: true });
  });
  it("a contradiction ends it, not counted", async () => {
    const m = await match();
    m.at(90); await m.over(0, 0); await m.over(1, 1);
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.calls.record).toHaveLength(0);
  });
  it("counter-check: unranked ends with the first report", async () => {
    const m = await match("unranked");
    m.at(90); await m.over(0, 0);
    expect(m.g()).toMatchObject({ phase: "over", winner: 0 });
  });
});

describe("row 5: the own win, the opponent connected but silent", () => {
  it("ends after 30 s, not counted", async () => {
    const m = await match();
    m.at(90); await m.over(0, 0);
    m.wait(29); await m.ring();
    expect(m.g().phase).toBe("play");
    m.wait(2); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", winner: 0, counted: true });
    expect(m.g().forfeit).toBeUndefined();
    await m.over(1, 0);
    expect(m.calls.record).toHaveLength(0);
  });
});

describe("row 6: a tick in the future", () => {
  it("is thrown away", async () => {
    const m = await match();
    m.at(90); await m.over(1, 0, 60 * 600);
    expect(m.g().phase).toBe("play");
    expect(m.g().claims).toEqual([null, null]);
    await m.over(1, 0);
    expect(m.g().phase).toBe("over");
  });
  it("counter-check: invite takes it as before", async () => {
    const m = await match("invite");
    m.at(90); await m.over(1, 0, 60 * 600);
    expect(m.g().phase).toBe("over");
  });
});

describe("the new Classic", () => {
  it("counts from its ranked search, without unit numbers or detail; the cards ask for its own rank", async () => {
    const m = await match("ranked", true);
    m.at(90); await m.over(1, 0); await m.over(0, 0);
    expect(m.calls.record[0]).toMatchObject({ mode: "alt", ranked: true, stats: null, detail: null });
    expect(m.calls.cards[0][1]).toBe("alt");
  });
  it("by invite or unranked it counts nowhere", async () => {
    for (const way of ["invite", "unranked"] as Way[]) {
      const m = await match(way, true);
      m.at(90); await m.over(0, 0); await m.over(1, 0);
      expect(m.g().counted).toBe(true);
      expect(m.calls.record).toHaveLength(0);
    }
  });
  it("paired for the other mode: not ranked, in both directions", async () => {
    const alt = await match("mismatch", true);
    alt.at(90); await alt.over(0, 0); await alt.over(1, 0);
    expect(alt.calls.record).toHaveLength(0);
    const classic = await match("mismatch", false);
    classic.at(90); await classic.over(0, 0); await classic.over(1, 0);
    expect(classic.calls.record[0].ranked).toBe(false);
  });
});

describe("the lobby: one queue per mode", () => {
  it("never pairs across modes; the keys of Endless Spawn stay as they were", async () => {
    const { lobby, lobbyStore } = world();
    const c = await lobby.match(null), a = await lobby.match(null, "alt");
    expect(a).not.toBe(c);
    expect(lobbyStore.m.get("waiting").id).toBe(c);
    const rc = await lobby.matchRanked(null, "a", 1000), ra = await lobby.matchRanked(null, "b", 1000, "alt");
    expect(ra).not.toBe(rc);
    expect(lobbyStore.m.get("rq")).toHaveLength(1);
    expect(await lobby.match(null, "alt")).toBe(a);
    expect(await lobby.match(null)).toBe(c);
  });
});

describe("the answer time of a reported win is set once", () => {
  it("joining again on the same socket or reporting again does not move it", async () => {
    const m = await match();
    m.at(70); await m.over(0, 0);
    const due = m.g().winBy;
    m.wait(20); await m.say(1, { type: "join", token: m.tokens[1] }); await m.over(0, 0);
    expect(m.g().winBy).toBe(due);
    m.wait(11); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
  });
  it("reloading again and again extends it only once", async () => {
    const m = await match();
    m.at(70); await m.over(0, 0);
    for (let i = 0; i < 6; i++) { m.wait(20); await m.ring(); if (m.g().phase !== "play") break; await m.drop(1); await m.back(1); await m.ring(); }
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(Date.now() - m.g().startAt).toBeLessThanOrEqual(140_000);
    expect(m.calls.record).toHaveLength(0);
  });
  it("leaving twice around the end of the answer time still ends the match", async () => {
    const m = await match();
    m.at(70); await m.over(0, 0);
    await m.drop(1); m.wait(40); await m.ring(); await m.back(1);
    await m.drop(1); m.wait(40); await m.ring(); await m.back(1); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
  });
});

describe("state says unrated when the server ends a ranked match without rating", () => {
  it("disagreeing reports, also after a reload", async () => {
    const m = await match();
    m.at(90); await m.over(0, 0); await m.over(1, 1);
    expect(m.state(0)).toMatchObject({ ph: "over", unrated: true });
    await m.drop(0); await m.back(0);
    expect(m.state(0)).toMatchObject({ ph: "over", unrated: true });
  });
  it("silent opponent, and leaving with an open claim", async () => {
    const silent = await match();
    silent.at(90); await silent.over(0, 0); silent.wait(31); await silent.ring();
    expect(silent.state(1)).toMatchObject({ ph: "over", unrated: true });
    const gone = await match();
    gone.at(70); await gone.over(1, 1); await gone.drop(1); gone.wait(61); await gone.ring();
    expect(gone.state(0)).toMatchObject({ ph: "over", unrated: true });
  });
  it("counter-check: rated endings and invite matches do not say it", async () => {
    const rated = await match();
    rated.at(90); await rated.over(1, 0); await rated.over(0, 0);
    expect(rated.state(0).unrated).toBeUndefined();
    const invite = await match("invite");
    invite.at(90); await invite.over(0, 0); await invite.over(1, 1);
    expect(invite.state(0).unrated).toBeUndefined();
  });
});

describe("the waiting one is gone for a moment: the leaver's deadline runs on", () => {
  /** B leaves at 70 s; its deadline is 130 s. */
  const left = async () => { const m = await match(); m.at(70); await m.drop(1); return m; };
  it("reloading, also again and again, keeps the deadline: the one who stayed wins on time", async () => {
    const m = await left();
    for (let i = 0; i < 5; i++) { m.wait(8); await m.drop(0); m.wait(3); await m.ring(); await m.back(0); }
    expect(m.g().phase).toBe("play");
    expect(m.store.alarm).toBe(m.g().startAt + 130_000);
    m.wait(5); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", winner: 0, forfeit: true });
    expect(m.calls.record).toHaveLength(1);
  });
  it("the deadline ends during the moment: decided only once the waiting one is back, also after a restart", async () => {
    const m = await left();
    m.wait(55); await m.drop(0); m.wait(6); await m.ring();
    expect(m.g().phase).toBe("play");
    m.restartObject(); await m.back(0); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", winner: 0, forfeit: true });
  });
  it("the deadline ends during the moment and the waiting one stays away: nobody wins", async () => {
    const m = await left();
    m.wait(55); await m.drop(0); m.wait(6); await m.ring(); m.restartObject(); m.wait(5); await m.ring();
    expect(m.g()).toMatchObject({ phase: "play", apart: true });
    await m.back(0); m.wait(61); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.g().forfeit).toBeUndefined();
    expect(m.calls.record).toHaveLength(0);
  });
  it("longer than 10 s is both away, also when the alarm is late", async () => {
    const m = await left();
    m.wait(10); await m.drop(0); m.wait(11); await m.back(0);
    expect(m.g().apart).toBe(true);
    m.wait(59); await m.ring();
    expect(m.g().phase).toBe("play");
    m.wait(2); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.calls.record).toHaveLength(0);
  });
  it("the leaver comes back during the moment: the match goes on", async () => {
    const m = await left();
    m.wait(10); await m.drop(0); m.wait(3); await m.back(1); await m.back(0);
    m.wait(120); await m.ring();
    expect(m.g().phase).toBe("play");
    expect(m.calls.record).toHaveLength(0);
  });
  it("the leaver comes back and the waiting one stays away: unrated as for both away", async () => {
    const m = await left();
    m.wait(10); await m.drop(0); m.wait(3); await m.back(1); m.wait(8); await m.ring();
    expect(m.g().phase).toBe("play");
    m.wait(61); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", counted: true });
    expect(m.calls.record).toHaveLength(0);
  });
  it("a reported win of the waiting one still counts", async () => {
    const m = await left();
    m.wait(10); await m.over(0, 0); await m.drop(0); m.wait(3); await m.back(0);
    m.wait(50); await m.ring();
    expect(m.g()).toMatchObject({ phase: "over", winner: 0, forfeit: true });
  });
});
