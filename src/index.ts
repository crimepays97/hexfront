import { cheatsOn, handleAuth, isAdmin, userOf } from "./auth";
import { PT_BYTES, ptClean } from "./playtest";
import { ADMIN_EXT } from "./admin-ext";
import { TUG_ORDERS, TUG_ORDERS_V2, VERSION } from "./game-room";
import { TUG_UPLOAD_BYTES, tugUpload } from "./tug-store";
import { newGameId } from "./lobby";
import { TAB_ID } from "./presence";
import { modeOf } from "./modes";
import { mapRoutes, offeredMap } from "./maps";
import { filtersOf } from "./balance";
import { TUG_MAX_BYTES, tugRecord } from "./balance-tug";

export { GameRoom } from "./game-room";
export { Lobby } from "./lobby";
export { Stats } from "./stats";

/** Address of the internal value tables; the files of the page are public/regelwerk-*. */
const REGELWERK = "/regelwerk";
const GAME_ID = /^[a-z0-9]{6,32}$/;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** The page for a signed-in account that is not on the list: it shows its own id, so that it can be entered in ADMIN_UIDS. */
const denied = (name: string, uid: string) => new Response(`<!doctype html><meta charset=utf-8><title>Kein Zugang</title><body style="font:16px system-ui;background:#10151a;color:#cfd8dc;padding:40px;max-width:560px"><h2>Kein Zugang</h2><p>Du bist als <b>${esc(name)}</b> angemeldet, aber dieses Konto ist nicht freigegeben.</p><p>Deine Konto-ID: <code style="background:#1d262e;padding:2px 6px">${esc(uid)}</code></p><p>Zum Freigeben diese ID in die Worker-Variable <code>ADMIN_UIDS</code> eintragen.</p>`, { status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });

