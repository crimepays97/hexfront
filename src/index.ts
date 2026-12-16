import { handleAuth, isAdmin, userOf } from "./auth";
import { VERSION } from "./game-room";
import { newGameId } from "./lobby";

export { GameRoom } from "./game-room";
export { Lobby } from "./lobby";
export { Stats } from "./stats";

const GAME_ID = /^[a-z0-9]{6,32}$/;

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    // Sign-in (Discord), the signed-in user and the log-out.
    const auth = await handleAuth(request, env, VERSION);
    if (auth) return auth;

    // Admin page and its data: only for the Discord accounts in ADMIN_UIDS.
    if (url.pathname === "/admin" || url.pathname === "/admin.html" || url.pathname === "/api/admin") {
      const user = await userOf(request, env);
      const api = url.pathname === "/api/admin";
      if (!user) return api ? Response.json({ error: "signed-out" }, { status: 401 }) : Response.redirect(`${url.origin}/api/auth/discord/login?next=admin`, 302);
      if (!isAdmin(env, user.uid)) {
        if (api) return Response.json({ error: "forbidden" }, { status: 403 });
        const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
        return new Response(`<!doctype html><meta charset=utf-8><title>Kein Zugang</title><body style="font:16px system-ui;background:#10151a;color:#cfd8dc;padding:40px;max-width:560px"><h2>Kein Zugang</h2><p>Du bist als <b>${esc(user.name)}</b> angemeldet, aber dieses Konto ist nicht freigegeben.</p><p>Deine Konto-ID: <code style="background:#1d262e;padding:2px 6px">${esc(user.uid)}</code></p><p>Zum Freigeben diese ID in die Worker-Variable <code>ADMIN_UIDS</code> eintragen.</p>`, { status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
      }
      if (api) {
        const data = await env.STATS.get(env.STATS.idFromName("main")).admin();
        return Response.json({ ...data, version: VERSION, me: user.uid }, { headers: { "Cache-Control": "no-store" } });
      }
      const page = await env.ASSETS.fetch(new Request(`${url.origin}/admin-page.html`));
      return new Response(page.body, { status: page.status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }

    // Create a new match and return its id.
    if (url.pathname === "/api/games" && request.method === "POST") {
      return Response.json({ id: newGameId() });
    }

    // Quick match: join a waiting player or wait for one. ?own=<id> offers the caller's match.
    if (url.pathname === "/api/match" && request.method === "POST") {
      const own = url.searchParams.get("own");
      if (own !== null && !GAME_ID.test(own)) return new Response("Invalid game id", { status: 400 });
      const lobby = env.LOBBY.get(env.LOBBY.idFromName("main"));
      return Response.json({ id: await lobby.match(own) });
    }

    // Connect to a match: /api/games/<id>/ws
    const match = url.pathname.match(/^\/api\/games\/([^/]+)\/ws$/);
    if (match) {
      const gameId = match[1];
      if (!GAME_ID.test(gameId)) return new Response("Invalid game id", { status: 400 });
      const stub = env.GAME_ROOM.get(env.GAME_ROOM.idFromName(gameId));
      // The room learns who is signed in only from here: headers the browser sent itself are dropped first.
      const headers = new Headers(request.headers);
      for (const h of ["x-hf-uid", "x-hf-name", "x-hf-avatar"]) headers.delete(h);
      const user = await userOf(request, env);
      if (user) { headers.set("x-hf-uid", user.uid); headers.set("x-hf-name", encodeURIComponent(user.name)); if (user.avatar) headers.set("x-hf-avatar", user.avatar); }
      return stub.fetch(new Request(request, { headers }));
    }

    // Everything else is served from ./public by the assets binding.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
