// Map choice, server part: the real Worker, Lobby and GameRoom over an in-memory storage.
import { describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));
vi.mock("../src/auth", () => ({ handleAuth: async () => null, userOf: async () => ({ uid: "a", name: "Ada" }), isAdmin: () => true, cheatsOn: () => false }));

import worker from "../src/index";
import { GameRoom } from "../src/game-room";
import { Lobby } from "../src/lobby";
import { BUILT_IN, MAPS_MAX, MAP_LIM } from "../src/maps";
// @ts-ignore plain JS module, shared with the browser
import { LIM } from "../public/map-data.js";

type Any = any; // eslint-disable-line

function storage() {
  const m = new Map<string, Any>();
  return {
    m,
    get: async (k: string) => structuredClone(m.get(k)),
    put: async (k: string | Record<string, Any>, v?: Any) => { for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) m.set(a, structuredClone(b)); },
    delete: async (k: string) => { m.delete(k); },
    setAlarm: async () => {},
  };
}

function world(staging = true) {
  const env: Any = { STAGING: staging ? "1" : undefined, GAME_ROOM: { idFromName: (n: string) => n, get: () => ({ isWaiting: async () => true }) }, STATS: { idFromName: () => 0, get: () => ({ rating: async () => ({ rating: 1000 }), pairCount: async () => 0 }) } };
  const store = storage();
  const lobby = new (Lobby as Any)({ storage: store, blockConcurrencyWhile: (f: () => Any) => f() }, env) as Lobby;
  env.LOBBY = { idFromName: () => 0, get: () => lobby };
  const call = (path: string, method = "GET", body?: string, origin = "https://t.test") => worker.fetch!(new Request(`https://t.test${path}`, { method, body, headers: { Origin: origin } }) as Any, env) as Promise<Response>;
  const json = async (path: string, method = "GET", body?: string) => (await call(path, method, body)).json() as Promise<Any>;
  return { env, lobby, store, call, json };
}

function room(env: Any, name: string) {
  const store = storage(), sockets: Any[] = [];
  store.m.set("gameName", name);
  const ctx = { storage: store, waitUntil: () => {}, getWebSockets: () => sockets };
  const make = () => new (GameRoom as Any)(ctx, env) as GameRoom;
  let r = make();
  return {
    store,
    restartObject: () => { r = make(); },
    async join(msg: Any) {
      let att: Any = { seat: null };
      const ws = { readyState: 1, sent: [] as Any[], send: (t: string) => { ws.sent.push(JSON.parse(t)); }, close: () => {}, serializeAttachment: (a: Any) => { att = a; }, deserializeAttachment: () => att };
      sockets.push(ws);
      await r.webSocketMessage(ws as Any, JSON.stringify({ type: "join", ...msg }));
      const last = (type: string) => ws.sent.filter((m) => m.type === type).at(-1);
      return { joined: last("joined"), state: last("state").state };
    },
  };
}

vi.stubGlobal("WebSocket", { READY_STATE_OPEN: 1 });

