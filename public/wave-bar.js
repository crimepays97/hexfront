// wave-bar.js - the wave symbols at the right edge of the unit menu (Bene 22.12.2026): every spawning wave gets a small symbol, newest on top, the older ones move down.
// A click selects all units of that wave that are still alive (then the strategy keys 1/2/3 and the tactic bar act on them); the bar in the symbol shows the health of the
// whole wave: the tier points of all its units (tierPoints, 1 for units without tier) minus the ones already lost. Pure functions first (test/wave-bar.test.ts), then the DOM part.
import { deployCheck, tierPoints, RT } from './rt.js';
import { stratsOf, tacOf, tacOk, TAC } from './tactics.js';
import { uiIcon, uiStance } from './ui-icons.js';

/** The waves of a team that still have living units, newest first. b.waves[team] = [{t: tick of the spawn, n: units, p: tier points}] (rt.js spawnQueue); the units carry born = t.
 *  Without a standing order (b.alt, squad.js) t is the number of the squad and the units carry it as wv; they have no lifetime (left: null). */
export function waveList(b, team) {
  const recs = b.waves?.[team];
  if (!recs?.length) return [];
  const live = new Map(), key = b.alt ? 'wv' : 'born';
  for (const u of b.units) {
    if ((u.own ?? u.team) !== team || u.dead || u.home || u[key] === undefined) continue;
    let w = live.get(u[key]);
    if (!w) live.set(u[key], w = { ids: [], pts: 0, modes: [0, 0, 0, 0, 0, 0, 0, 0] });
    w.ids.push(u.id); w.pts += tierPoints(u) || 1;
    if (tacOk(u)) w.modes[tacOf(u)]++;
  }
  const out = [];
  for (const r of recs) {
    const w = live.get(r.t);
    if (!w) continue;
    const used = w.modes.filter((c) => c > 0).length;
    out.push({ t: r.t, num: b.alt ? r.t : Math.max(1, Math.round(r.t / RT.ticks)), ids: w.ids, alive: w.pts, total: Math.max(r.p, w.pts), n: w.ids.length, left: b.alt ? null : Math.max(0, Math.min(1, 1 - (b.tick - r.t) / (RT.lifeCycles * RT.ticks))), mode: used === 1 ? w.modes.findIndex((c) => c > 0) : used > 1 ? null : -1 });
  }
  return out.reverse();
}

/** Shift + click in the new Classic (Bene 28.12.2026): the cards of wave t as they were ordered, the fallen too, on top of the queue `have`. One of each kind in turn, so that the mix stays when it does not all fit.
 *  { units: the new queue, n: cards added, err: why the first missing card did not fit, want: the queue with that card }, or null when there is no such wave. */
export function waveOrder(b, team, have, t) {
  const q = b.waves?.[team]?.find((w) => w.t === t)?.q;
  if (!q) return null;
  const left = { ...q }, out = { units: { ...have }, n: 0, err: null, want: null };
  for (let keys = Object.keys(left); keys.length; keys = keys.filter((k) => left[k] > 0)) for (const k of keys) {
    const units = { ...out.units, [k]: (out.units[k] ?? 0) + 1 }, err = deployCheck(b, team, units);
    if (err) { left[k] = 0; if (!out.err) { out.err = err; out.want = units; } } else { left[k]--; out.units = units; out.n++; }
  }
  return out;
}

/** 0 none, 1 some, 2 all of the wave's living units are in the selection. */
export const waveSelState = (w, sel) => { let n = 0; for (const id of w.ids) if (sel.has(id)) n++; return n === 0 ? 0 : n === w.ids.length ? 2 : 1; };

