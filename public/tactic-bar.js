// tactic-bar.js - operation of the tactic modes (docs/packages/taktik-modi.md, package B): selection logic, the small bar under the 20 s ticker,
// the head symbols over own units. Pure functions first (tested in test/tactics-ui.test.ts), then DOM and canvas parts that game.js wires up.
// Modes (tactics.js): 0 standard, 1 town control (older modes only), 2 attack, 3 man a position, 4 hold, 5 conquer, 6 defensive stance, 7 retreat (new "Classic" only). The keys 1, 2, 3 ... follow stratsOf().
import { ATTACK_SPEED, GUARD_RANGE, stratsOf, tacOk, tacOf, TAC } from './tactics.js';
import { metres } from './metres.js';
import { TAC_PATHS, TAC_COLORS } from './tactic-icons.js';
import { uiStance } from './ui-icons.js';
import { goalName } from './goal-pick.js';
import { RT } from './rt.js';

/** Mode of a key press (event.code like Digit2 / Numpad2): 0 to 7 or null for any other key. alt: the new "Classic", which has other strategies. */
export function tacKeyMode(code, alt = false) {
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(code || '');
  return m ? stratsOf(alt)[m[1] - 1] ?? null : null;
}

/** The mode a unit shows: a still unconfirmed click (pend: Map id -> {mode}) wins over the match state. */
export const shownMode = (u, pend) => pend?.get(u.id)?.mode ?? (u.cov !== undefined ? TAC.POST : tacOf(u)); // behind a block = the fourth strategy

/**
 * What the bar shows.
 *  kind 'next'     no selection: the mode of the next wave (tacNext = b.tacNext[team] as the preview sees it)
 *  kind 'sel'      selection with at least one unit that can have a mode: n of them, counts[mode], mode = the common mode or null when mixed
 *  kind 'disabled' selection without any unit that can have a mode (only emplacements ...): n = size of the selection
 */
export function barState(units, selIds, team, tacNext, pend) {
  if (!selIds || !selIds.size) {
    const field = []; // how many own units fight in each strategy now (the number in the unit window)
    for (const u of units) if ((u.own ?? u.team) === team && tacOk(u)) { const m = shownMode(u, pend); field[m] = (field[m] ?? 0) + 1; }
    return { kind: 'next', mode: tacNext | 0, n: 0, counts: [0, 0, 0], ids: [], mixed: false, field };
  }
  const counts = [0, 0, 0], ids = [];
  for (const u of units) {
    if (!selIds.has(u.id) || (u.own ?? u.team) !== team || !tacOk(u)) continue;
    ids.push(u.id);
    const m = shownMode(u, pend);
    counts[m] = (counts[m] ?? 0) + 1;
  }
  if (!ids.length) return { kind: 'disabled', mode: null, n: selIds.size, counts, ids, mixed: false };
  const used = counts.filter((c) => c > 0).length;
  return { kind: 'sel', mode: used === 1 ? counts.findIndex((c) => c > 0) : null, n: ids.length, counts, ids, mixed: used > 1 };
}

/** The action a key / a button click sends in this state; null when nothing can be set (disabled bar). to: the goal of "conquer". */
export function modeAction(state, mode, to) {
  const goal = to ? { to } : {};
  if (state.kind === 'next') return { type: 'tacnext', mode, ...goal };
  if (state.kind === 'sel' && state.ids.length) return { type: 'tac', ids: state.ids.slice(0, 300), mode, ...goal };
  return null;
}

/**
 * Rectangle selection: ids of own living units on the field whose projected centre lies in the rectangle {x0,y0,x1,y1} (screen px).
 * proj(x, y, z) -> [sx, sy]; z is the middle of the body. Units that cannot take part (dead, home, ghost, wire) are left out; emplacements may be selected (the bar greys out for them alone).
 */
