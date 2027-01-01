// Map choice (test system only, env.STAGING): the id of a map and the community maps that the lobby keeps. The server never runs the
// simulation, so for a match the id is all it needs; the content of a map is only checked roughly here, the browser cleans it (cleanMap).
import { userOf } from "./auth";
import type { Lobby } from "./lobby";

/** The limits of public/map-data.js (LIM), written out so that the worker does not bundle the rules of the game; a test keeps them equal. */
export const MAP_LIM = { w: [1000, 32000], h: [1000, 24000], items: 4000, units: 300 };

/** '' = today's map | an official map | "c:<id>" for a community map. Anything else counts as ''. */
export const mapId = (v: unknown): string => (typeof v === "string" && /^(?:[a-z0-9-]{1,32}|c:[a-z0-9]{10})$/.test(v) ? v : "");

/** Official maps that live offers too: the entries of public/maps/list.js without test: true or off: true (a test keeps them equal). */
export const LIVE_MAPS: string[] = [];
/** The map a room or a search may use: the test system takes every id, live the official maps above and community maps. */
export const offeredMap = (v: unknown, staging: boolean): string => { const id = mapId(v); return staging || id.startsWith("c:") || LIVE_MAPS.includes(id) ? id : ""; };

export const MAP_BODY_MAX = 600_000;
export const MAPS_MAX = 200;
/** The community map that comes with the game (Bene 31.12.2026): set into the list when it is missing, never pushed out by newer ones. A match on it plays public/maps/vostokgorod.js (VOSTOK in public/maps/list.js). */
export const BUILT_IN = { id: "vostokgoro", name: "Vostokgorod", by: "No Man's Table", file: "/maps/vostokgorod.json" };

/** plays: started matches on the map; stars: sum of all ratings (1 to 5 each), votes: how many gave one. Absent: none yet. */
export interface MapInfo { id: string; name: string; by: string; w: number; h: number; at: number; plays?: number; stars?: number; votes?: number }
/** How many accounts one map keeps a rating of. */
export const VOTERS_MAX = 5000;

const clean = (v: unknown, min: number, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim();
  return t.length >= min && t.length <= max ? t : null;
};
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const within = (v: unknown, [lo, hi]: number[]) => typeof v === "number" && v >= lo && v <= hi;

/** The body of POST /api/maps, checked; null: bad input. */
export function publishOf(body: unknown): { name: string; by: string; map: Record<string, {}> } | null {
  if (!isObj(body)) return null;
  const name = clean(body.name, 1, 40), by = clean(body.by, 0, 20), m = body.map;
  if (name === null || by === null || !isObj(m)) return null;
  if (typeof m.v !== "number" || typeof m.name !== "string" || !within(m.w, MAP_LIM.w) || !within(m.h, MAP_LIM.h) || !isObj(m.layers)) return null;
  if (!Array.isArray(m.items) || m.items.length > MAP_LIM.items || !Array.isArray(m.units) || m.units.length > MAP_LIM.units || !Array.isArray(m.sides)) return null;
  return { name, by, map: m as Record<string, {}> };
}

/** The list of the community maps, with the one that comes with the game. */
async function withBuiltIn(lobby: DurableObjectStub<Lobby>, env: Env, url: URL): Promise<MapInfo[]> {
  const maps = await lobby.listMaps();
  if (maps.some((m) => m.id === BUILT_IN.id)) return maps;
  try {
    const file = await env.ASSETS.fetch(new Request(`${url.origin}${BUILT_IN.file}`));
    if (!file.ok) return maps;
    await lobby.keepBuiltIn(BUILT_IN.name, BUILT_IN.by, (await file.json()) as Record<string, {}>);
    return await lobby.listMaps();
  } catch { return maps; } // the maps of the players matter more than this one
}

/** /api/maps, /api/maps/<id> and /api/maps/<id>/rate (signed in only: one rating per account). Open on live too since V774. */
export async function mapRoutes(request: Request, env: Env, url: URL): Promise<Response> {
  const lobby = env.LOBBY.get(env.LOBBY.idFromName("main"));
  const head = { headers: { "Cache-Control": "no-store" } };
  if (url.pathname === "/api/maps") {
    if (request.method === "GET") return Response.json({ maps: await withBuiltIn(lobby, env, url) }, head);
    if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405 });
    if (request.headers.get("Origin") !== url.origin) return Response.json({ error: "forbidden" }, { status: 403 }); // only from our own page
    const large = () => Response.json({ error: "large" }, { status: 413 });
    if (Number(request.headers.get("Content-Length")) > MAP_BODY_MAX) return large();
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAP_BODY_MAX) return large();
    let body: unknown = null;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    const p = publishOf(body);
    if (!p) return Response.json({ error: "bad" }, { status: 400 });
    return Response.json({ id: await lobby.publishMap(p.name, p.by, p.map) }, head);
  }
  const rate = url.pathname.match(/^\/api\/maps\/([a-z0-9]{10})\/rate$/)?.[1];
  if (rate) {
    if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405 });
    if (request.headers.get("Origin") !== url.origin) return Response.json({ error: "forbidden" }, { status: 403 });
    const user = await userOf(request, env);
    if (!user) return Response.json({ error: "login" }, { status: 401 });
    let stars: unknown = null;
    try { stars = ((await request.json()) as { stars?: unknown } | null)?.stars; } catch { /* not JSON */ }
    if (!Number.isInteger(stars) || (stars as number) < 1 || (stars as number) > 5) return Response.json({ error: "bad" }, { status: 400 });
    const done = await lobby.rateMap(rate, user.uid, stars as number);
    return done ? Response.json(done, head) : Response.json({ error: "not-found" }, { status: 404 });
  }
  const id = url.pathname.match(/^\/api\/maps\/([a-z0-9]{10})$/)?.[1];
  const found = id && request.method === "GET" ? await lobby.getMap(id, (await userOf(request, env))?.uid ?? null) : null;
  return found ? Response.json(found, head) : Response.json({ error: "not-found" }, { status: 404 });
}
