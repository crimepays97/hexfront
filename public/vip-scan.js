// vip-scan.js - a radar scan (tac-new.js, `recon`) that covers the enemy's VIP gives him away (Bene 01.01.2027): an exclamation mark over him, a signal and a warning for both sides.
// Everything is read from the state of the match, nothing here changes it. He is found in the open, in his car and in his house alike, for as long as he is inside the circle.
import { WEAPONS } from './sim.js';
import { TAC_NEW } from './tac-new.js';

const own = (u) => u.own ?? u.team;
/** Where the VIP of player p is now: { x, y, k: number of his house or -1, car, u: what stands on the field }, or null (dead, none). */
export function vipAt(b, p) {
  const ins = b.hz?.inside?.[p];
  if (ins) return { x: ins.u.x, y: ins.u.y, k: ins.k, car: false };
  for (const u of b.units) {
    if (own(u) !== p || u.dead || u.home || u.hp <= 0) continue;
    if (WEAPONS[u.w]?.boss) return { x: u.x, y: u.y, k: -1, car: false, u };
    if (u.cargo?.some?.((o) => WEAPONS[o.w]?.boss)) return { x: u.x, y: u.y, k: -1, car: true, u };
  }
  return null;
}
/** Every VIP inside a running scan of the other side: [{ p: whose he is, scan: id of the order, x, y, k, car }], each once. */
export function vipsSeen(b) {
  const scans = b.tacs?.filter((t) => t.key === 'recon') ?? [], out = [];
  if (!b.alt || !scans.length) return out;
  for (let p = 0; p < b.money.length; p++) {
    const v = vipAt(b, p), t = v && scans.find((s) => s.team !== (p & 1) && Math.hypot(v.x - s.x, v.y - s.y) <= TAC_NEW.recon.r);
    if (t) out.push({ p, scan: t.id, ...v });
  }
  return out;
}
/** Warnings for player `me` (alerts.js): once for every scan and VIP. had: a Set kept by the caller. */
export function vipNews(had, b, me) {
  const out = [];
  for (const v of vipsSeen(b)) {
    const key = v.scan + ':' + v.p, mine = v.p === me;
    if (had.has(key) || (!mine && (v.p & 1) === (me & 1))) continue;
    had.add(key); out.push({ kind: 'vip', what: 'seen', own: mine, fac: b.factions?.[v.p], x: v.x, y: v.y });
  }
  return out;
}
/** The VIPs with the golden arrow (Bene 02.01.2027: always over them): [{ arrow, p, x, y, k, car, u: the man or his car }]. me: the side that looks (-1: a spectator, sees all); hid(u): is he hidden in the fog.
 *  In his house only for his own side: an enemy hideout stays a secret until a radar scan finds it. */
export function vipArrows(b, me, hid) {
  const out = [];
  if (!b.alt) return out;
  for (let p = 0; p < b.money.length; p++) {
    const v = vipAt(b, p), mine = me < 0 || (p & 1) === me; if (!v) continue;
    if (v.k >= 0 ? mine : !v.u.unseen && !hid(v.u)) out.push({ arrow: true, p, ...v });
  }
  return out;
}
const ARROW = '<i class="va"><svg viewBox="0 0 20 22"><path d="M7 2h6v9h5l-8 9-8-9h5z"/></svg></i>';
let root = null;
/** Draws the marks. list: vipArrows and vipsSeen or null; at(v): his place on the screen or null; me: the own player (-1: a spectator). */
export function vipMarks(list, { at, me }) {
  if (!list?.length) { if (root?.childNodes.length) root.replaceChildren(); return; }
  if (!root) { root = document.createElement('div'); root.id = 'vipmarks'; root.setAttribute('aria-hidden', 'true'); const hud = document.getElementById('hud'); if (hud?.parentNode === document.body) hud.before(root); else document.body.append(root); }
  while (root.children.length > list.length) root.lastChild.remove();
  while (root.children.length < list.length) { const w = document.createElement('div'); w.className = 'vm'; root.append(w); }
  const where = list.map(at);
  list.forEach((v, i) => { const w = root.children[i], p = where[i], kind = v.arrow ? 'arrow' : 'scan'; if (w.dataset.kind !== kind) { w.dataset.kind = kind; w.innerHTML = v.arrow ? ARROW : '<i>!</i>'; } w.hidden = !p; w.classList.toggle('vm-own', v.p === me); if (p) w.style.transform = `translate(${Math.round(p[0])}px,${Math.round(p[1])}px)`; });
}