export function rectSelect(units, rect, proj, team, mid = () => 40) {
  const x0 = Math.min(rect.x0, rect.x1), x1 = Math.max(rect.x0, rect.x1), y0 = Math.min(rect.y0, rect.y1), y1 = Math.max(rect.y0, rect.y1), out = [];
  for (const u of units) {
    if ((u.own ?? u.team) !== team || u.dead || u.home || u.ghost || u.t === 'wire' || u.cons > 0) continue;
    const p = proj(u.x, u.y, mid(u));
    if (p[2] !== undefined && !(p[2] > -1 && p[2] < 1)) continue; // behind the camera: mirrored pixels
    if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) out.push(u.id);
  }
  return out;
}

/** Ctrl+A: every own living unit on the field (the same ones a rectangle over the whole field would take). */
export function selectAll(units, team) {
  return units.filter((u) => (u.own ?? u.team) === team && !u.dead && !u.home && !u.ghost && u.t !== 'wire' && !(u.cons > 0)).map((u) => u.id);
}

/** Drop ids of units that are gone (dead, home, not in the match any more). Returns true when something was dropped. */
export function pruneSel(sel, units) {
  if (!sel.size) return false;
  const live = new Set();
  for (const u of units) if (!u.dead && !u.home) live.add(u.id);
  let drop = false;
  for (const id of [...sel]) if (!live.has(id)) { sel.delete(id); drop = true; }
  return drop;
}

/** Forget pending marks that the match has caught up with (or that are older than 3 s). */
export function prunePend(pend, units, now) {
  if (!pend.size) return;
  const byId = new Map();
  for (const u of units) byId.set(u.id, u);
  for (const [id, p] of pend) { const u = byId.get(id); if (!u || shownMode(u) === p.mode || now - p.t > 3000) pend.delete(id); }
}

// ---------- texts ----------
const NAMES = {
  de: [['Neutral', 'Kämpfen wie bisher: Häuser einnehmen, Gegner stellen. Classic: Panzer bleiben dabei hinter den Soldaten ihrer Welle.'], ['Stadtkontrolle', 'Die Stadt halten: an der Stadtkante stehen, nicht vorrücken.'], ['Angriff', 'Durchbrechen: im Laufen schießen, nicht stehen bleiben, nimmt nichts ein (keine Häuser, Tankstellen, Funkmasten, keinen Stadtplatz, keinen Abwurf).'], ['Defensivposition besetzen', 'Soldaten gehen in die nächste freie Sandsack- oder HESCO-Stellung. Wer keinen Platz findet, macht weiter wie bisher.'], ['Haltebefehl', 'Stehen bleiben und nur schießen, was in Reichweite kommt. Fahrzeuge verbrauchen dabei nur halb so viel Öl. Endet, sobald die Einheit getroffen wird oder einen anderen Befehl bekommt. Neue Einheiten bleiben damit an der Basis.'], ['Erobern', 'Ein Ziel wählen: ein Häuserblock (ein Haus darin anklicken), Stadtplatz, Krankenhaus, Basarhalle, Tankstelle, Funkmast oder Vorratsabwurf. Soldaten und Fahrzeuge nehmen es ein. Wer beschossen wird, stellt erst den Angreifer und geht dann weiter. Danach sind alle wieder neutral.'], ['Defensivhaltung einnehmen', 'Nur Infanterie: Die Soldaten gehen auf ein Knie, zielen in ihre Laufrichtung und bleiben, wo sie sind. Dafür haben sie mehr Reichweite. Gilt, bis du etwas anderes befiehlst. Neue Einheiten bleiben damit an der Basis.'], ['Rückzug', 'Umdrehen und zur eigenen Basis rennen. Die Einheit schießt nicht, bis du ihr eine andere Strategie gibst.']],
  en: [['Neutral', 'Fight as before: take houses, engage the enemy. Classic: tanks stay behind the soldiers of their wave.'], ['Town control', 'Hold the town: stand at the town edge, do not advance.'], ['Attack', 'Break through: shoot while moving, never stop, take nothing (no houses, filling stations, radio masts, town square or supply drops).'], ['Man defences', 'Soldiers go behind the nearest free sandbag or HESCO block. Who finds no place goes on as before.'], ['Hold position', 'Stand still and only shoot what comes into range. Vehicles burn only half the oil meanwhile. Ends as soon as the unit is hit or gets another order. New units stay at the base with it.'], ['Conquer', 'Choose a goal: a city block (click a house in it), town square, hospital, bazaar, filling station, radio mast or supply drop. Soldiers and vehicles take it. Whoever is shot at deals with the attacker first, then goes on. Then all are neutral again.'], ['Defensive stance', 'Infantry only: the soldiers go down on one knee, aim the way they were heading and stay where they are. In return they get more range. Holds until you order something else. New units stay at the base with it.'], ['Retreat', 'Turn round and run to the own base. The unit does not shoot until you give it another strategy.']],
};
if (!RT.fog) for (const l of Object.values(NAMES)) for (const s of l) s[1] = s[1].replace(/, (Funkmast(en)?|radio masts?)\b/, ''); // nobody takes the masts without fog (rt.js); the rule book reads the lines above as text
const HEAD = { de: { next: 'Strategie', sel: (n) => `Auswahl: ${n}`, off: 'keine Strategie möglich', key: 'Taste', strat: 'Strategie' }, en: { next: 'Strategy', sel: (n) => `Selection: ${n}`, off: 'no strategy possible', key: 'Key', strat: 'Strategy' } };
const nextTip = { de: 'gilt für neue Einheiten ab dem nächsten Tick', en: 'applies to new units from the next tick' };
const selTip = { de: 'gilt für die ausgewählten Einheiten', en: 'applies to the selected units' };

