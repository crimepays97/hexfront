// The ghost of "Tauziehen" (public/tug-ghost.js) and the upload of a match against the computer (public/tug-match.js).
import { afterEach, describe, expect, it, vi } from "vitest";
// @ts-ignore plain JS modules, shared with the browser
import { newGhostMatch, tugGhostList, tugGhostLoad } from "../public/tug-ghost.js";
// @ts-ignore
import { newTugMatch } from "../public/tug-match.js";
// @ts-ignore
import { tutorialMatch } from "../public/tug-tutorial.js";
// @ts-ignore
import { tugSum } from "../public/tug-sum.js";
// @ts-ignore
import { TUG, TUG_LOADOUT } from "../public/tug-cards.js";
const VERSION = 999;
import { tugUpload } from "../src/tug-store";

type Any = any; // eslint-disable-line
const run = (M: Any, ticks: number) => { for (let i = 0; i < ticks; i++) M.f.step(M.f, []); };
const answer = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const record = () => {
  const M = newTugMatch({ seed: 11, loadouts: [TUG_LOADOUT, TUG_LOADOUT], bot: [0, 1], v2: true });
  run(M, 60 * 90);
  return { M, game: { rules: TUG.v2.rules, seed: 11, loadouts: M.b.tug.lo, v2: true, strikes: null, log: structuredClone(M.b.log), ticks: M.b.tick } };
};
afterEach(() => vi.unstubAllGlobals());

describe("tug ghost", { timeout: 60_000 }, () => { // whole matches are computed: slow when the suite runs in parallel
  it("Geist-Partie spielt die aufgezeichneten Befehle zu denselben Zeitpunkten nach und zählt nicht", () => {
    const { M, game } = record();
    const theirs = game.log.filter((e: Any) => e.team === 1), mine = game.log.filter((e: Any) => e.team === 0);
    expect(theirs.length).toBeGreaterThan(0);
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const G = newGhostMatch(game, 1);
    expect(G.seat).toBe(0);
    expect(G.act(1, { type: "worker" })).toBe("bad");
    // the player repeats what was done then: the same match, tick by tick, comes out
    let n = 0;
    while (G.b.tick < game.ticks) {
      for (; n < mine.length && mine[n].tick - 3 <= G.b.tick; n++) expect(G.act(0, mine[n].a)).toBeNull();
      run(G, 1);
    }
    const sent = (log: Any[]) => log.filter((e) => e.team === 1 && e.tick < game.ticks);
    expect(sent(G.b.log)).toEqual(sent(game.log));
    expect(tugSum(G.b)).toBe(tugSum(M.b));
    G.leave(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends the same when the player does nothing (it does not react)", () => {
    const { game } = record();
    const G = newGhostMatch(game, 1);
    run(G, game.ticks);
    expect(G.b.log).toEqual(game.log.filter((e: Any) => e.team === 1 && e.tick < game.ticks));
  });

  it("offers only matches of today's rules", async () => {
    const rows = [{ id: "a", rules: TUG.v2.rules }, { id: "b", rules: TUG.v2.rules - 1 }];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => answer(url.includes("?") ? rows[1] : { games: rows })));
    expect(await tugGhostList()).toEqual([rows[0]]);
    expect(await tugGhostLoad("b")).toBeNull();
    expect(newGhostMatch(rows[1], 0)).toBeNull();
  });

  it("uploads a finished match against the computer in the form the server takes; signed in only", async () => {
    const calls: Any[] = [];
    let user: unknown = null;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: Any) => { calls.push([url, init]); return answer({ user, version: VERSION }); }));
    const finish = async () => {
      vi.resetModules(); // /api/me is kept once it is loaded
      // @ts-ignore
      const { newTugMatch: fresh } = await import("../public/tug-match.js");
      const M = fresh({ seed: 5, loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2: true, report: true });
      run(M, 400);
      M.b.units.find((u: Any) => u.id === M.b.tug.hq[1]).hp = 0;
      run(M, 5);
      expect(M.f.over).toBeTruthy();
      await new Promise((r) => setTimeout(r, 0));
    };
    await finish();
    expect(calls.filter(([u]) => u === "/api/tug/games")).toEqual([]);
    user = { uid: "u" };
    await finish();
    const post = calls.filter(([u]) => u === "/api/tug/games");
    expect(post.length).toBe(1);
    const m = tugUpload(JSON.parse(post[0][1].body), ["queue", "worker", "workerup", "tierup", "lvl", "fort", "blast", "ignite", "flood", "fence", "keep", "breaker", "seal", "hold", "rush"], VERSION);
    expect(m).toMatchObject({ seat: 0, winner: 0, data: { seed: 5, v2: true, bot: { seat: 1, level: "medium" } } });
  });

  it("the tutorial gets no crate", () => {
    const M = tutorialMatch();
    run(M, TUG.v2.crate.first + 60);
    expect(M.b.tug.crate).toBeNull();
  });
});
