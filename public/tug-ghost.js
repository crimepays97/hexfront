// tug-ghost.js - playing against a saved match of "Tauziehen" (docs/packages/tauziehen-wiederspielwert.md): the player takes one side with the cards of that
// match and the same start (seed, draw); the other side, the ghost, sends the orders it sent then, at the same ticks, and never reacts. Counted nowhere,
// never uploaded. The upload of a match against the computer is here too. A match is only offered when its rules are those of today: with others it would not run the same way.
import { createRt, leadOf, rtAdvance, rtPreview, rtSchedule } from './rt.js';
import { TUG } from './tug-cards.js';
import { tugCheck } from './tug.js';
import { loadMe } from './account.js';

const rulesNow = () => TUG.v2.rules ?? 0;
/** Whether a row of the list, or a whole saved match, can be played. */
export const tugGhostOk = (game) => !!game && game.rules === rulesNow();

async function read(url) {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
/** The saved matches that can be played, as the server lists them (own ones first); null when they cannot be had (signed out, no connection). */
export async function tugGhostList() {
  const d = await read('/api/tug/games');
  return d ? (d.games ?? []).filter(tugGhostOk) : null;
}
/** One saved match with its cards and orders; null when it is gone or from other rules. */
export async function tugGhostLoad(id) {
  const game = await read('/api/tug/game?id=' + encodeURIComponent(id));
  return tugGhostOk(game) ? game : null;
}

/** A finished match against the computer is saved, to be played against later (tug-match.js). Signed in only; a failure is of no concern to the player. */
export async function saveMatch(body) {
  try {
    const me = await loadMe();
    if (me?.user) await fetch('/api/tug/games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, ver: me.version }) });
  } catch { /* not saved */ }
}

/** A local match in the form of newTugMatch (tug-match.js). ghost: the side (0 or 1) that is played from the record; the player has the other one. */
export function newGhostMatch(game, ghost) {
  if (!tugGhostOk(game) || (ghost !== 0 && ghost !== 1)) return null;
  const seat = 1 - ghost, bot = game.bot; // against the computer: its strength also set its income
  const b = createRt(game.seed, { tug: { loadouts: game.loadouts, v2: game.v2, strikes: game.strikes ?? null, ...(bot ? { levels: [0, 1].map((t) => (t === bot.seat ? bot.level : 'medium')) } : {}) } });
  const orders = game.log.filter((e) => e.team === ghost).sort((x, y) => x.tick - y.tick);
  let next = 0;
  /** Puts the orders of the ghost that are due into the log: behind everything up to their tick, before what the player ordered for later. */
  function feed() {
    for (; next < orders.length && orders[next].tick <= b.tick; next++) {
      let i = b.li;
      while (i < b.log.length && b.log[i].tick <= orders[next].tick) i++;
      b.log.splice(i, 0, structuredClone(orders[next]));
    }
  }
  const act = (team, a) => {
    if (team !== seat) return 'bad';
    const err = tugCheck(rtPreview(b, team), team, a);
    if (err) return err;
    rtSchedule(b, team, a, leadOf(true));
    return null;
  };
  const sound = Object.fromEntries([...b.tug.lo.flat(), ...Object.keys(TUG.forts)].map((k) => [k, 1])); // the stage loads the sounds of these
  const f = {
    b, seat, over: null, men: [], tac: [0, 1].map(() => ({ left: sound, used: {} })),
    step(fight, ev = []) {
      feed();
      rtAdvance(b, b.tick + 1, ev);
      if (b.over && !f.over) f.over = { winner: b.winner, t: b.tick / 60 };
    },
  };
  return { f, b, act, seat, ghost: true, leave(gaveUp) { if (gaveUp === true) f.quit = true; } };
}

/** For the buttons: loads the match and opens it on the page of the mode. false when it cannot be played. done: called when the page is closed. */
export async function startGhost(lang, id, ghost, done = () => {}) {
  if (ghost !== 0 && ghost !== 1) return false;
  const game = await tugGhostLoad(id);
  if (!game) return false;
  const { openTug } = await import('./tug-view.js');
  openTug(lang, done, { ghost: { game, ghost } });
  return true;
}
