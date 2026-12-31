// tug-match.js - a local match of "Tauziehen" against the computer, in the form the stage of the menu plays (unit-stage.js, SHOW.startDuel).
// Every order, the bot's too, goes the way of the real match: rtSchedule -> b.log -> rtAdvance.
import { createRt, leadOf, rtAdvance, rtPreview, rtSchedule } from './rt.js';
import { mulberry32 } from './sim.js';
import { TUG } from './tug-cards.js';
import { tugCheck } from './tug.js';
import { tugBot } from './tug-bot.js';
import { sendTugReport, tugReport } from './balance-tug.js';
import { saveMatch } from './tug-ghost.js';

/** bot: the sides the computer plays. */
export function newTugMatch({ seed = 1, loadouts = [], bot = [1], level = 'medium', report = false, v2 = false, strikes = null, event } = {}) {
  const b = createRt(seed, { tug: { loadouts, levels: [0, 1].map((t) => (bot.includes(t) ? level : 'medium')), v2, strikes, ...(event === undefined ? {} : { event }) } }); // v2: the page sets it on the test system; event: only the tutorial sets it (null: none)
  const rnd = mulberry32(seed ^ 0x5eed); // the bot's own dice, never b.rng
  /** Orders for a side; returns why it is refused (tugCheck, orders still on their way counted), else null. */
  const act = (team, a) => {
    const err = tugCheck(rtPreview(b, team), team, a);
    if (err) return err;
    rtSchedule(b, team, a, leadOf(true));
    return null;
  };
  const sound = Object.fromEntries([...b.tug.lo.flat(), ...Object.keys(TUG.forts)].map((k) => [k, 1])); // the stage loads the sounds of these
  const f = {
    b, over: null, men: [], tac: [0, 1].map(() => ({ left: sound, used: {} })),
    step(fight, ev = []) {
      if (b.tick % 30 === 0 && !b.over) for (const team of bot) for (const a of tugBot(rtPreview(b, team), team, rnd)) if (level !== 'easy' || (a.type !== 'ignite' && a.type !== 'blast' && a.type !== 'flood')) act(team, a); // the easy computer leaves its trench cold
      rtAdvance(b, b.tick + 1, ev);
      if (b.over && !f.over) {
        f.over = { winner: b.winner, t: b.tick / 60 };
        leave();
        if (report && bot.length === 1) saveMatch({ seed, ticks: b.tick, seat: 1 - bot[0], level, winner: b.winner, v2: !!b.tug.v2, rules: TUG.v2.rules ?? 0, loadouts: b.tug.lo, strikes: b.tug.strikes ?? null, log: b.log.filter((e) => e.tick <= b.tick) });
      }
    },
  };
  /** Tells the server how the match went, once: at the end, or when the player leaves it. */
  let sent = !report;
  function leave(gaveUp) { // `true` from the button "give up"; the event of pagehide does not count as that
    if (gaveUp === true) f.quit = true; // given up: the match no longer runs
    if (sent) return;
    sent = true;
    globalThis.removeEventListener?.('pagehide', leave);
    sendTugReport(tugReport({ level, loadout: b.tug.lo[0], orders: b.log, ticks: b.tick, over: b.over, winner: b.winner, gaveUp: gaveUp === true, v2: b.tug.v2 }));
  }
  if (report) globalThis.addEventListener?.('pagehide', leave);
  return { f, b, act, leave };
}
