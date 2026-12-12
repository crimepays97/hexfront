import { DurableObject } from "cloudflare:workers";

interface Waiting {
  id: string;
  at: number;
}

/** A new host needs a moment to open its WebSocket. */
const CONNECT_GRACE_MS = 10_000;

export const newGameId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 10);

/** Single Durable Object that pairs players looking for an opponent. */
export class Lobby extends DurableObject<Env> {
  /**
   * Returns the match to join: the one of a waiting player, or else the caller's
   * own (`own`, or a new one), which then waits for the next caller.
   */
  async match(own: string | null): Promise<string> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const waiting = await this.ctx.storage.get<Waiting>("waiting");
      if (waiting && waiting.id !== own && (await this.isOpen(waiting))) {
        await this.ctx.storage.delete("waiting");
        return waiting.id;
      }
      const id = own ?? newGameId();
      await this.ctx.storage.put("waiting", { id, at: Date.now() } satisfies Waiting);
      return id;
    });
  }

  private async isOpen(w: Waiting): Promise<boolean> {
    const room = this.env.GAME_ROOM.get(this.env.GAME_ROOM.idFromName(w.id));
    return (await room.isWaiting()) || Date.now() - w.at < CONNECT_GRACE_MS;
  }
}
