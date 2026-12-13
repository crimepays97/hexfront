// banner.js - Vollbild-Einblendungen (Rundenband, Kampf, Sieg/Niederlage), Einkommens-Uebersicht und Endbildschirm.
// Kein Spielwissen hier: game.js ruft showBanner / showIncome auf.
import { icon, ICON_NAMES } from './tablet-icons.js';

const T = {
  de: { inc: (r) => `Einkommen · Runde ${r}`, base: 'Grundeinkommen', workers: 'Arbeiter', upkeep: 'Unterhalt', bonus: (n) => `Kopfgeld · ${n} ${n === 1 ? 'Veteran' : 'Veteranen'} des Gegners zerstört`, ok: 'Weiter' },
  en: { inc: (r) => `Income · Round ${r}`, base: 'Base income', workers: 'Workers', upkeep: 'Upkeep', bonus: (n) => `Bounty · ${n} enemy ${n === 1 ? 'veteran' : 'veterans'} destroyed`, ok: 'Continue' },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ic = (n) => (ICON_NAMES.includes(n) ? icon(n) : '');
const XS = '<svg class="ti ix" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export function fmt(v, lang, sign) {
  const a = Math.abs(v).toLocaleString(lang, { maximumFractionDigits: 0 });
  const s = v < 0 ? '−' : sign ? '+' : '';
  return lang === 'de' ? `${s}${a} $` : `${s}$${a}`;
}

const mk = (id) => { const d = document.createElement('div'); d.id = id; return d; };
const bn = mk('bn'); bn.setAttribute('aria-live', 'polite');
const inc = mk('inc'); inc.hidden = true;
const fin = mk('fin'); fin.hidden = true;
fin.innerHTML = '<div class="box" role="dialog" aria-live="assertive"><i class="l1"></i><i class="l2"></i><b class="c c1"></b><b class="c c2"></b><b class="c c3"></b><b class="c c4"></b><span class="fi" aria-hidden="true"><span class="fw">' + ic('star') + '</span><span class="fl">' + XS + '</span></span><div class="ft" id="finT"></div><div class="fs" id="finS"></div><div class="fb"><button id="finAgain"></button><button id="finMenu"></button><button id="finX"></button></div></div>';
document.body.append(bn, inc, fin);

const CORNERS = '<b class="c c1"></b><b class="c c2"></b><b class="c c3"></b><b class="c c4"></b>';
let Q = [], busy = false, open = false, pending = false, parts = null, closeCb = null, timer = 0;

function next() {
  const it = Q.shift();
  if (!it) { busy = false; bn.textContent = ''; return; }
  busy = true;
  if (it.income) { bn.textContent = ''; showNow(it.income); return; }
  const sc = it.score;
  // Score change of a round: base points before -> after, the loss in big, and how it came about (manpower x stakes).
  const score = sc ? `<div class="bsc"><span class="bwho">${esc(sc.who)}</span><span class="bfrom">${sc.from}</span><span class="barr">→</span><span class="bto">${sc.to}</span><span class="bd">−${sc.from - sc.to}</span></div><div class="bcalc">${esc(sc.calc)}</div>` : '';
  bn.innerHTML = `<div class="band ${esc(it.kind)}${sc ? ' score' : ''}" style="--d:${it.ms}ms"><i class="l1"></i><i class="l2"></i>${CORNERS}<div class="bt">${esc(it.title)}</div>${score}<div class="bs">${esc(it.sub || '')}</div></div>`;
  clearTimeout(timer);
  timer = setTimeout(next, it.ms);
}

/** Kurzes Band in der Bildmitte. kind: round | fight | win | loss | draw. Reihenfolge bleibt, nichts blockiert Eingaben.
 *  score (optional): { who, from, to, calc } = Punktestand einer Basis vorher/nachher und die Rechnung dazu. */
export function showBanner({ kind = 'round', title, sub = '', ms = 1500, score = null }) {
  Q.push({ kind, title, sub, ms, score });
  if (Q.length > 5) Q.shift();
  if (!busy) next();
}

/** Einkommens-Uebersicht nach dem Rundenband; bleibt, bis sie weggeklickt wird. p = {parts, lang, rnd}. */
export function showIncome(p, onClose) {
  if (pending) hideIncome(true);
  pending = true; parts = p.parts; closeCb = onClose || null;
  Q.push({ income: p });
  if (!busy) next();
}

function showNow(p) {
  const t = T[p.lang] || T.de, q = p.parts, f = (v, s) => fmt(v, p.lang, s);
  const row = (i, label, amt, cls = '') => `<div class="ir ${cls}"><span class="ii">${i}</span><span class="il">${esc(label)}</span><span class="ia">${amt}</span></div>`;
  let h = `<div class="box" role="dialog" aria-label="${esc(t.inc(p.rnd))}"><i class="l1"></i><i class="l2"></i>${CORNERS}`;
  h += `<div class="it">${ic('coin')}<span>${esc(t.inc(p.rnd))}</span></div><div class="irows">`;
  h += row(ic('flag'), t.base, f(q.base, true));
  if (q.workers.n > 0) h += row(ic('worker'), `${t.workers} ${q.workers.n} × ${f(q.workers.pay)}`, f(q.workers.n * q.workers.pay, true));
  if (q.upkeep > 0) h += row(ic('factory'), t.upkeep, f(-q.upkeep, true), 'neg');
  const bo = p.bonus && p.bonus.money > 0 ? p.bonus : null;
  if (bo) h += row(ic('flag'), t.bonus(bo.lost), f(bo.money, true), 'pos');
  h += `</div><div class="isum"><span>=</span><b id="incSum">${f(q.total + (bo ? bo.money : 0), true)}</b></div><button id="incOk" type="button">${esc(t.ok)} ${ic('arrow_right')}</button></div>`;
  inc.innerHTML = h;
  inc.hidden = false; open = true;
  inc.querySelector('#incOk').onclick = () => hideIncome(false);
  setTimeout(() => inc.querySelector('#incOk')?.focus({ preventScroll: true }), 0);
}

function hideIncome(silent) {
  Q = Q.filter((i) => !i.income);
  const was = pending, wasOpen = open;
  inc.hidden = true; inc.textContent = ''; open = false; pending = false; parts = null;
  const cb = closeCb; closeCb = null;
  if (was && !silent && cb) cb();
  if (wasOpen) { busy = false; next(); }
}
/** Weggeklickt (Taste/Knopf). */
export const closeIncome = () => hideIncome(false);
/** Phase nicht mehr dep: Uebersicht verschwindet ohne Rueckruf. */
export const dropIncome = () => { if (pending) hideIncome(true); };

// ENTER / Leertaste / Esc schliessen die Uebersicht; solange sie offen ist, bekommt das Spiel diese Tasten nicht.
addEventListener('keydown', (e) => {
  if (!open || !['Enter', ' ', 'Escape'].includes(e.key)) return;
  e.preventDefault(); e.stopImmediatePropagation(); hideIncome(false);
}, true);

export const incomeState = { get open() { return open; }, get pending() { return pending; }, get parts() { return parts; } };
