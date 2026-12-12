export { GameRoom } from "./game-room";

const GAME_ID = /^[a-z0-9]{6,32}$/;

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    // Create a new match and return its id.
    if (url.pathname === "/api/games" && request.method === "POST") {
      const id = crypto.randomUUID().replaceAll("-", "").slice(0, 10);
      return Response.json({ id });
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