describe("map choice", () => {
  it("the first player of an alt room decides; it survives a reload", async () => {
    const r = room(world().env, "invite0001");
    const a = await r.join({ alt: true, map: "oasis-2" });
    expect([a.joined.map, a.state.map]).toEqual(["oasis-2", "oasis-2"]);
    r.restartObject();
    const b = await r.join({ alt: true, map: "c:abcdefghij" });
    expect([b.joined.map, b.state.map]).toEqual(["oasis-2", "oasis-2"]);
  });

  it("no map without an alt room, on live, in a ranked room or with a bad id", async () => {
    const w = world();
    expect((await room(w.env, "invite0001").join({ map: "oasis" })).joined.map).toBe("");
    expect((await room(world(false).env, "invite0001").join({ alt: true, map: "oasis" })).joined.map).toBe("");
    expect((await room(w.env, "invite0001").join({ alt: true, map: "../x" })).joined.map).toBe("");
    const ranked = await w.lobby.matchRanked(null, "a", 1000, "alt");
    await w.lobby.matchRanked(null, "b", 1000, "alt");
    expect((await room(w.env, ranked).join({ alt: true, map: "oasis" })).joined.map).toBe("");
  });

  it("the search pairs only the same map; ranked takes none; live ignores it", async () => {
    const w = world();
    const find = async (q: string) => (await w.json(`/api/match?mode=alt${q}`, "POST")).id;
    const oasis = await find("&map=oasis"), today = await find(""), other = await find("&map=c:abcdefghij");
    expect(new Set([oasis, today, other]).size).toBe(3);
    expect([await find("&map=oasis"), await find(""), await find("&map=c:abcdefghij")]).toEqual([oasis, today, other]);
    expect(await w.lobby.wasSearched(oasis)).toBe(true);
    expect((await w.call("/api/match?mode=alt&ranked=1&map=oasis", "POST")).status).toBe(400);
    const live = world(false);
    const first = (await live.json("/api/match?mode=alt&map=oasis", "POST")).id;
    expect((await live.json("/api/match?mode=alt", "POST")).id).toBe(first);
    expect((await live.call("/api/match?mode=alt&ranked=1&map=oasis", "POST")).status).toBe(200);
  });

  it("publish, list, get and the limits; the routes exist on live too (V774)", async () => {
    const w = world();
    const map = { v: 1, name: "Oase", w: 6000, h: 4000, layers: {}, items: [], units: [], sides: [] };
    const post = (body: Any, origin?: string) => w.call("/api/maps", "POST", typeof body === "string" ? body : JSON.stringify(body), origin);
    const { id } = await (await post({ name: " Oase\u0007 ", by: "", map })).json() as Any;
    expect(id).toMatch(/^[a-z0-9]{10}$/);
    expect((await w.json("/api/maps")).maps).toEqual([{ id, name: "Oase", by: "", w: 6000, h: 4000, at: expect.any(Number) }]);
    expect((await w.json(`/api/maps/${id}`)).map).toEqual(map);
    expect((await w.call("/api/maps/aaaaaaaaaa")).status).toBe(404);
    for (const bad of ["{", { name: "", by: "", map }, { name: "x".repeat(41), by: "", map }, { name: "x", by: "y".repeat(17), map }, { name: "x", by: "", map: { ...map, w: 99999 } }, { name: "x", by: "", map: { ...map, units: Array(301).fill({}) } }])
      expect((await post(bad)).status).toBe(400);
    expect((await post("x".repeat(600_001))).status).toBe(413);
    expect((await post({ name: "x", by: "", map }, "https://evil.test")).status).toBe(403);
    for (let i = 0; i < MAPS_MAX; i++) await w.lobby.publishMap(`n${i}`, "", map);
    const list = (await w.json("/api/maps")).maps;
    expect([list.length, list[0].name]).toEqual([MAPS_MAX, `n${MAPS_MAX - 1}`]);
    expect(w.store.m.has(`map:${id}`)).toBe(false);
    expect((await world(false).call("/api/maps")).status).toBe(200);
  });
});

it("the limits of the server are those of the editor", () => {
  expect(MAP_LIM).toEqual({ w: LIM.w.slice(0, 2), h: LIM.h.slice(0, 2), items: LIM.items, units: LIM.units });
});

describe("the community map that comes with the game", () => {
  const copy = JSON.stringify({ v: 1, name: "Vostokgorod", w: 30600, h: 22100, layers: {}, items: [], units: [] });
  it("is set into the list once, keeps its place when the list is full, and the list works without its file", async () => {
    const { env, lobby, json } = world(); const files = vi.fn(async () => new Response(copy));
    expect((await json("/api/maps")).maps).toEqual([]); // no file at hand: an empty list, no error
    env.ASSETS = { fetch: files };
    expect((await json("/api/maps")).maps).toMatchObject([{ id: BUILT_IN.id, name: "Vostokgorod", by: "No Man's Table", w: 30600, h: 22100 }]);
    await json("/api/maps"); expect(files).toHaveBeenCalledTimes(1);
    for (let i = 0; i < MAPS_MAX + 3; i++) await lobby.publishMap(`m${i}`, "Ada", { w: 1000, h: 1000 } as Any);
    const list = (await json("/api/maps")).maps; expect(list).toHaveLength(MAPS_MAX + 1); expect(list.filter((m: Any) => m.id === BUILT_IN.id)).toHaveLength(1);
    expect((await json(`/api/maps/${BUILT_IN.id}`)).map.w).toBe(30600);
  });
});
