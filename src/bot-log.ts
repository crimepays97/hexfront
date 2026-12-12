// BOTLOG: one compact JSON line per finished battle of a game with a bot, as raw material
// for stronger bots. No names, no tokens, nothing that identifies a person. See docs/packages/bots.md.
import type { Game, Team } from "./game/rules";

const r10 = (n: number) => Math.round(n / 10) * 10;

/** The line to log when the battle in `before` ended and led to `after`, or null. */
export function botLogLine(before: Game, after: Game, date = new Date()): string | null {
  const bot = before.players.find((p) => p?.bot)?.bot;
  if (!bot || before.phase !== "bat" || after.phase === "bat" || !after.last || !before.replay) return null;
  const side = (t: Team) => {
    const ros = before.replay!.ros[t];
    const alive = (before.pending?.[t] ?? []).filter((s) => s.field && !s.empty).length;
    return {
      money: before.sup[t],
      income: after.last!.inc[t],
      workers: before.workers[t],
      lv: Object.fromEntries(Object.entries(before.lv[t]).filter(([, n]) => n > 1)),
      factory: before.factory[t]?.level ?? 0,
      eco: !!before.eco[t],
      strike: before.replay!.strikes.some((s) => s.team === t),
      // [kind, weapon, x, y, hp, crew size]
      ros: ros.map((u) => [u.t, u.w ?? "", r10(u.x), r10(u.y), Math.round((u.hp ?? 1) * 100) / 100, u.crew?.length ?? 0]),
      n: ros.length,
      alive,
    };
  };
  return "BOTLOG " + JSON.stringify({
    v: 1,
    date: date.toISOString().slice(0, 10),
    bot,
    botSeat: before.players.findIndex((p) => p?.bot),
    rnd: before.rnd,
    win: after.last.win,
    over: after.phase === "over",
    sides: [side(0), side(1)],
  });
}