const TXT = {
  de: { wave: (n) => `Welle ${n}`, hp: 'Gesundheit der Welle', life: 'Verbleibende Lebensdauer', left: (s) => `noch ${s} s`, units: (n) => `${n} ${n === 1 ? 'Einheit' : 'Einheiten'}`, tip: 'Klick: Welle auswählen, dann eine Strategie-Taste (ab 1) oder die Leiste für die Strategie · Rechtsklick: Strategie der Welle wählen · Doppelklick: Kamera zur Welle', again: 'Umschalt + Klick: Welle nochmal bestellen · Strg + Klick: zur Auswahl dazu', modes: ['Neutral', 'Verteidigung', 'Angriff', '', 'Haltebefehl', 'Erobern', 'Defensivhaltung einnehmen', 'Rückzug'], menu: 'Strategie der Welle', none: 'Noch keine Welle auf dem Feld' },
  en: { wave: (n) => `Wave ${n}`, hp: 'Health of the wave', life: 'Remaining lifetime', left: (s) => `${s} s left`, units: (n) => `${n} ${n === 1 ? 'unit' : 'units'}`, tip: 'Click: select the wave, then a strategy key (from 1) or the bar for the strategy · right click: choose the strategy of the wave · double click: camera to the wave', again: 'Shift + click: order the wave again · Ctrl + click: add to the selection', modes: ['Neutral', 'Defense', 'Attack', '', 'Hold position', 'Conquer', 'Defensive stance', 'Retreat'], menu: 'Strategy of the wave', none: 'No wave on the field yet' },
};
/** The glyph of a wave: three small figures in a row (a squad), drawn like the stat icons. */
const GLYPH = uiIcon('wave', 18, 'wv-g');

