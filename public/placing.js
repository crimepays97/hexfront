// Placing units: what hangs on the cursor after one is put down (series, auto-buy, queue from a selection frame)
// and the frame itself. A selection is { key, t, w?, id?, n?, move?, queue?, total?, buy? }.
import { UNITS, WEAPONS } from './sim.js';

export const MIN_GAP = 50; // as in rules.ts

/** Armed soldier or fully crewed machine. */
export const readyToPlace = (u) => !u.empty && (u.t === 'sol' ? !!u.w : (u.crew || []).length >= UNITS[u.t].crew);
export const selFor = (u, extra) => ({ key: (u.t === 'sol' ? 's' : 'v') + u.id, t: u.t, w: u.w, id: u.id, ...extra });
/** Units waiting in the yard or motor pool, and the own ones already on the field (of the server view). */
const inBase = (base) => base.filter((u) => u.at === 'base');

/** Does the selection still make sense with what the server says now? */
export function stillValid(sel, base, field) {
  if (sel.buy) return true;
  const yard = inBase(base);
  if (sel.id === undefined) return yard.some((u) => u.t === 'sol' && u.w === sel.w);
  return yard.some((u) => u.id === sel.id && (u.t !== 'sol' || u.w === sel.w)) || ((sel.move || sel.queue) && field.some((u) => u.id === sel.id));
}

/** Has the order to place (sent with `wait`) arrived? */
export function arrived(wait, base, field) {
  if (wait.id !== undefined) return field.some((u) => u.id === wait.id && Math.abs(u.x - wait.x) < 1 && Math.abs(u.y - wait.y) < 1);
  return inBase(base).filter((u) => u.t === 'sol' && u.w === wait.w).length < wait.had;
}

/** The next queued unit that can still be placed, or null. */
export function fromQueue(queue, total, base, field) {
  for (let i = 0; i < queue.length; i++) {
    const inYard = inBase(base).find((u) => u.id === queue[i]);
    const crew = (u) => base.filter((s) => s.at === 'crew' && s.veh === u.id);
    const u = inYard ? { ...inYard, crew: crew(inYard) } : field.find((f) => f.id === queue[i]);
    if (!u) continue;
    if (inYard ? readyToPlace(u) : !u.empty) return selFor(u, { queue: queue.slice(i), total, move: !inYard });
  }
  return null;
}

/** What hangs on the cursor after `sel` has been put down. */
export function after(sel, base, field) {
  if (sel.queue) return fromQueue(sel.queue.slice(1), sel.total, base, field);
  if (sel.move) return null; // moving one unit ends with it
  const yard = inBase(base);
  if (sel.t === 'sol') {
    const left = yard.filter((u) => u.t === 'sol' && u.w === sel.w).length;
    if (sel.n > 1 && left) return { ...sel, id: undefined, n: Math.min(sel.n, left) };
    const next = yard.find((u) => u.t === 'sol' && u.w === sel.w);
    return next ? selFor(next) : { key: 'more', t: 'sol', w: sel.w, n: sel.n || 1, buy: true };
  }
  const next = yard.find((u) => u.t === sel.t && base.filter((s) => s.at === 'crew' && s.veh === u.id).length >= UNITS[u.t].crew);
  return next ? selFor(next) : { key: 'more', t: sel.t, buy: true };
}

/** What the next click has to order before it can place one more of the selection; { error } if it cannot. */
export function restock(sel, base, stock, money) {
  const recruits = inBase(base).filter((u) => u.t === 'sol' && !u.w).length;
  if (sel.t !== 'sol') {
    if (recruits < UNITS[sel.t].crew) return { error: 'crew' };
    if (money < UNITS[sel.t].c) return { error: 'money' };
    return { orders: [{ type: 'buy', t: sel.t }] };
  }
  if (!recruits) return { error: 'noRecruit' };
  let n = Math.min(sel.n || 1, recruits);
  const have = stock[sel.w] || 0;
  const price = WEAPONS[sel.w]?.c; // factory kits cannot be bought in the shop
  const orders = [];
  if (have < n) {
    const buy = price ? Math.min(n - have, Math.floor(money / price)) : 0;
    if (buy > 0) orders.push({ type: 'weapons', w: sel.w, n: buy });
    n = have + buy;
    if (!n) return { error: price ? 'money' : 'noStock' };
  }
  orders.push({ type: 'arm', w: sel.w, n });
  return { orders, n };
}

/** Ids of the own units inside the frame: those waiting in the base first, then those on the field. */
export function inFrame(rect, yard, field, project, me) {
  const x0 = Math.min(rect.x0, rect.x), x1 = Math.max(rect.x0, rect.x), y0 = Math.min(rect.y0, rect.y), y1 = Math.max(rect.y0, rect.y);
  const hit = (u) => {
    const p = project(u.x, u.y, UNITS[u.t].air ? 32 : 7);
    return p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
  };
  return [...yard.filter((u) => readyToPlace(u) && hit(u)), ...field.filter((u) => u.team === me && !u.empty && hit(u))].map((u) => u.id);
}