const REPO = "crimepays97/hexfront";
/** What is on the branch staging and not yet on main (GitHub compare, the repo is public); cached for two minutes against the rate limit. */
async function pending(env: Env): Promise<unknown> {
  const cache = caches.default, key = new Request("https://cache.hexfront.invalid/pending");
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const headers: Record<string, string> = { "User-Agent": "hexfront-admin", Accept: "application/vnd.github+json" };
  if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  let out: unknown;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/compare/main...staging?per_page=100`, { headers });
    if (r.status === 404) out = { ok: false, error: "Der Zweig staging fehlt auf GitHub." };
    else if (!r.ok) out = { ok: false, error: "GitHub antwortet mit " + r.status + (r.status === 403 ? " (Abfragegrenze, gleich wieder)" : "") };
    else {
      const j = (await r.json()) as { ahead_by: number; behind_by: number; html_url: string; commits: { sha: string; html_url: string; commit: { message: string; author: { name: string; date: string } } }[]; files?: { additions: number; deletions: number }[] };
      out = {
        ok: true, ahead: j.ahead_by, behind: j.behind_by, url: j.html_url, files: j.files?.length ?? 0,
        add: (j.files ?? []).reduce((a, f) => a + f.additions, 0), del: (j.files ?? []).reduce((a, f) => a + f.deletions, 0),
        commits: j.commits.slice().reverse().map((c) => ({ sha: c.sha.slice(0, 7), url: c.html_url, msg: c.commit.message.split("\n")[0].slice(0, 160), who: c.commit.author.name, at: c.commit.author.date })),
      };
    }
  } catch { out = { ok: false, error: "GitHub nicht erreichbar" }; }
  await cache.put(key, new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=120" } }));
  return out;
}

/** The changes of public/changes.json with their approvals: a change counts as released when `NEED` different admins approved the version it has now. */
const NEED = 2;
type Change = { id: string; version: number; status: string };
/** Where a change stands: ok = at least NEED approvals and no rejection; rejected = NEED rejections; disputed = both sides have a vote (the two have to talk); rejecting = one rejection, the other has not voted. */
function verdict(rows: { id: string; uid: string; ver: number; vote: number; proxy_by?: string | null }[], id: string, ver: number) {
  const mine = rows.filter((x) => x.id === id && x.ver === ver);
  const yes = new Set(mine.filter((x) => x.vote === 1).map((x) => x.uid)).size, no = new Set(mine.filter((x) => x.vote === -1).map((x) => x.uid)).size;
  const state = no >= NEED ? "rejected" : no >= 1 && yes >= 1 ? "disputed" : no >= 1 ? "rejecting" : yes >= NEED ? "ok" : "open";
  return { yes, no, state };
}

type Vote = { id: string; uid: string; name: string; ver: number; at: number; vote: number; proxy_by?: string | null };
/** Internal viewer pages (html and script): test system and local only. */
const VIEWERS = ["/fx-lab", "/gallery", "/model-view", "/perf-view", "/world-view", "/tug-draw-lab"];
/** The one account (PROXY_UID, an admin too) that may enter both approvals at once when the second admin agreed verbally. Nobody when the variable is not set. */
const isProxy = (env: Env, uid: string) => !!env.PROXY_UID && env.PROXY_UID.trim() === uid && isAdmin(env, uid);
/** The second admin account for the proxy: the first one in ADMIN_UIDS that is not the proxy itself. */
const otherAdmin = (env: Env, uid: string) => (env.ADMIN_UIDS ?? "").split(/[\s,;]+/).filter(Boolean).find((u) => u !== uid);
const LIVE = "https://nomanstable.winningson.workers.dev";
/** The test worker keeps no votes of its own when APPROVAL_SECRET is set: they live on the live worker, so a vote counts on both pages. */
const shared = (env: Env) => env.STAGING === "1" && !!env.APPROVAL_SECRET;
/** Fetch on the live worker: over the service binding on the test worker (workers.dev to workers.dev fails with error 1042), directly in local tests. */
const liveFetch = (env: Env, url: string, init?: RequestInit) => { const b = (env as { LIVE?: { fetch: typeof fetch } }).LIVE; return b && !env.LIVE_ORIGIN ? b.fetch(url, init) : fetch(url, init); };
const liveSync = (env: Env, init?: RequestInit) => liveFetch(env, `${env.LIVE_ORIGIN || LIVE}/api/approvals-sync`, { ...init, headers: { "x-approval-secret": env.APPROVAL_SECRET!, "Content-Type": "application/json" } });
/** The VERSION running on live, for the changelog of /regelwerk: asked server side (no CORS on live), fixed address, short timeout, kept for a minute. */
let liveSeen: { at: number; value: { ok: boolean; version?: number } } | null = null;
async function liveVersion(env: Env): Promise<{ ok: boolean; version?: number }> {
  if (liveSeen && Date.now() - liveSeen.at < 60_000) return liveSeen.value;
  try {
    const r = await liveFetch(env, `${LIVE}/api/me`, { signal: AbortSignal.timeout(3000) });
    const version = ((await r.json()) as { version?: unknown }).version;
    if (!r.ok || typeof version !== "number") return { ok: false };
    liveSeen = { at: Date.now(), value: { ok: true, version } };
    return liveSeen.value;
  } catch { return { ok: false }; }
}
/** Compares two strings in constant time. */
function same(a: string, b: string): boolean { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

async function approvalState(env: Env, origin: string) {
  const r = await env.ASSETS.fetch(new Request(`${origin}/changes.json`));
  const items = r.ok ? (((await r.json()) as { items?: Change[] }).items ?? []) : [];
  let rows: Vote[] = [], down = false, why = 0; // why: the status live answered with (0: no answer at all)
  if (shared(env)) {
    try { const l = await liveSync(env); if (l.ok) rows = (await l.json()) as Vote[]; else { down = true; why = l.status; } } catch { down = true; }
  } else rows = await env.STATS.get(env.STATS.idFromName("main")).approvals();
  return { items, rows, shared: shared(env), down, why };
}

/** /api/tug/*: see docs/packages/tauziehen-speicherung.md. Answers carry names, never account ids. */
async function tugRoutes(request: Request, env: Env, url: URL): Promise<Response> {
  const user = await userOf(request, env);
  if (!user) return Response.json({ error: "signed-out" }, { status: 401 });
  const stats = env.STATS.get(env.STATS.idFromName("main")), headers = { "Cache-Control": "no-store" };
  if (url.pathname === "/api/tug/games" && request.method === "POST") {
    if (request.headers.get("Origin") !== url.origin) return Response.json({ error: "forbidden" }, { status: 403 }); // only from our own page
    if (Number(request.headers.get("Content-Length")) > TUG_UPLOAD_BYTES) return Response.json({ error: "too-large" }, { status: 413 });
    const text = await request.text();
    if (text.length > TUG_UPLOAD_BYTES) return Response.json({ error: "too-large" }, { status: 413 });
    let body: unknown = null;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    const m = tugUpload(body, [...TUG_ORDERS, ...TUG_ORDERS_V2], VERSION);
    if (!m) return Response.json({ error: "bad" }, { status: 400 });
    const { seat, ...rest } = m;
    const uids: [string | null, string | null] = seat === 0 ? [user.uid, null] : [null, user.uid];
    const r = await stats.tugAdd({ ...rest, game: `bot:${user.uid}:${rest.data.seed}:${rest.data.ticks}`, uids }, user.uid);
    return r === "ok" ? new Response(null, { status: 204 }) : Response.json({ error: r }, { status: 429 });
  }
  if (url.pathname === "/api/tug/games" && request.method === "DELETE") {
    if (request.headers.get("Origin") !== url.origin) return Response.json({ error: "forbidden" }, { status: 403 });
    return Response.json({ deleted: await stats.tugForget(user.uid) }, { headers });
  }
  if (url.pathname === "/api/tug/optout" && request.method === "POST") {
    if (request.headers.get("Origin") !== url.origin) return Response.json({ error: "forbidden" }, { status: 403 });
    const hidden = ((await request.json().catch(() => null)) as { hidden?: unknown } | null)?.hidden;
    if (typeof hidden !== "boolean") return Response.json({ error: "bad" }, { status: 400 });
    await stats.tugSetOptOut(user.uid, hidden);
    return new Response(null, { status: 204 });
  }
  if (request.method !== "GET") return Response.json({ error: "method" }, { status: 405 });
  if (url.pathname === "/api/tug/optout") return Response.json({ hidden: await stats.tugOptOut(user.uid) }, { headers });
  if (url.pathname === "/api/tug/season") return Response.json(await stats.tugSeasonBoard(user.uid), { headers });
  if (url.pathname === "/api/tug/me") return Response.json(await stats.tugOwn(user.uid), { headers });
  if (url.pathname === "/api/tug/games") return Response.json({ games: await stats.tugGames(user.uid) }, { headers });
  if (url.pathname === "/api/tug/game") {
    const id = url.searchParams.get("id") ?? "";
    const g = id.length <= 40 ? await stats.tugGame(user.uid, id) : null;
    return g ? Response.json(g, { headers }) : Response.json({ error: "none" }, { status: 404 });
  }
  return Response.json({ error: "none" }, { status: 404 });
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    // Sign-in (Discord), the signed-in user and the log-out.
    const auth = await handleAuth(request, env, VERSION);
    if (auth) return auth;

    // Open, read-only summary for the agents that work on the repo (CLAUDE.md): which change is released for live. No names, no texts.
    if (url.pathname === "/api/approvals" && request.method === "GET") {
      const { items, rows } = await approvalState(env, url.origin);
      return Response.json({
        need: NEED, items: items.map((i) => { const v = verdict(rows, i.id, i.version); return { id: i.id, version: i.version, status: i.status, approvals: v.yes, rejections: v.no, state: v.state, ok: i.status === "test" && v.state === "ok" }; }),
      }, { headers: { "Cache-Control": "no-store" } });
    }

    // The test worker reads and writes the votes here (shared secret, only on the live worker).
    if (url.pathname === "/api/approvals-sync") {
      if (env.STAGING === "1" || !env.APPROVAL_SECRET || !same(request.headers.get("x-approval-secret") ?? "", env.APPROVAL_SECRET)) return Response.json({ error: "forbidden" }, { status: 403 });
      const stats = env.STATS.get(env.STATS.idFromName("main"));
      if (request.method === "GET") return Response.json(await stats.approvals(), { headers: { "Cache-Control": "no-store" } });
      if (request.method === "POST") {
        const b = (await request.json().catch(() => null)) as { id?: string; ver?: number; uid?: string; name?: string; vote?: number; both?: { other?: string; on?: boolean } } | null;
        if (b && b.both && typeof b.id === "string" && typeof b.ver === "number" && typeof b.uid === "string" && typeof b.name === "string" && typeof b.both.other === "string" && typeof b.both.on === "boolean") { // the proxy account entered both approvals (the test worker already checked PROXY_UID)
          const r = await stats.approveBoth(b.id, b.ver, b.uid, b.name.slice(0, 80), b.both.other, b.both.on);
          return r === "ok" ? Response.json({ ok: true }) : Response.json({ error: r }, { status: 409 });
        }
        if (!b || typeof b.id !== "string" || typeof b.ver !== "number" || typeof b.uid !== "string" || typeof b.name !== "string" || ![1, 0, -1].includes(b.vote as number)) return Response.json({ error: "bad" }, { status: 400 });
        await stats.approve(b.id, b.ver, b.uid, b.name.slice(0, 80), b.vote as number);
        return Response.json({ ok: true });
      }
      return Response.json({ error: "method" }, { status: 405 });
    }

    // The test worker (STAGING=1) is closed to the accounts in ADMIN_UIDS: nobody else sees the page, the lobby or a match.
    if (env.STAGING === "1") {
      const who = await userOf(request, env);
      if (!who) return url.pathname.startsWith("/api/") ? Response.json({ error: "signed-out" }, { status: 401 }) : Response.redirect(`${url.origin}/api/auth/discord/login`, 302);
      if (!isAdmin(env, who.uid)) return url.pathname.startsWith("/api/") ? Response.json({ error: "forbidden" }, { status: 403 }) : denied(who.name, who.uid);
    }

    // Extra script of the admin page: exists for one account only, everybody else gets the same 404 as for any unknown path.
    if (url.pathname === "/api/admin/ext.js" && request.method === "GET") {
      const u = await userOf(request, env);
      if (u && isProxy(env, u.uid)) return new Response(ADMIN_EXT, { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" } });
      return new Response("Not found", { status: 404 });
    }

    // Admin page and its data: only for the Discord accounts in ADMIN_UIDS.
    if (url.pathname === "/admin" || url.pathname === "/admin.html" || url.pathname === "/api/admin" || url.pathname === "/api/admin/pending" || url.pathname === "/api/admin/approvals" || url.pathname === "/api/admin/approve" || url.pathname === "/api/admin/rank-ban" || url.pathname === "/api/admin/balance") {
      const user = await userOf(request, env);
      const api = url.pathname.startsWith("/api/");
      if (!user) return api ? Response.json({ error: "signed-out" }, { status: 401 }) : Response.redirect(`${url.origin}/api/auth/discord/login?next=admin`, 302);
      if (!isAdmin(env, user.uid)) return api ? Response.json({ error: "forbidden" }, { status: 403 }) : denied(user.name, user.uid);
      if (url.pathname === "/api/admin/rank-ban") { // takes an account out of the leaderboard (or back in) and calculates everybody's points anew
        if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405 });
        const body = (await request.json().catch(() => null)) as { uid?: string; on?: boolean } | null;
        if (!body || typeof body.uid !== "string" || body.uid.length > 80 || typeof body.on !== "boolean") return Response.json({ error: "bad" }, { status: 400 });
        await env.STATS.get(env.STATS.idFromName("main")).rankBan(body.uid, body.on);
        return Response.json({ ok: true });
      }
      if (url.pathname === "/api/admin/balance") { // numbers for balancing (docs/packages/auswertung-balance.md); no personal data in them
        const data = await env.STATS.get(env.STATS.idFromName("main")).balance(filtersOf(url.searchParams), url.searchParams.get("demo") === "1");
        return Response.json(data, { headers: { "Cache-Control": "no-store" } });
      }
      if (url.pathname === "/api/admin/pending") return Response.json(await pending(env), { headers: { "Cache-Control": "no-store" } });
      if (url.pathname === "/api/admin/approvals" && request.method === "GET") {
        const { items, rows, shared: sh, down, why } = await approvalState(env, url.origin);
        const ext = isProxy(env, user.uid) && !!otherAdmin(env, user.uid); // the extra is announced (and its fields sent) to this one account only
        return Response.json({ need: NEED, me: user.uid, ...(ext ? { ext: "/api/admin/ext.js" } : {}), shared: env.STAGING !== "1" || sh, down, why, items: items.map((i) => ({ id: i.id, version: i.version, ...verdict(rows, i.id, i.version), by: rows.filter((x) => x.id === i.id && x.ver === i.version).map((x) => ({ uid: x.uid, name: x.name, at: x.at, vote: x.vote, ...(ext ? { via: x.proxy_by ?? null } : {}) })) })) }, { headers: { "Cache-Control": "no-store" } });
      }
      if (url.pathname === "/api/admin/approve" && request.method === "POST") {
        const body = (await request.json().catch(() => null)) as { id?: string; on?: boolean; vote?: number | string } | null;
        if (body?.vote === "both") { // "both agreed": only the PROXY_UID account; its own approval plus one for the second admin, marked as entered by it (verbal consent)
          if (!isProxy(env, user.uid)) return Response.json({ error: "bad" }, { status: 400 }); // answers like any unknown call
          const other = otherAdmin(env, user.uid), on = body.on !== false;
          const { items: its } = await approvalState(env, url.origin);
          const it = its.find((i) => i.id === body.id);
          if (!it || it.status !== "test" || !other) return Response.json({ error: "bad" }, { status: 400 });
          if (shared(env)) {
            const l = await liveSync(env, { method: "POST", body: JSON.stringify({ id: it.id, ver: it.version, uid: user.uid, name: user.name, both: { other, on } }) }).catch(() => null);
            if (!l || (!l.ok && l.status !== 409)) return Response.json({ error: "live-unreachable" }, { status: 502 });
            if (l.status === 409) return Response.json({ error: "conflict" }, { status: 409 });
          } else if ((await env.STATS.get(env.STATS.idFromName("main")).approveBoth(it.id, it.version, user.uid, user.name, other, on)) !== "ok") return Response.json({ error: "conflict" }, { status: 409 });
          return Response.json({ ok: true });
        }
        const vote = typeof body?.vote === "number" ? body.vote : body?.on === true ? 1 : body?.on === false ? 0 : NaN; // `on` is the old form of the same call
        const { items } = await approvalState(env, url.origin);
        const item = items.find((i) => i.id === body?.id);
        if (!item || item.status !== "test" || ![1, 0, -1].includes(vote)) return Response.json({ error: "bad" }, { status: 400 });
        if (shared(env)) { // the vote is kept on live; if live cannot be reached, nothing is saved here (otherwise the two counts would drift apart)
          const l = await liveSync(env, { method: "POST", body: JSON.stringify({ id: item.id, ver: item.version, uid: user.uid, name: user.name, vote }) }).catch(() => null);
          if (!l || !l.ok) return Response.json({ error: "live-unreachable" }, { status: 502 });
        } else await env.STATS.get(env.STATS.idFromName("main")).approve(item.id, item.version, user.uid, user.name, vote); // the version comes from the server: you approve what is on the test system now
        return Response.json({ ok: true });
      }
      if (url.pathname === "/api/admin/approve" || url.pathname === "/api/admin/approvals") return Response.json({ error: "method" }, { status: 405 });
      if (api) {
        const data = await env.STATS.get(env.STATS.idFromName("main")).admin();
        return Response.json({ ...data, version: VERSION, me: user.uid }, { headers: { "Cache-Control": "no-store" } });
      }
      const page = await env.ASSETS.fetch(new Request(`${url.origin}/admin-page.html`));
      return new Response(page.body, { status: page.status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }

    // Sound page /sound and the saved sound levels (package docs/packages/sound-mixer.md). The page exists on the test system only
    // (STAGING=1, accounts in ADMIN_UIDS); on live it is a 404 and the levels route answers with 0 dB for everything.
    // The paths must also be listed in "run_worker_first" (wrangler.jsonc), otherwise live serves the files straight from ./public.
    if (env.STAGING !== "1" && url.pathname.startsWith("/sound-page")) return new Response("Not found", { status: 404 });
    // The other internal viewers (gallery, effects lab, measuring pages) are closed on live as well (Ben 23.12.2026). The check scripts in
    // test/ open them on a local `wrangler dev`, so localhost stays open. Same rule: list the paths in "run_worker_first".
    if (env.STAGING !== "1" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1" && VIEWERS.some((v) => url.pathname.startsWith(v))) return new Response("Not found", { status: 404 });
    if (url.pathname === "/sound" || url.pathname === "/sound.html" || url.pathname === "/sound-page.html") {
      if (env.STAGING !== "1") return new Response("Not found", { status: 404 });
      const user = await userOf(request, env);
      if (!user) return Response.redirect(`${url.origin}/api/auth/discord/login`, 302);
      if (!isAdmin(env, user.uid)) return denied(user.name, user.uid);
      const page = await env.ASSETS.fetch(new Request(`${url.origin}/sound-page.html`));
      return new Response(page.body, { status: page.status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
    // Internal page "Regelwerk" (all game values as tables, built in the browser from the shipped modules). Test system only, accounts in
    // ADMIN_UIDS; on live every file of the page is a 404. The paths must also be listed in "run_worker_first" (wrangler.jsonc), otherwise
    // live serves the files straight from ./public without asking this code.
    if (url.pathname.startsWith(REGELWERK)) {
      if (env.STAGING !== "1") return new Response("Not found", { status: 404 });
      const user = await userOf(request, env);
      if (!user) return Response.redirect(`${url.origin}/api/auth/discord/login`, 302);
      if (!isAdmin(env, user.uid)) return denied(user.name, user.uid);
      if (url.pathname === `${REGELWERK}-live`) return Response.json(await liveVersion(env), { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
      const isPage = [REGELWERK, `${REGELWERK}.html`, `${REGELWERK}-page`, `${REGELWERK}-page.html`].includes(url.pathname);
      let file = await env.ASSETS.fetch(isPage ? new Request(`${url.origin}${REGELWERK}-page`) : request);
      // The full history is written by the staging build only; without it the committed start state answers, so the page never sees a 404.
      if (url.pathname === `${REGELWERK}-verlauf.json` && file.status === 404) file = await env.ASSETS.fetch(new Request(`${url.origin}${REGELWERK}-verlauf-start.json`));
      const res = new Response(file.body, file);
      res.headers.set("Cache-Control", "no-store");
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      if (isPage) res.headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
      return res;
    }
    if (url.pathname === "/api/sound-levels") {
      if (env.STAGING !== "1") return Response.json({ levels: { trim: {}, group: {}, master: 0 }, live: true }, { headers: { "Cache-Control": "no-store" } });
      return Response.json({ levels: await env.STATS.get(env.STATS.idFromName("main")).soundLevels() }, { headers: { "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/api/sound/apply" || url.pathname === "/api/sound/export") {
      if (env.STAGING !== "1") return Response.json({ error: "not-found" }, { status: 404 });
      const user = await userOf(request, env);
      if (!user) return Response.json({ error: "signed-out" }, { status: 401 });
      if (!isAdmin(env, user.uid)) return Response.json({ error: "forbidden" }, { status: 403 });
      const stats = env.STATS.get(env.STATS.idFromName("main"));
      if (url.pathname === "/api/sound/export") return Response.json(await stats.soundLevels(), { headers: { "Cache-Control": "no-store", "Content-Disposition": 'attachment; filename="sound-levels.json"' } });
      if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405 });
      const body = (await request.json().catch(() => null)) as { levels?: { trim?: Record<string, number>; group?: Record<string, number>; master?: number } } | null;
      const lv = body?.levels;
      const bad = (o: unknown) => o !== undefined && (typeof o !== "object" || o === null || Object.entries(o).some(([k, v]) => k.length > 60 || typeof v !== "number" || !isFinite(v) || v < -24 || v > 12));
      if (!lv || bad(lv.trim) || bad(lv.group) || (lv.master !== undefined && (typeof lv.master !== "number" || lv.master < -24 || lv.master > 12))) return Response.json({ error: "bad" }, { status: 400 });
      const n = await stats.soundApply(lv, user.name);
      return Response.json({ ok: true, stored: n });
    }

    // Notebook of the playtests (playtest.ts, public/playtest.js). Test system only, for good (Bene 1.1.2027): on live the route and the file are a 404.
    if (url.pathname.startsWith("/playtest") && !cheatsOn(env)) return new Response("Not found", { status: 404 });
    if (url.pathname === "/api/playtest") {
      if (!cheatsOn(env)) return Response.json({ error: "not-found" }, { status: 404 });
      const user = await userOf(request, env), headers = { "Cache-Control": "no-store" };
      if (!user) return Response.json({ error: "signed-out" }, { status: 401 });
      if (env.STAGING === "1" && !isAdmin(env, user.uid)) return Response.json({ error: "forbidden" }, { status: 403 });
      const stats = env.STATS.get(env.STATS.idFromName("main"));
      if (request.method === "GET") return Response.json({ items: await stats.ptList(user.uid) }, { headers });
      if (request.headers.get("Origin") !== url.origin) return new Response("Forbidden", { status: 403 }); // only from our own page
      const id = Number(url.searchParams.get("id"));
      if (request.method === "DELETE" && Number.isInteger(id)) { await stats.ptDelete(id, user.uid); return new Response(null, { status: 204 }); }
      if (request.method === "PATCH" && Number.isInteger(id)) { await stats.ptDone(id, url.searchParams.get("done") === "1"); return new Response(null, { status: 204 }); }
      if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405 });
      const text = await request.text();
      let body: unknown = null;
      try { if (text.length <= PT_BYTES) body = JSON.parse(text); } catch { /* not JSON */ }
      const entry = ptClean(body);
      if (!entry) return Response.json({ error: "bad" }, { status: 400 });
      return (await stats.ptAdd(entry, user.uid, user.name, VERSION)) ? new Response(null, { status: 204 }) : Response.json({ error: "full" }, { status: 507 });
    }

    // One finished (or left) match of "Tauziehen" for the balance numbers. Guests too; no name and no account is read or kept.
    if (url.pathname === "/api/tug-report" && request.method === "POST") {
      const origin = request.headers.get("Origin");
      if (origin !== url.origin) return new Response("Forbidden", { status: 403 }); // only from our own page
      if (Number(request.headers.get("Content-Length")) > TUG_MAX_BYTES) return new Response("Too large", { status: 413 });
      const text = await request.text();
      let body: unknown = null;
      try { if (text.length <= TUG_MAX_BYTES) body = JSON.parse(text); } catch { /* not JSON */ }
      const record = tugRecord(body);
      if (!record) return new Response("Bad report", { status: 400 });
      const ok = await env.STATS.get(env.STATS.idFromName("main")).tugMatch(record, request.headers.get("CF-Connecting-IP") ?? "local", (await userOf(request, env))?.uid ?? null, VERSION);
      return new Response(null, { status: ok ? 204 : 429 });
    }

    // "Tauziehen": season board, own lifetime numbers, saved matches and the upload of a match against the computer. Signed-in players only.
    if (url.pathname.startsWith("/api/tug/")) return tugRoutes(request, env, url);

    // Community maps of the map choice (live too since V774).
    if (url.pathname === "/api/maps" || url.pathname.startsWith("/api/maps/")) {
      return mapRoutes(request, env, url);
    }

    // Create a new match and return its id.
    if (url.pathname === "/api/games" && request.method === "POST") {
      return Response.json({ id: newGameId() });
    }

    // Heartbeat of a browser tab (every 45 s while visible): answers how many are on the page. ?id=<random tab id>
    if (url.pathname === "/api/online" && request.method === "POST") {
      const id = url.searchParams.get("id") ?? "";
      if (!TAB_ID.test(id)) return new Response("Invalid id", { status: 400 });
      const online = await env.LOBBY.get(env.LOBBY.idFromName("main")).online(id);
      return Response.json({ online }, { headers: { "Cache-Control": "no-store" } });
    }

    // Quick match: join a waiting player or wait for one. ?own=<id> offers the caller's match, ?mode=alt searches the new Classic,
    // &map=<id> only players with the same map (test system).
    if (url.pathname === "/api/match" && request.method === "POST") {
      if (url.searchParams.get("mode") === "tug") return new Response("Not found", { status: 404 }); // no opponent search for "Tauziehen" yet (package P5); without this it would count as Endless
      const own = url.searchParams.get("own");
      if (own !== null && !GAME_ID.test(own)) return new Response("Invalid game id", { status: 400 });
      const lobby = env.LOBBY.get(env.LOBBY.idFromName("main"));
      const mode = modeOf(url.searchParams.get("mode"));
      const map = offeredMap(url.searchParams.get("map"), env.STAGING === "1");
      if (url.searchParams.get("ranked") === "1") { // ranked: only for signed-in players, never as a guest
        if (map) return Response.json({ error: "map" }, { status: 400 }); // a ranked match is always on today's map
        const user = await userOf(request, env);
        if (!user) return Response.json({ error: "signed-out" }, { status: 401 });
        const r = await env.STATS.get(env.STATS.idFromName("main")).rating(user.uid, mode);
        if (!r) return Response.json({ error: "banned" }, { status: 403 });
        return Response.json({ id: await lobby.matchRanked(own, user.uid, r.rating, mode), ranked: true });
      }
      return Response.json({ id: await lobby.match(own, mode, mode === "alt" ? map : "") });
    }

    // Connect to a match: /api/games/<id>/ws
    const match = url.pathname.match(/^\/api\/games\/([^/]+)\/ws$/);
    if (match) {
      const gameId = match[1];
      if (!GAME_ID.test(gameId)) return new Response("Invalid game id", { status: 400 });
      const stub = env.GAME_ROOM.get(env.GAME_ROOM.idFromName(gameId));
      // The room learns who is signed in only from here: headers the browser sent itself are dropped first.
      const headers = new Headers(request.headers);
      for (const h of ["x-hf-uid", "x-hf-name", "x-hf-avatar", "x-hf-game"]) headers.delete(h);
      headers.set("x-hf-game", gameId);
      const user = await userOf(request, env);
      if (user) { headers.set("x-hf-uid", user.uid); headers.set("x-hf-name", encodeURIComponent(user.name)); if (user.avatar) headers.set("x-hf-avatar", user.avatar); }
      return stub.fetch(new Request(request, { headers }));
    }

    // Everything else is served from ./public by the assets binding.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