/** The action picture of a strategy: one per faction (tools/faction-scenes/cards.mjs with STRAT=1). */
/** The name of a strategy as the player reads it. */
export const stratName = (mode, lang) => NAMES[lang === 'de' ? 'de' : 'en'][mode][0];
export const stratUrl = (mode, faction) => `/img/strat/${mode}-${['aegis', 'cartel', 'krasny', 'freedom'].includes(faction) ? faction : 'aegis'}.webp`;
const ROWS = { de: { who: 'Gilt für', speed: 'Tempo', range: 'Reichweite', goal: 'Ziel', many: 'mehrere' }, en: { who: 'Applies to', speed: 'Speed', range: 'Range', goal: 'Goal', many: 'several' } };
/** "Applies to" is a bare number (Bene 27.12.2026): the selected units, without a selection the own units that fight in this strategy now.
 * What the unit window shows for a strategy: a card like that of a unit (name, rows, text). state = barState(). */
export function stratInfo(mode, state, lang) {
  const l = lang === 'de' ? 'de' : 'en', t = ROWS[l], row = (k, v) => `<div class="ct-row"><span>${k}</span><b>${v}</b></div>`;
  return { card: 'strat' + mode, build: true, lang: l, html: `<div class="ct-name">${NAMES[l][mode][0]}</div>${row(t.who, state?.kind === 'sel' ? state.n : state?.field?.[mode] ?? 0)}${mode === TAC.TAKE && state?.goals?.length ? row(t.goal, state.goals.length > 1 ? t.many : goalName(state.goals[0], l)) : ''}${mode === TAC.ATT ? row(t.speed, `+${Math.round(ATTACK_SPEED * 100)} %`) : ''}${mode === TAC.GUARD ? row(t.range, `+${metres(GUARD_RANGE, l)}`) : ''}<div class="ct-desc">${NAMES[l][mode][1]}</div>` };
}

// ---------- the bar ----------
/**
 * createTacBar({ lang, onPick(mode) }) -> { el, update(state, visible, anchor), lang }
 * The bar is a fixed box below the anchor element (the 20 s ticker); it only rewrites its HTML when the state changes.
 */
