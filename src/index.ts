import { handleAuth, userOf } from "./auth";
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
