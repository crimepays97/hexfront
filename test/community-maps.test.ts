// Community maps: search, how often a map was played and the rating (one per account).
import { describe, expect, it, vi } from "vitest";

const who = { user: null as null | { uid: string; name: string } };
vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));
vi.mock("../src/auth", () => ({ userOf: async () => who.user }));

import { Lobby } from "../src/lobby";
import { MAPS_MAX, mapRoutes } from "../src/maps";
// @ts-ignore plain JS module
import { average, searchMaps } from "../public/map-community.js";

type Any = any; // eslint-disable-line

function world() {
  const m = new Map<string, Any>(), env: Any = {};
  const store = {
    m,
    get: async (k: string) => structuredClone(m.get(k)),
    put: async (k: string | Record<string, Any>, v?: Any) => { for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) m.set(a, structuredClone(b)); },
    delete: async (k: string) => { m.delete(k); },
  };
  const lobby = new (Lobby as Any)({ storage: store, blockConcurrencyWhile: (f: () => Any) => f() }, env) as Lobby;
  env.LOBBY = { idFromName: () => 0, get: () => lobby };
  const call = async (path: string, body?: unknown, origin = "https://t.test") => {
    const url = new URL(`https://t.test${path}`);
    const r = await mapRoutes(new Request(url, { method: body === undefined ? "GET" : "POST", body: body === undefined ? undefined : JSON.stringify(body), headers: { Origin: origin } }) as Any, env, url);
    return { status: r.status, body: (await r.json()) as Any };
  };
  return { m, lobby, call };
}
const map = { v: 1, name: "Oase", w: 6000, h: 4000, layers: {}, items: [], units: [], sides: [] };

describe("community maps", () => {
  it("counts the started matches of a map", async () => {
    const w = world(), id = await w.lobby.publishMap("Oase", "Ada", map);
    await w.lobby.countPlay(id); await w.lobby.countPlay(id); await w.lobby.countPlay("aaaaaaaaaa");
    expect((await w.call("/api/maps")).body.maps[0].plays).toBe(2);
    expect((await w.call(`/api/maps/${id}`)).body).toMatchObject({ plays: 2, mine: 0, map });
  });

  it("one rating per account, signed in only", async () => {
    const w = world(), id = await w.lobby.publishMap("Oase", "", map), rate = `/api/maps/${id}/rate`;
    who.user = null;
    expect((await w.call(rate, { stars: 5 })).status).toBe(401);
    who.user = { uid: "a", name: "Ada" };
    for (const stars of [0, 6, 2.5, "5", null]) expect((await w.call(rate, { stars })).status).toBe(400);
    expect((await w.call(rate, { stars: 5 }, "https://evil.test")).status).toBe(403);
    expect((await w.call("/api/maps/aaaaaaaaaa/rate", { stars: 5 })).status).toBe(404);
    expect((await w.call(rate, { stars: 5 })).body).toEqual({ stars: 5, votes: 1, mine: 5 });
    expect((await w.call(rate, { stars: 2 })).body).toEqual({ stars: 2, votes: 1, mine: 2 }); // the new one replaces the old one
    who.user = { uid: "b", name: "Ben" };
    expect((await w.call(rate, { stars: 4 })).body).toEqual({ stars: 6, votes: 2, mine: 4 });
    expect((await w.call(`/api/maps/${id}`)).body.mine).toBe(4);
    who.user = null;
    expect((await w.call(`/api/maps/${id}`)).body).toMatchObject({ stars: 6, votes: 2, mine: 0 });
  });

  it("the ratings go with the map when it drops out of the list", async () => {
    const w = world(), id = await w.lobby.publishMap("alt", "", map);
    await w.lobby.rateMap(id, "a", 3);
    for (let i = 0; i < MAPS_MAX; i++) await w.lobby.publishMap(`n${i}`, "", map);
    expect([w.m.has(`map:${id}`), w.m.has(`votes:${id}`)]).toEqual([false, false]);
  });

  it("search by the name of the map or of its creator", () => {
    const maps = [{ name: "Oase", by: "Ada" }, { name: "Hafen", by: "Ben" }, { name: "Grenze", by: "" }];
    expect(searchMaps(maps, "  oas ").map((m: Any) => m.name)).toEqual(["Oase"]);
    expect(searchMaps(maps, "BEN").map((m: Any) => m.name)).toEqual(["Hafen"]);
    expect(searchMaps(maps, "")).toHaveLength(3);
    expect(searchMaps(maps, "xyz")).toEqual([]);
    expect([average({ stars: 13, votes: 3 }, "de"), average({ stars: 13, votes: 3 }, "en"), average({}, "de")]).toEqual(["4,3", "4.3", ""]);
  });
});
