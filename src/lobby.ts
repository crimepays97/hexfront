import { DurableObject } from "cloudflare:workers";
import { touch } from "./presence";
import type { Mode } from "./modes";
import { BUILT_IN, MAPS_MAX, VOTERS_MAX, type MapInfo } from "./maps";
// @ts-ignore plain JS module, shared with the browser and the tests
import { RANK, windowFor } from "../public/rank.js";

interface Waiting {
  id: string;
  at: number;
}

/** Someone waiting in the ranked search. */
interface RankedWaiting extends Waiting {
  uid: string;
  rating: number;
}

/** A new host needs a moment to open its WebSocket. */
const CONNECT_GRACE_MS = 10_000;

export const newGameId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 10);

/** Single Durable Object that pairs players looking for an opponent. */
export class Lobby extends DurableObject<Env> {
  /** Heartbeat of one browser tab: how many tabs are on the page right now (the caller included). */
  async online(id: string): Promise<number> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const seen = (await this.ctx.storage.get<Record<string, number>>("seen")) ?? {};
      const n = touch(seen, id, Date.now());
      await this.ctx.storage.put("seen", seen);
      return n;
    });
  }

  /**
   * Returns the match to join: the one of a waiting player, or else the caller's
   * own (`own`, or a new one), which then waits for the next caller.
   */
  async match(own: string | null, mode: Mode = "classic", map = ""): Promise<string> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const key = (mode === "classic" ? "waiting" : `waiting:${mode}`) + (map ? `:map:${map}` : ""); // the old keys stay: nobody waiting is lost at a deploy; each map has its own queue
      const waiting = await this.ctx.storage.get<Waiting>(key);
      if (waiting && waiting.id !== own && (await this.isOpen(waiting))) {
        await this.ctx.storage.delete(key);
        await this.noteSearched(waiting.id); // the balance numbers tell searched matches from invite links
        return waiting.id;
      }
      const id = own ?? newGameId();
      await this.ctx.storage.put(key, { id, at: Date.now() } satisfies Waiting);
      return id;
    });
  }

  /**
   * The ranked search (signed-in players only; the caller checks that). A waiting player is paired when the points are within the window that
   * grows with the waiting time (public/rank.js) and the two have not reached the limit of ranked matches per day. Returns the match to join
   * or the caller's own (which then waits). The ids of paired matches are kept: only the lobby, never the browser, says what is ranked.
   */
  async matchRanked(own: string | null, uid: string, rating: number, mode: Mode = "classic"): Promise<string> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const now = Date.now(), queue = mode === "classic" ? "rq" : `rq:${mode}`;
      const stats = this.env.STATS.get(this.env.STATS.idFromName("main"));
      const kept: RankedWaiting[] = [];
      let mine: RankedWaiting | null = null;
      for (const w of (await this.ctx.storage.get<RankedWaiting[]>(queue)) ?? []) {
        if (w.uid === uid) { if (own && w.id === own) mine = { ...w, rating }; continue; } // the same player again: keeps the waiting time of the open room
        if (await this.isOpen(w)) kept.push(w);
      }
      let best: RankedWaiting | null = null, bestDiff = Infinity;
      for (const w of kept) {
        const diff = Math.abs(w.rating - rating);
        const reach = Math.max(windowFor(now - w.at), mine ? windowFor(now - mine.at) : 0);
        if (diff > reach || diff >= bestDiff) continue;
        if ((await stats.pairCount(uid, w.uid, mode)) >= RANK.pairMax) continue;
        best = w; bestDiff = diff;
      }
      if (best) {
        await this.ctx.storage.put(queue, kept.filter((w) => w !== best));
        await this.ctx.storage.put(`ranked:${best.id}`, mode === "classic" ? now : mode); // classic keeps the old form (the time)
        return best.id;
      }
      const id = mine?.id ?? own ?? newGameId();
      await this.ctx.storage.put(queue, [...kept, mine ?? { id, at: now, uid, rating }]);
      return id;
    });
  }

  /** Publishes a community map (checked by the caller, src/maps.ts) and returns its id; only the newest MAPS_MAX are kept. */
  async publishMap(name: string, by: string, map: Record<string, {}>): Promise<string> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const id = newGameId(), info: MapInfo = { id, name, by, w: map.w as number, h: map.h as number, at: Date.now() };
      const all = [info, ...(await this.listMaps())], fixed = all.filter((m) => m.id === BUILT_IN.id), made = all.filter((m) => m.id !== BUILT_IN.id);
      await this.ctx.storage.put({ [`map:${id}`]: map, maps: [...fixed, ...made.slice(0, MAPS_MAX)] });
      for (const old of made.slice(MAPS_MAX)) { await this.ctx.storage.delete(`map:${old.id}`); await this.ctx.storage.delete(`votes:${old.id}`); }
      return id;
    });
  }

  /** Sets the map that comes with the game at the head of the list, once (src/maps.ts). */
  async keepBuiltIn(name: string, by: string, map: Record<string, {}>): Promise<void> {
    await this.ctx.blockConcurrencyWhile(async () => {
      const list = await this.listMaps();
      if (list.some((m) => m.id === BUILT_IN.id)) return;
      const info: MapInfo = { id: BUILT_IN.id, name, by, w: map.w as unknown as number, h: map.h as unknown as number, at: Date.now() };
      await this.ctx.storage.put({ [`map:${BUILT_IN.id}`]: map, maps: [info, ...list] });
    });
  }

  /** Newest first, without the maps themselves. */
  async listMaps(): Promise<MapInfo[]> {
    return (await this.ctx.storage.get<MapInfo[]>("maps")) ?? [];
  }

  /** The map with its numbers; mine: the rating of this account, 0 when none. */
  async getMap(id: string, uid: string | null = null): Promise<(MapInfo & { map: Record<string, {}>; mine: number }) | null> {
    const info = (await this.listMaps()).find((m) => m.id === id);
    const map = info && (await this.ctx.storage.get<Record<string, {}>>(`map:${id}`));
    if (!info || !map) return null;
    const mine = uid ? ((await this.ctx.storage.get<Record<string, number>>(`votes:${id}`))?.[uid] ?? 0) : 0;
    return { ...info, map, mine };
  }

  /** A match on this community map has started. */
  async countPlay(id: string): Promise<void> {
    await this.ctx.blockConcurrencyWhile(async () => {
      const list = await this.listMaps(), info = list.find((m) => m.id === id);
      if (!info) return;
      info.plays = (info.plays ?? 0) + 1;
      await this.ctx.storage.put("maps", list);
    });
  }

  /** One rating per account; a new one replaces the old one. null: no such map. */
  async rateMap(id: string, uid: string, stars: number): Promise<{ stars: number; votes: number; mine: number } | null> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const list = await this.listMaps(), info = list.find((m) => m.id === id);
      if (!info) return null;
      const key = `votes:${id}`, votes = (await this.ctx.storage.get<Record<string, number>>(key)) ?? {}, old = votes[uid] ?? 0;
      if (!old && Object.keys(votes).length >= VOTERS_MAX) return { stars: info.stars ?? 0, votes: info.votes ?? 0, mine: 0 };
      votes[uid] = stars;
      info.stars = (info.stars ?? 0) + stars - old;
      info.votes = (info.votes ?? 0) + (old ? 0 : 1);
      await this.ctx.storage.put({ [key]: votes, maps: list });
      return { stars: info.stars, votes: info.votes, mine: stars };
    });
  }

  /** Whether this match came from the unranked search. */
  async wasSearched(id: string): Promise<boolean> {
    return id in ((await this.ctx.storage.get<Record<string, number>>("normal")) ?? {});
  }

  /** One entry for all of them; older than a day is dropped (a match lasts minutes), and at most 2000 are kept. */
  private async noteSearched(id: string): Promise<void> {
    const now = Date.now(), old = Object.entries((await this.ctx.storage.get<Record<string, number>>("normal")) ?? {});
    await this.ctx.storage.put("normal", Object.fromEntries([...old.filter(([, at]) => now - at < 86_400_000).slice(-1999), [id, now]]));
  }

  /** Whether this match came from the ranked search of this mode. */
  async wasRanked(id: string, mode: Mode = "classic"): Promise<boolean> {
    const v = await this.ctx.storage.get(`ranked:${id}`);
    return v !== undefined && (typeof v === "string" ? v : "classic") === mode;
  }

  private async isOpen(w: Waiting): Promise<boolean> {
    const room = this.env.GAME_ROOM.get(this.env.GAME_ROOM.idFromName(w.id));
    return (await room.isWaiting()) || Date.now() - w.at < CONNECT_GRACE_MS;
  }
}
