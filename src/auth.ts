// Sign-in with Discord (OAuth2, scope `identify`) and the session cookie. The server keeps no session table: the cookie carries the user,
// signed with HMAC-SHA256 under SESSION_SECRET, so a changed cookie does not verify. The game rooms never see the cookie; the worker checks
// it and hands the result to the room in headers (index.ts), after removing any such header the browser sent itself.

import { modeOf } from "./modes";

export interface SessionUser {
  /** Account id: "d<discord id>", or "fake:<name>" for the local test login. */
  uid: string;
  name: string;
  avatar: string | null;
}

interface Session extends SessionUser {
  exp: number;
}

export const COOKIE = "hf_session";
const STATE_COOKIE = "hf_state";
const NEXT_COOKIE = "hf_next";
const SESSION_MS = 180 * 24 * 60 * 60 * 1000; // half a year, and every visit (/api/me) starts it anew: whoever plays now and then stays signed in
const enc = new TextEncoder();

const b64 = (s: string) => btoa(String.fromCharCode(...enc.encode(s))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0)));
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function key(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
const mac = async (secret: string, data: string) => hex(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(data)));

/** token = base64url(session json) + "." + signature */
export async function signSession(secret: string, user: SessionUser, now = Date.now()): Promise<string> {
  const body = b64(JSON.stringify({ ...user, exp: now + SESSION_MS } satisfies Session));
  return `${body}.${await mac(secret, body)}`;
}

/** The user of a valid, unexpired token; null for anything else. */
export async function verifySession(secret: string | undefined, token: string | null | undefined, now = Date.now()): Promise<SessionUser | null> {
  if (!secret || !token) return null;
  const i = token.lastIndexOf(".");
  if (i < 1) return null;
  const body = token.slice(0, i), sig = token.slice(i + 1);
  if (!/^[0-9a-f]{64}$/.test(sig)) return null;
  const ok = await crypto.subtle.verify("HMAC", await key(secret), Uint8Array.from(sig.match(/../g)!, (h) => parseInt(h, 16)), enc.encode(body));
  if (!ok) return null;
  try {
    const s = JSON.parse(unb64(body)) as Session;
    if (typeof s.uid !== "string" || typeof s.name !== "string" || !(s.exp > now)) return null;
    return { uid: s.uid, name: s.name, avatar: typeof s.avatar === "string" ? s.avatar : null };
  } catch {
    return null;
  }
}

/** Account ids ("d<discord id>") that may open the admin page: the text variable ADMIN_UIDS, comma separated. Nobody when it is not set. */
export const cheatsOn = (env: Env) => env.STAGING === "1" || env.DISCORD_FAKE === "1";
export const isAdmin = (env: Env, uid: string) => (env.ADMIN_UIDS ?? "").split(/[\s,;]+/).filter(Boolean).includes(uid);

