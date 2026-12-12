// Runs the computer opponents of a game: every action goes through the same applyAction
// as a human's, on a fresh `view` for the bot's seat. A refusal (RuleError) just drops the action.
import { nextBotAction, newMemo, onRejected, type Rng } from "./bot";
import { Action, applyAction, Game, RuleError, Team, view } from "./game/rules";

export interface BotStats {
  actions: number;
  rejected: number;
  rejectedBy: Record<string, number>;
}

/** Safety net against endless loops: passes over all bots in one call. */
const MAX_PASSES = 400;

/**
 * Lets every bot of the game act until none can do anything more (e.g. the deployment is
 * finished and it is ready, or it waits for the human). Returns the new game.
 * `onBattleEnd` is called with the game before and after each battle that ended in here.
 */
export function runBots(
  game: Game,
  rng: Rng,
  opts: { stats?: BotStats; now?: number; onBattleEnd?: (before: Game, after: Game) => void } = {},
): Game {
  const seats = ([0, 1] as Team[]).filter((s) => game.players[s]?.bot);
  if (!seats.length) return game;
  const now = opts.now ?? Date.now();
  const memos = [newMemo(), newMemo()];
  let g = game;
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let acted = false;
    for (const seat of seats) {
      const memo = memos[seat];
      for (let i = 0; i < 400 && memo.errors < 8; i++) {
        const a: Action | null = nextBotAction(view(g, seat, now), seat, rng, memo);
        if (!a) break;
        acted = true;
        if (opts.stats) opts.stats.actions++;
        try {
          const before = g;
          g = applyAction(g, seat, a, now);
          memo.errors = 0;
          if (before.phase === "bat" && g.phase !== "bat") opts.onBattleEnd?.(before, g);
        } catch (err) {
          if (!(err instanceof RuleError)) throw err;
          if (opts.stats) {
            opts.stats.rejected++;
            opts.stats.rejectedBy[`${a.type}:${err.code}`] = (opts.stats.rejectedBy[`${a.type}:${err.code}`] ?? 0) + 1;
          }
          onRejected(memo, a);
        }
      }
    }
    if (!acted) break;
  }
  return g;
}