export function createTacBar({ lang = 'de', onPick }) {
  const el = document.createElement('div');
  el.id = 'tmbar'; el.hidden = true; el.setAttribute('role', 'group');
  const tip = document.createElement('div');
  tip.id = 'tmTip'; tip.hidden = true;
  document.body.append(el, tip);
  let sig = '', L = lang === 'de' ? 'de' : 'en', pos = '', hov = null, last = null;
  // New Classic: a flat row over the middle of the units menu; the player pushes it to the left or right (Bene 02.01.2027), kept per browser.
  let off = +(globalThis.localStorage?.getItem('wf_tmx') ?? 0) || 0, drag = null;
  const place = () => {
    const menu = (document.getElementById('hotbar') || document.getElementById('bars'))?.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (!r.width || !el.offsetWidth) return;
    const zoom = r.width / el.offsetWidth, mid = menu?.width ? menu.left + menu.width / 2 : innerWidth / 2;
    const left = Math.max(6, Math.min(innerWidth - r.width - 6, mid - r.width / 2 + off));
    if (Math.abs(left - r.left) > 0.5) el.style.setProperty('left', Math.round(left / zoom) + 'px', 'important');
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button || !document.body.classList.contains('laycl') || e.target.closest('[data-tm]')) return;
    drag = { x: e.clientX - el.getBoundingClientRect().left }; el.setPointerCapture(e.pointerId); e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const menu = (document.getElementById('hotbar') || document.getElementById('bars'))?.getBoundingClientRect(), w = el.getBoundingClientRect().width, mid = menu?.width ? menu.left + menu.width / 2 : innerWidth / 2;
    off = Math.max(6, Math.min(innerWidth - w - 6, e.clientX - drag.x)) - (mid - w / 2); place();
  });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { if (!drag) return; drag = null; globalThis.localStorage?.setItem('wf_tmx', String(Math.round(off))); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-tm]'); if (b && !b.classList.contains('tb-off')) onPick(+b.dataset.tm); });
  const showTip = (b) => {
    const m = +b.dataset.tm, st = el.dataset.kind;
    hov = m; if (document.body.classList.contains('laycl')) { tip.hidden = true; return; } // the new Classic shows it in the unit window (hoverInfo, Bene 26.12.2026)
    tip.innerHTML = `<b>${HEAD[L].strat}: ${NAMES[L][m][0]}</b><span class="tt-key">${HEAD[L].key} ${stratsOf(!!last?.posts).indexOf(m) + 1}</span><span>${NAMES[L][m][1]}</span><i>${st === 'next' ? nextTip[L] : selTip[L]}</i>`;
    tip.hidden = false;
    const r = b.getBoundingClientRect();
    tip.style.left = Math.round(r.left + r.width / 2) + 'px'; tip.style.top = Math.round(r.bottom + 8) + 'px';
  };
  el.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-tm]'); if (b) showTip(b); });
  el.addEventListener('mouseout', (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-tm]')) { tip.hidden = true; hov = null; } });
  return {
    el,
    /** The strategy under the mouse for the unit window (unit-stats.js cardView), null when there is none. */
    hoverInfo(faction) { return hov === null || el.hidden || !el.matches(':hover') ? null : { ...stratInfo(hov, last, L), img: stratUrl(hov, faction) }; },
    set lang(v) { const n = v === 'de' ? 'de' : 'en'; if (n !== L) { L = n; sig = ''; } },
    update(state, visible, anchor) {
      if (!visible) { if (!el.hidden) { el.hidden = true; tip.hidden = true; } return; }
      last = state;
      const s = `${L}|${state.kind}|${state.mode}|${state.n}|${state.counts.join(',')}|${!!state.posts}`;
      if (s !== sig) {
        sig = s;
        el.dataset.kind = state.kind;
        el.classList.toggle('tb-dis', state.kind === 'disabled');
        const head = state.kind === 'next' ? HEAD[L].next : HEAD[L].sel(state.n) + (state.kind === 'disabled' ? ` · ${HEAD[L].off}` : '');
        el.setAttribute('aria-label', head);
        el.innerHTML = `<div class="tb-head">${head}</div><div class="tb-btns">` + stratsOf(!!state.posts).map((m, i) => {
          const on = state.kind !== 'disabled' && state.mode === m, off = state.kind === 'disabled';
          return `<button type="button" class="tb-b${on ? ' tb-on' : ''}${off ? ' tb-off' : ''}" data-tm="${m}" aria-pressed="${on}" aria-label="${HEAD[L].strat}: ${NAMES[L][m][0]} (${HEAD[L].key} ${i + 1})">${uiStance(m, 18)}${state.mixed ? `<b class="tb-n">${state.counts[m] ?? 0}</b>` : ''}</button>`;
        }).join('') + '</div>';
      }
      el.hidden = false;
      if (document.body.classList.contains('laycl')) { place(); return; }
      const r = (anchor || document.querySelector('#dropCard:not([hidden])') || document.getElementById('scorebox'))?.getBoundingClientRect();
      if (r) {
        const p = Math.round(r.left + r.width / 2) + '/' + Math.round(r.bottom);
        if (p !== pos) { pos = p; el.style.left = Math.round(r.left + r.width / 2) + 'px'; el.style.top = Math.round(r.bottom + 6) + 'px'; }
      }
    },
  };
}