/** createWaveBar({ lang, onPick(wave, add), onAgain(wave): Shift + click in the new Classic }) -> { el, update(list, sel, lang) }; the bar only rewrites its HTML when something it shows has changed. */
/** Where the camera goes for a wave: the middle of its thickest crowd ({ x, y, r: how far that crowd reaches }), null when none is left. A wave often stands in several groups; the average of all of them would be an empty street (Bene 27.12.2026). */
export const CROWD = 500;
export function waveCenter(units, w) {
  const ids = new Set(w.ids), l = units.filter((u) => ids.has(u.id) && !u.dead && !u.home); let best = [];
  for (const u of l) { const near = l.filter((o) => (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= CROWD * CROWD); if (near.length > best.length) best = near; }
  if (!best.length) return null;
  const x = best.reduce((s, u) => s + u.x, 0) / best.length, y = best.reduce((s, u) => s + u.y, 0) / best.length;
  return { x, y, r: Math.max(...best.map((u) => Math.hypot(u.x - x, u.y - y))) };
}

/** The crown of the VIP: on his button above the waves and on the mark over him at the base. */
export const CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 7l4.5 4L12 4l4.500 7L21 7l-2 11H5zM5 19.500h14V21H5z"/></svg>';

export function createWaveBar({ lang = 'de', onPick, onJump, onMode, onAgain, onVip }) {
  const el = document.createElement('div');
  el.id = 'wavebar'; el.hidden = true; el.setAttribute('role', 'group');
  let sig = '', waves = [], last = null;
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-vip]')) { onVip?.(); return; }
    const b = e.target.closest('[data-wt]');
    if (!b) return;
    const w = waves.find((x) => x.t === +b.dataset.wt);
    if (!w) return;
    if (alt && e.shiftKey && onAgain) { onAgain(w); return; }
    last = w; onPick(w, alt ? e.ctrlKey || e.metaKey : e.shiftKey);
  });
  el.addEventListener('dblclick', (e) => { if (alt && e.shiftKey) return; /* two orders */ // double click: the camera jumps to the average position of the wave
    const b = e.target.closest('[data-wt]');
    const w = (b && waves.find((x) => x.t === +b.dataset.wt)) || last;
    if (w && onJump) onJump(w);
  });
  // right click: a small menu to the right of the wave with the three strategies for this wave (Bene 22.12.2026)
  let menu = null, menuWave = null, L0 = 'de', alt = false;
  const closeMenu = () => { if (menu) { menu.remove(); menu = null; menuWave = null; } };
  el.addEventListener('contextmenu', (e) => {
    const b = e.target.closest('[data-wt]');
    if (!b || !onMode) return;
    e.preventDefault(); closeMenu();
    const w = waves.find((x) => x.t === +b.dataset.wt);
    if (!w) return;
    menuWave = w; menu = document.createElement('div'); menu.id = 'wavemenu'; menu.setAttribute('role', 'menu');
    const T = TXT[L0];
    menu.innerHTML = `<i class="wm-h">${T.menu}</i>` + stratsOf(alt).filter((m) => m !== TAC.POST).map((m) => `<button type="button" role="menuitem" class="wm-b${w.mode === m ? ' wm-on' : ''}" data-wm="${m}">${uiStance(m, 16)}<span>${T.modes[m]}</span><kbd>${stratsOf(alt).indexOf(m) + 1}</kbd></button>`).join('');
    document.body.appendChild(menu);
    const r = b.getBoundingClientRect();
    const z = +getComputedStyle(menu).zoom || 1;
    menu.style.left = `${Math.round(r.right + 4) / z}px`; menu.style.top = `${Math.round(Math.min(r.top, innerHeight - menu.offsetHeight * z - 6)) / z}px`;
    menu.addEventListener('click', (ev) => { const mb = ev.target.closest('[data-wm]'); if (mb && menuWave) { onMode(menuWave, +mb.dataset.wm); closeMenu(); } });
    menu.addEventListener('contextmenu', (ev) => ev.preventDefault());
  });
  addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  addEventListener('blur', closeMenu);
  return {
    el,
    hovered() { const t = el.querySelector('.wv:hover')?.dataset.wt; return t === undefined ? null : waves.find((w) => w.t === +t) ?? null; }, // the wave under the mouse (wave-info.js)
    update(list, sel, lg, stay = false, vip = null) { // vip: { title, wait } while the player's VIP lives: his gold button stands above the waves (Bene 02.01.2027) // stay: the bar is there from the first second, before any wave is out (new Classic, Bene 26.12.2026)
      const L = lg === 'en' ? 'en' : 'de', T = TXT[L]; L0 = L; alt = stay; // the new Classic has two strategies more
      const s = `${L}|${stay}|${vip?.title}|${vip?.wait}|` + list.map((w) => `${w.t}:${w.n}:${Math.round((100 * w.alive) / w.total)}:${w.mode}:${waveSelState(w, sel)}:${Math.round(w.left * 100)}`).join(',');
      if (s === sig) return;
      sig = s; waves = list;
      el.hidden = !list.length && !stay && !vip;
      el.innerHTML = (vip ? `<button type="button" class="wv wv-vip${vip.wait ? ' wv-wait' : ''}" data-vip="1" title="${vip.title}" aria-label="${vip.title}">${CROWN}<b>VIP</b></button>` : '') + (!list.length ? `<span class="wv-none">${T.none}</span>` : list.map((w) => {
        const f = Math.max(0, Math.min(1, w.alive / w.total)), hue = Math.round(f * 110), st = waveSelState(w, sel);
        const mi = w.mode > 0 ? `<i class="wv-m">${uiStance(w.mode, 12)}</i>` : '';
        return `<button type="button" class="wv${st === 2 ? ' wv-on' : st === 1 ? ' wv-part' : ''}" data-wt="${w.t}" ${stay ? 'aria-label' : 'title'}="${T.wave(w.num)} · ${T.units(w.n)} · ${Math.round(f * 100)} %${w.left === null ? '' : ` · ${T.left(Math.round(w.left * RT.lifeCycles * 20))}`}&#10;${T.tip}${stay ? ` · ${T.again}` : ''}">${GLYPH}<b class="wv-n">${w.num}</b>${mi}<span class="wv-hp" aria-label="${T.hp}"><span style="width:${Math.round(f * 100)}%;background:hsl(${hue} 70% 46%)"></span></span>${w.left === null ? '' : `<span class="wv-life" aria-label="${T.life}"><span style="width:${Math.round(w.left * 100)}%"></span></span>`}</button>`;
      }).join(''));
    },
  };
}
