// tank-escort.js - in the new Classic a tank with the standard strategy goes with the soldiers of its wave (Bene 31.12.2026): never further ahead than their front man, a little behind him.
// Without soldiers of its wave (ordered alone, or they are dead, through to the enemy base, or under another order) it drives on; it never waits for new ones. Attack, hold and the other
// strategies are as before. Pure rules, no random numbers.
import { tacOk, TAC } from './tactics.js';
import { own } from './estate.js';

/** Who goes with them: all tanks, the carriers among them. */
export const TANKS = new Set(['kol', 'zar', 'plz', 'shm', 'mini', 'mas', 'lob', 'btr', 'pkr', 'apc']);
/** behind: how far behind the front man it stays at least; ease: over this stretch it slows down to a halt, so it rolls along instead of starting and stopping;
 *  patience: ticks after which soldiers that have not moved hold it no longer (wedged, or busy at one spot). */
export const ESCORT = { behind: 100, ease: 150, patience: 90 * 60 };
const FRONTS = new WeakMap(); // b -> { tick, m: player and wave -> how far the front man has come }

const marches = (o) => o.t === 'sol' && o.wv !== undefined && !o.dead && !o.home && !o.flee && o.cov === undefined && o.cp === undefined && o.sm === undefined && (!o.tac || o.tac === TAC.ATT) && tacOk(o);
const along = (b, u) => (u.team ? b.w - u.x : u.x);
const waveKey = (u) => own(u) * 1e6 + u.wv;

/** How much of its pace (0..1) the tank u may drive towards the enemy: 1 free, 0 it waits for its soldiers. */
export function escortPace(b, u) {
  if (!b.alt || u.wv === undefined || u.tac || !TANKS.has(u.t)) return 1;
  let c = FRONTS.get(b);
  if (c?.tick !== b.tick) {
    const m = new Map();
    for (const o of b.units) if (marches(o) && !(m.get(waveKey(o)) >= along(b, o))) m.set(waveKey(o), along(b, o));
    FRONTS.set(b, (c = { tick: b.tick, m }));
  }
  const front = c.m.get(waveKey(u));
  if (front === undefined) return 1;
  if (!u.es || Math.abs(front - u.es.x) > 50) u.es = { x: front, t: b.tick };
  else if (b.tick - u.es.t > ESCORT.patience) return 1;
  const room = front - ESCORT.behind - along(b, u);
  return room <= 0 ? 0 : Math.min(1, room / ESCORT.ease);
}