// ---------- head symbols ----------
// A symbol is drawn once into a small canvas (dark plaque, ring in the team colour, the line symbol) and then only copied: 150 units cost 150 drawImage calls.
const SPRITES = new Map(), PATH2D = [];
function sprite(mode, d, dpr, color) {
  const px = Math.max(8, Math.round(d * dpr)), k = `${mode}|${px}|${color}`;
  let c = SPRITES.get(k);
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d'), r = px / 2;
  g.fillStyle = 'rgba(6,12,18,.88)'; g.beginPath(); g.arc(r, r, r - 0.5, 0, 6.2832); g.fill();
  g.strokeStyle = color; g.lineWidth = Math.max(1, px * 0.075); g.beginPath(); g.arc(r, r, r - 0.5 - g.lineWidth / 2, 0, 6.2832); g.stroke();
  const s = (px * 0.62) / 16, o = (px - 16 * s) / 2;
  g.setTransform(s, 0, 0, s, o, o);
  g.fillStyle = TAC_COLORS[mode];
  g.fill((PATH2D[mode] ||= new Path2D(TAC_PATHS[mode])));
  if (SPRITES.size > 64) SPRITES.clear();
  SPRITES.set(k, c);
  return c;
}

/**
 * Draw the head symbols: only own units with a mode other than standard.
 * o = { me, z (unit scale at this zoom), proj(x,y,z), far(u) -> bool, pend, color, air(u) -> bool, w, h, dpr }
 * Returns the number of symbols drawn.
 */
export function drawTacHeads(ox, units, o) {
  const d = Math.max(7.5, Math.min(13, 3.5 * o.z)); // half the size (Bene 22.12.2026)
  let n = 0;
  for (const u of units) {
    if ((u.own ?? u.team) !== o.me || u.dead) continue;
    const m = shownMode(u, o.pend);
    if (!m || o.far(u)) continue;
    const p = o.proj(u.x, u.y, o.air(u) ? 138 : 91);
    if (p[0] < -d || p[0] > o.w + d || p[1] < -d || p[1] > o.h + d) continue;
    ox.drawImage(sprite(m, d, o.dpr, o.color), p[0] - d / 2, p[1] - d - 2, d, d);
    n++;
  }
  return n;
}

/** The selection rectangle while Ctrl is held and the mouse drags. */
export function drawSelRect(ox, r, color) {
  const x = Math.min(r.x0, r.x1), y = Math.min(r.y0, r.y1), w = Math.abs(r.x1 - r.x0), h = Math.abs(r.y1 - r.y0);
  ox.save();
  ox.fillStyle = color; ox.globalAlpha = 0.12; ox.fillRect(x, y, w, h);
  ox.globalAlpha = 0.95; ox.strokeStyle = color; ox.lineWidth = 1.25; ox.setLineDash([6, 4]); ox.strokeRect(x + 0.5, y + 0.5, w, h);
  ox.restore();
}
