import { newGameId } from "./lobby";

export { GameRoom } from "./game-room";
export { Lobby } from "./lobby";

const GAME_ID = /^[a-z0-9]{6,32}$/;

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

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
      return stub.fetch(request);
    }

    // Everything else is served from ./public by the assets binding.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