export function cookieOf(request: Request, name: string): string | null {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

const setCookie = (name: string, value: string, request: Request, maxAgeS: number) =>
  `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeS}${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;

export async function userOf(request: Request, env: Env): Promise<SessionUser | null> {
  return verifySession(env.SESSION_SECRET, cookieOf(request, COOKIE));
}

const clean = (s: unknown, n: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n) : "");

/** The /api/auth/* and /api/me routes; null when the path is none of them. */
/** `ver`: the rules version of today (game-room.ts VERSION), so that the statistics page can tell current matches from old ones. */
export async function handleAuth(request: Request, env: Env, ver = 0): Promise<Response | null> {
  const url = new URL(request.url);
  const stats = () => env.STATS.get(env.STATS.idFromName("main"));

  if (url.pathname === "/api/me" && request.method === "GET") {
    const user = await userOf(request, env);
    if (user) await stats().seen(user.uid).catch(() => {}); // for the admin page: when was whom last here
    const profile = user ? await stats().profile(user.uid) : null;
    const headers = new Headers({ "Cache-Control": "no-store" });
    if (user && env.SESSION_SECRET) headers.append("Set-Cookie", setCookie(COOKIE, await signSession(env.SESSION_SECRET, user), request, SESSION_MS / 1000)); // the sign-in is kept in the browser and renewed at every visit
    return Response.json({ version: ver, user, stats: profile, cheats: env.STAGING === "1" || env.DISCORD_FAKE === "1", discord: !!(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET && env.SESSION_SECRET), fake: env.DISCORD_FAKE === "1" && !!env.SESSION_SECRET }, { headers });
  }

  // the statistics page: my numbers in full, and the board of everybody (for comparing among friends)
  if (url.pathname === "/api/stats" && request.method === "GET") {
    const user = await userOf(request, env);
    if (!user) return Response.json({ error: "signed-out" }, { status: 401 });
    const [me, board] = await Promise.all([stats().full(user.uid), stats().board()]);
    return Response.json({ me, board, uid: user.uid }, { headers: { "Cache-Control": "no-store" } });
  }

  // the leaderboard of the main menu (rank points); everybody may look, the player's own place is added when signed in
  if (url.pathname === "/api/leaderboard" && request.method === "GET") {
    const user = await userOf(request, env);
    return Response.json({ ...(await stats().leaderboard(user?.uid ?? null, 100, modeOf(url.searchParams.get("mode")))), uid: user?.uid ?? null }, { headers: { "Cache-Control": "no-store" } });
  }

  // the history of my matches (for the filters) and one match to look at again
  if (url.pathname === "/api/stats/matches" && request.method === "GET") {
    const user = await userOf(request, env);
    if (!user) return Response.json({ error: "signed-out" }, { status: 401 });
    return Response.json({ rows: await stats().history(user.uid), ver }, { headers: { "Cache-Control": "no-store" } });
  }
  if (url.pathname === "/api/stats/match" && request.method === "GET") {
    const user = await userOf(request, env);
    if (!user) return Response.json({ error: "signed-out" }, { status: 401 });
    const id = url.searchParams.get("id") ?? "";
    if (id.length > 120) return Response.json({ error: "bad" }, { status: 400 });
    const m = await stats().matchDetail(user.uid, id);
    return m ? Response.json(m, { headers: { "Cache-Control": "no-store" } }) : Response.json({ error: "none" }, { status: 404 });
  }

  if (url.pathname === "/api/auth/logout" && request.method === "POST") {
    return new Response(null, { status: 204, headers: { "Set-Cookie": setCookie(COOKIE, "", request, 0) } });
  }

  // local test login, only with DISCORD_FAKE=1 in .dev.vars (never set in production)
  if (url.pathname === "/api/auth/fake" && request.method === "GET" && env.DISCORD_FAKE === "1" && env.SESSION_SECRET) {
    const name = clean(url.searchParams.get("name"), 20) || "Tester";
    const user: SessionUser = { uid: "fake:" + name.toLowerCase(), name, avatar: null };
    await stats().upsertUser(user.uid, user.name, user.avatar);
    const token = await signSession(env.SESSION_SECRET, user);
    return new Response(null, { status: 302, headers: { Location: "/", "Set-Cookie": setCookie(COOKIE, token, request, SESSION_MS / 1000) } });
  }

  if (url.pathname === "/api/auth/discord/login" && request.method === "GET") {
    if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !env.SESSION_SECRET) return Response.json({ error: "not-configured" }, { status: 503 });
    const state = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const redirect = `${url.origin}/api/auth/discord/callback`;
    const next = url.searchParams.get("next") === "admin"; // after signing in, go on to /admin
    const to = `https://discord.com/oauth2/authorize?${new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, redirect_uri: redirect, response_type: "code", scope: "identify", state, prompt: "none" })}`;
    const h = new Headers({ Location: to });
    h.append("Set-Cookie", setCookie(STATE_COOKIE, state, request, 600));
    h.append("Set-Cookie", setCookie(NEXT_COOKIE, next ? "admin" : "", request, next ? 600 : 0));
    return new Response(null, { status: 302, headers: h });
  }

  if (url.pathname === "/api/auth/discord/callback" && request.method === "GET") {
    if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !env.SESSION_SECRET) return Response.json({ error: "not-configured" }, { status: 503 });
    const state = url.searchParams.get("state"), code = url.searchParams.get("code");
    if (!code || !state || state !== cookieOf(request, STATE_COOKIE)) return new Response("Anmeldung abgelehnt (state).", { status: 400 });
    const tok = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET, grant_type: "authorization_code", code, redirect_uri: `${url.origin}/api/auth/discord/callback` }),
    });
    if (!tok.ok) {
      // Discord names the reason (invalid_client = wrong id or secret, invalid_grant = code or redirect); no secret is part of it
      const why = ((await tok.json().catch(() => ({}))) as { error?: string }).error;
      console.error("discord token", tok.status, why);
      return new Response("Anmeldung bei Discord fehlgeschlagen" + (why && /^[a-z_]{3,40}$/.test(why) ? " (" + why + ")" : "") + ".", { status: 502 });
    }
    const { access_token } = (await tok.json()) as { access_token?: string };
    const me = access_token ? await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${access_token}` } }) : null;
    if (!me?.ok) return new Response("Discord-Profil konnte nicht gelesen werden.", { status: 502 });
    const d = (await me.json()) as { id?: string; username?: string; global_name?: string | null; avatar?: string | null };
    if (!d.id || !/^\d{5,25}$/.test(d.id)) return new Response("Discord-Profil ungültig.", { status: 502 });
    const user: SessionUser = {
      uid: "d" + d.id,
      name: clean(d.global_name || d.username, 20) || "Spieler",
      avatar: d.avatar && /^[a-z0-9_]+$/i.test(d.avatar) ? `https://cdn.discordapp.com/avatars/${d.id}/${d.avatar}.png?size=64` : null,
    };
    await stats().upsertUser(user.uid, user.name, user.avatar);
    const headers = new Headers({ Location: cookieOf(request, NEXT_COOKIE) === "admin" ? "/admin" : "/" });
    headers.append("Set-Cookie", setCookie(NEXT_COOKIE, "", request, 0));
    headers.append("Set-Cookie", setCookie(COOKIE, await signSession(env.SESSION_SECRET, user), request, SESSION_MS / 1000));
    headers.append("Set-Cookie", setCookie(STATE_COOKIE, "", request, 0));
    return new Response(null, { status: 302, headers });
  }

  return null;
}
