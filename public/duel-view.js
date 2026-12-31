// duel-view.js - the page of the duel simulator (rules: duel-sim.js, picture: the empty room of unit-stage.js): one panel per team (faction, units, researches), the fight in the middle, the result and the series below.
import { SHOW } from './unit-stage.js';
import { DUEL, duelCards, duelTacs, tacMax, duelNodes, NO_EFFECT, COST_ONLY, toggleResearch, emptySide, cleanSetup, newSetup, canStart, countOf, costOf, priceOf, setUp, takeOut, tally, Series } from './duel-sim.js';
import { cardName, priceIn, unitChips, unitScrap, TIER } from './rt-cards.js';
import { statIcon } from './stat-icons.js';
import { cardTip } from './card-tip.js';
import { TACTICS } from './rt.js';
import { ALT_RES } from './squad.js';
import { tacText } from './tac-pick.js';
import { createCardModel } from './card-model.js';
import { FACTIONS, logoSvg } from './factions.js';
import { bonusHtml, whOf } from './research-tree.js';
import { current } from './colors.js';

const T = {
  de: { title: 'Duell-Simulator', close: 'Schließen', team: 'Team', all: 'Alle', allTip: 'Ohne Fraktion: alle Einheiten und alle Forschungen, kein Fraktionsbonus', units: 'Einheiten', tac: 'Taktik', tacTip: `Höchstens ${DUEL.perTac}-mal. Wird von selbst dort eingesetzt, wo es am meisten bringt; weitere Einsätze nach der Abklingzeit.`, res: 'Forschungen', every: 'Alle an', none: 'Alle aus', clear: 'Leeren', cost: 'Kosten', resCost: 'Forschung',
    start: 'Start', pause: 'Pause', go: 'Weiter', again: 'Nochmal', reset: 'Zurücksetzen', swap: 'Teams tauschen', gap: 'Abstand', series: (n) => `${n} Duelle rechnen`, stop: 'Abbrechen', speed: 'Tempo', noFx: 'Wirkt nicht im Duell', costFx: 'Senkt nur die Kosten',
    empty: 'Wähle für beide Teams Einheiten: Klick auf eine Karte fügt eine hinzu, Rechtsklick nimmt eine weg (mit Umschalt 5).', win: (a) => `Team ${a} gewinnt`, draw: 'Beide Teams vernichtet', time: 'Kein Sieger nach 3 Minuten', apart: 'Kein Sieger: die Armeen sind aneinander vorbei', after: (s) => `nach ${s} s`, left: 'übrig', lost: 'Verlust', unit: 'Einheit', alive: 'Überlebt', dmg: 'Schaden', kills: 'Abschüsse',
    wins: (w, n) => `${w} von ${n} Siegen`, draws: (n) => `${n} ohne Sieger`, avg: (s) => `im Schnitt ${s} s`, of: (a, b) => `Duell ${a} von ${b}`, full: `Höchstens ${DUEL.perTeam} Karten je Team und ${DUEL.perCard} je Einheit.`, minus: 'eine weniger', scrap: 'Schrott', chips: 'Chips', hint: 'Ziehen: drehen · Rechts ziehen: schieben · Rechtsklick auf Einheit: entfernen · Mausrad: Zoom · Leertaste: Start/Pause' },
  en: { title: 'Duel simulator', close: 'Close', team: 'Team', all: 'All', allTip: 'No faction: all units and all research, no faction bonus', units: 'Units', tac: 'Tactics', tacTip: `Up to ${DUEL.perTac} times. Called in by itself where it does the most; further uses after the cooldown.`, res: 'Research', every: 'All on', none: 'All off', clear: 'Clear', cost: 'Cost', resCost: 'Research',
    start: 'Start', pause: 'Pause', go: 'Resume', again: 'Again', reset: 'Reset', swap: 'Swap teams', gap: 'Distance', series: (n) => `Compute ${n} duels`, stop: 'Cancel', speed: 'Speed', noFx: 'No effect in a duel', costFx: 'Only lowers the cost',
    empty: 'Pick units for both teams: a click on a card adds one, a right click takes one away (with Shift 5).', win: (a) => `Team ${a} wins`, draw: 'Both teams destroyed', time: 'No winner after 3 minutes', apart: 'No winner: the armies passed each other', after: (s) => `after ${s} s`, left: 'left', lost: 'Losses', unit: 'Unit', alive: 'Survived', dmg: 'Damage', kills: 'Kills',
    wins: (w, n) => `${w} of ${n} won`, draws: (n) => `${n} without a winner`, avg: (s) => `${s} s on average`, of: (a, b) => `Duel ${a} of ${b}`, full: `At most ${DUEL.perTeam} cards per team and ${DUEL.perCard} of one unit.`, minus: 'one less', scrap: 'scrap', chips: 'chips', hint: 'Drag: turn · Right drag: move · Right click on a unit: remove · Wheel: zoom · Space: start/pause' },
};
const FACS = ['aegis', 'cartel', 'krasny', 'freedom', null], ROMAN = ['', 'I', 'II', 'III', 'IV'], KEY = 'wf_duel', pics = new Map();
let models = null;

/** Opens the simulator; done() after closing. */
export function openDuel(lang, done) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], num = (v) => Math.round(v).toLocaleString(l === 'de' ? 'de-DE' : 'en-US'), pct = (v) => Math.round(v * 100) + ' %', plain = (k) => cardName(k, l).replace(/\u00ad/g, '');
  const kilo = (v) => (v >= 1e6 ? (v / 1e6).toLocaleString(l === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 2 }) + (l === 'de' ? ' Mio $' : ' M $') : num(v / 1e3) + ' K $');
  let setup = newSetup(); try { setup = cleanSetup(JSON.parse(localStorage.getItem(KEY))); } catch { /* nothing stored */ }
  let fight = null, speed = 1, series = null, seed = 1, note = '';
  const el = document.createElement('div'); el.id = 'duel'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  el.style.setProperty('--c0', current.own); el.style.setProperty('--c1', current.enemy);
  const panel = (i) => `<section class="du-p" data-side="${i}"><header><b>${t.team} ${i + 1}</b><button type="button" data-do="clear">${t.clear}</button></header><div class="du-f">${FACS.map((f) => `<button type="button" data-fac="${f ?? ''}" title="${f ? FACTIONS[f][l].name : t.allTip}">${f ? logoSvg(f) : t.all}</button>`).join('')}</div><div class="du-c"></div><div class="du-s"><h3>${t.units}</h3><div class="du-u du-un"></div><h3>${t.tac}</h3><div class="du-u du-ta"></div><h3>${t.res}<span><button type="button" data-do="every">${t.every}</button><button type="button" data-do="none">${t.none}</button></span></h3><div class="du-r"></div></div></section>`;
  el.innerHTML = `<div class="du-top"><h2>${t.title}</h2><button type="button" class="du-x">✕ ${t.close}</button></div>${panel(0)}${panel(1)}<div class="du-res" aria-live="polite" hidden></div><div class="du-hint">${t.hint}</div>
<div class="du-bar"><button type="button" class="du-go"></button><button type="button" class="du-re">↺ ${t.reset}</button><span class="du-sp" role="group" aria-label="${t.speed}">${[1, 2, 4].map((s) => `<button type="button" data-speed="${s}">${s}×</button>`).join('')}</span><label>${t.gap} <input type="range" min="${DUEL.gapMin}" max="${DUEL.gapMax}" step="100"><output></output></label><button type="button" class="du-sw">⇄ ${t.swap}</button><button type="button" class="du-n"></button></div><div class="du-tip" hidden></div>`;
  const $ = (s) => el.querySelector(s), box = (i) => el.querySelector(`.du-p[data-side="${i}"]`), tip = $('.du-tip'), res = $('.du-res'), view = SHOW.view;

  const paint = () => { const c = el.isConnected && [...el.querySelectorAll('.du-k i:not(.ok)')][0]; if (!c) { painting = false; return; } const k = c.parentElement.dataset.k; c.classList.add('ok'); try { if (!pics.has(k)) pics.set(k, (models ??= createCardModel()).portrait(k)); if (pics.get(k)) c.style.backgroundImage = `url(${pics.get(k)})`; } catch (e) { console.warn('duel picture', k, e); } requestAnimationFrame(paint); };
  let painting = false; const pictures = () => { if (!painting) { painting = true; requestAnimationFrame(paint); } };
  /** Draws a panel: `lists` also builds the cards and researches anew (another faction). */
  function draw(i, lists) {
    const s = setup.sides[i], p = box(i), c = costOf(s);
    if (lists) {
      const cards = (list) => list.map((k) => `<div class="du-k" data-k="${k}" role="button" tabindex="0" aria-label="${plain(k)}"><i></i><b></b><span>${plain(k)}<small class="du-pr"></small></span><em>${TIER[k] ? ROMAN[TIER[k]] : ''}</em><button type="button" class="du-m" tabindex="-1" aria-label="${t.minus}">−</button></div>`).join(''); p.querySelector('.du-un').innerHTML = cards(duelCards(s.fac)); p.querySelector('.du-ta').innerHTML = cards(duelTacs(s.fac));
      p.querySelector('.du-r').innerHTML = duelNodes(s.fac).map((n) => `<button type="button" data-r="${n.k}" class="${NO_EFFECT.has(n.k) ? 'du-0' : ''}"><span>${n.nm[l === 'de' ? 0 : 1]}</span><em>${ROMAN[n.t]}</em></button>`).join('');
      pictures();
    }
    for (const b of p.querySelectorAll('[data-fac]')) b.setAttribute('aria-pressed', String((b.dataset.fac || null) === s.fac));
    for (const k of p.querySelectorAll('.du-k')) { const n = s.units[k.dataset.k] ?? s.tac[k.dataset.k] ?? 0; k.classList.toggle('on', n > 0); k.querySelector('b').textContent = n || ''; price(k, s); }
    for (const r of p.querySelectorAll('[data-r]')) r.setAttribute('aria-pressed', String(!!s.res[r.dataset.r]));
    p.querySelector('.du-c').innerHTML = `<b>${kilo(c.money)}</b>${c.chips ? `<span>${num(c.chips)} ${t.chips}</span>` : ''}${c.scrap ? `<span>${num(c.scrap)} ${t.scrap}</span>` : ''}${c.tac ? `<span>${t.tac} ${kilo(c.tac)}</span>` : ''}${c.res ? `<span>${t.resCost} ${kilo(c.res)}</span>` : ''}`;
  }
  /** What one card costs for this side (discounts of faction and research included): money, and chips or scrap where the card needs them. */
  function price(k, side) {
    const key = k.dataset.k, money = kilo(priceOf(key, side)).replace(' $', ''), extra = [['chips', unitChips(key, side.fac, side.res), t.chips], ['scrap', unitScrap(key, side.fac, side.res), t.scrap]].filter(([, n]) => n);
    k.querySelector('.du-pr').innerHTML = money + extra.map(([icon, n]) => ` ${statIcon(icon, 11)}${num(n)}`).join('');
    k.setAttribute('aria-label', [plain(key), money, ...extra.map(([, n, name]) => `${num(n)} ${name}`)].join(', '));
  }
  const ready = () => canStart(setup);
  /** Stands both armies up again; the old fight is gone. */
  function stand() {
    stopSeries(); fight = setUp(setup, seed); SHOW.startDuel(fight); SHOW.duel.speed = speed; note = ''; result(); bar();
    try { localStorage.setItem(KEY, JSON.stringify(setup)); } catch { /* private mode */ }
  }
  const change = (i, s, lists) => { setup = { ...setup, sides: setup.sides.map((o, j) => (j === i ? s : o)) }; draw(i, lists); stand(); };
  function add(i, k, d) {
    if (TACTICS.includes(k)) { const s = setup.sides[i], n = Math.max(0, Math.min(tacMax(k), (s.tac[k] ?? 0) + d)), tac = { ...s.tac, [k]: n }; if (!n) delete tac[k]; if (n !== (s.tac[k] ?? 0)) change(i, { ...s, tac }); return; }
    const s = setup.sides[i], had = s.units[k] ?? 0, n = Math.max(0, Math.min(DUEL.perCard, DUEL.perTeam - countOf(s) + had, had + d)), units = { ...s.units, [k]: n };
    if (!n) delete units[k];
    if (n !== had) change(i, { ...s, units });
    if (d > 0 && n < had + d) { note = t.full; result(); }
  }
  /** Right click on a unit in the field (Bene 27.12.2026): it is gone, from the fight and from its team; the others stay where they stand and a running fight goes on. */
  function pluck(x, y) {
    const u = SHOW.duel && SHOW.pick?.(x, y), cut = u && !fight.over ? takeOut(fight, u.id) : null, m = u && fight.over ? fight.men.find((q) => q.u.id === u.id) : null;
    if (m) return add(m.side, m.k, -1); // the fight is decided: both armies stand up again without it
    if (!cut) return;
    const s = setup.sides[cut.side], units = { ...s.units, [cut.k]: s.units[cut.k] - 1 }; if (!(units[cut.k] > 0)) delete units[cut.k];
    setup = { ...setup, sides: setup.sides.map((o, j) => (j === cut.side ? { ...s, units } : o)) }; stopSeries(); draw(cut.side); result(); bar();
    try { localStorage.setItem(KEY, JSON.stringify(setup)); } catch { /* private mode */ }
  }
  function bar() {
    const d = SHOW.duel, over = !!fight?.over, go = $('.du-go');
    go.textContent = d?.running && !over ? '⏸ ' + t.pause : over ? '↻ ' + t.again : fight?.b.tick ? '▶ ' + t.go : '▶ ' + t.start;
    go.disabled = !ready(); $('.du-n').disabled = !ready(); $('.du-re').disabled = !fight?.b.tick && !d?.running; $('.du-n').textContent = series ? '■ ' + t.stop : '⚖ ' + t.series(DUEL.runs);
    for (const b of el.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(+b.dataset.speed === speed));
    $('.du-bar input').value = setup.gap; $('.du-bar output').textContent = num(setup.gap);
  }
  const table = (sides, runs = 1) => `<div class="du-tb">${[0, 1].map((i) => `<table style="--c:var(--c${i})"><thead><tr><th>${t.unit}</th><th>${t.alive}</th><th>${t.dmg}</th><th>${t.kills}</th></tr></thead><tbody>${Object.entries(sides[i]).sort((a, b) => b[1].dmg - a[1].dmg).map(([k, c]) => `<tr><td>${plain(k)}</td><td>${c.tac ? `${(c.n / runs).toLocaleString(l, { maximumFractionDigits: 1 })}×` : `${(c.alive / runs).toLocaleString(l, { maximumFractionDigits: 1 })} / ${c.n / runs}`}</td><td>${num(c.dmg / runs)}</td><td>${(c.kills / runs).toLocaleString(l, { maximumFractionDigits: 1 })}</td></tr>`).join('')}</tbody></table>`).join('')}</div>`;
  const shares = (left, value) => `<div class="du-sh">${[0, 1].map((i) => `<div style="--c:var(--c${i})"><span>${t.team} ${i + 1}: ${pct(left[i])} ${t.left}</span><i><u style="width:${left[i] * 100}%"></u></i>${value ? `<em>${t.lost} ${kilo(value[i])}</em>` : ''}</div>`).join('')}</div>`;
  const lost = (left, value) => [0, 1].map((i) => (left[i] > 0 ? value[i] / left[i] - value[i] : armyValue(i)));
  const armyValue = (i) => costOf(setup.sides[i]).money;
  function result() {
    const o = fight?.over;
    if (series) {
      const s = series.sum(), sides = [{}, {}];
      for (const d of series.done) d.tally.forEach((q, i) => { for (const [k, c] of Object.entries(q)) { const a = (sides[i][k] ??= { n: 0, alive: 0, dmg: 0, kills: 0 }); for (const f of ['n', 'alive', 'dmg', 'kills']) a[f] += c[f]; a.tac = c.tac; } });
      res.innerHTML = `<h3>${series.done.length < series.runs ? t.of(series.done.length + 1, series.runs) : `<span style="color:var(--c0)">${t.wins(s.wins[0], s.n)}</span> : <span style="color:var(--c1)">${t.wins(s.wins[1], s.n)}</span>`}</h3><p>${s.draws ? t.draws(s.draws) + ' · ' : ''}${s.n ? t.avg(num(s.t)) : ''}</p>${s.n ? shares(s.left, [0, 1].map((i) => armyValue(i) * (1 - s.left[i]))) + table(sides, s.n) : ''}`;
    } else if (o) res.innerHTML = `<h3${o.winner !== null ? ` style="color:var(--c${o.winner})"` : ''}>${o.winner !== null ? t.win(o.winner + 1) : o.why === 'time' ? t.time : o.why === 'apart' ? t.apart : t.draw}</h3><p>${t.after(num(o.t))}</p>${shares(o.left, lost(o.left, o.value))}${table(tally(fight))}`;
    else if (note || !ready()) res.innerHTML = `<p>${note || t.empty}</p>`;
    else { res.hidden = true; return; }
    res.hidden = false;
  }
  function stopSeries() { series = null; }
  function runSeries() {
    if (series && series.done.length < series.runs) { stopSeries(); result(); bar(); return; }
    if (SHOW.duel) SHOW.duel.running = false;
    const mine = (series = new Series(setup, DUEL.runs)); result(); bar();
    const tick = () => { if (series !== mine || !el.isConnected) return; const n = mine.done.length, end = mine.step(24); if (mine.done.length !== n) result(); if (!end) setTimeout(tick, 4); else { bar(); $('.du-n').textContent = '⚖ ' + t.series(DUEL.runs); } };
    setTimeout(tick, 4);
  }
  function go() {
    if (!ready()) return;
    if (series) { stopSeries(); }
    if (fight.over) { seed++; stand(); }
    SHOW.duel.running = !SHOW.duel.running; result(); bar();
  }
  SHOW.onOver = () => { if (!el.isConnected) return; result(); bar(); };
  const onBar = (e) => { if (e.target.closest?.('.mb button') && el.isConnected) close(); }; // the menu bar above closes the duel too
  document.addEventListener('click', onBar, true);
  const close = () => { document.removeEventListener('click', onBar, true); stopSeries(); SHOW.onOver = null; SHOW.stop(); document.body.classList.remove('stage'); el.remove(); done?.(); };

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button,.du-k'); if (!b) return;
    const p = b.closest('.du-p'), i = p ? +p.dataset.side : 0, s = setup.sides[i];
    if (b.classList.contains('du-m')) add(i, b.parentElement.dataset.k, e.shiftKey ? -5 : -1);
    else if (b.dataset.k) add(i, b.dataset.k, e.shiftKey ? 5 : 1);
    else if (b.dataset.r) change(i, { ...s, res: toggleResearch(s.res, b.dataset.r, s.fac) });
    else if (b.dataset.fac !== undefined) { const fac = b.dataset.fac || null; if (fac !== s.fac) { tip.hidden = true; change(i, cleanSetup({ gap: setup.gap, sides: [{ ...s, fac }, emptySide()] }).sides[0], true); } }
    else if (b.dataset.do === 'clear') change(i, emptySide(s.fac));
    else if (b.dataset.do === 'none') change(i, { ...s, res: {} });
    else if (b.dataset.do === 'every') { let r = {}; const forks = new Set(); for (const n of duelNodes(s.fac)) { if (n.fork && s.fac) { if (forks.has(n.fork)) continue; forks.add(n.fork); } if (!r[n.k]) r = toggleResearch(r, n.k, s.fac); } change(i, { ...s, res: r }); }
    else if (b.dataset.speed) { speed = +b.dataset.speed; if (SHOW.duel) SHOW.duel.speed = speed; bar(); }
    else if (b.matches('.du-x')) close(); else if (b.matches('.du-go')) go(); else if (b.matches('.du-re')) stand(); else if (b.matches('.du-n')) runSeries();
    else if (b.matches('.du-sw')) { setup = { ...setup, sides: [setup.sides[1], setup.sides[0]] }; draw(0, true); draw(1, true); stand(); }
  });
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); const k = e.target.closest('.du-k'); if (k) add(+k.closest('.du-p').dataset.side, k.dataset.k, e.shiftKey ? -5 : -1); else if (free(e) && moved < 6) pluck(e.clientX, e.clientY); });
  $('.du-bar input').addEventListener('input', (e) => { setup = { ...setup, gap: +e.target.value }; stand(); });
  const showTip = (q) => {
    const side = setup.sides[+q.closest('.du-p').dataset.side];
    if (TACTICS.includes(q.dataset.k)) tip.innerHTML = `<div class="ct-name">${plain(q.dataset.k)}</div><div class="ct-desc">${tacText(q.dataset.k, l)}</div><div class="ct-desc">${t.tacTip}</div><div class="du-w">${kilo(priceIn(q.dataset.k, true))}</div>`;
    else if (q.dataset.k) tip.innerHTML = cardTip(q.dataset.k, l, { ...side.res, ...ALT_RES }, side.fac ?? undefined);
    else { const n = duelNodes(side.fac).find((x) => x.k === q.dataset.r); tip.innerHTML = `<div class="ct-name">${n.nm[l === 'de' ? 0 : 1]}</div>${bonusHtml(whOf(n, l === 'de' ? 0 : 1, true))}<div class="du-w">${kilo(n.c)}${NO_EFFECT.has(n.k) ? ' · ' + t.noFx : COST_ONLY.has(n.k) ? ' · ' + t.costFx : ''}</div>`; }
    tip.hidden = false; const r = q.closest('.du-p').getBoundingClientRect(), y = q.getBoundingClientRect().top, left = +q.closest('.du-p').dataset.side === 0;
    tip.style.left = (left ? Math.min(innerWidth - tip.offsetWidth - 8, r.right + 8) : Math.max(8, r.left - tip.offsetWidth - 8)) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, y)) + 'px';
  };
  for (const ev of ['mouseover', 'focusin']) el.addEventListener(ev, (e) => { const q = e.target.closest?.('.du-k,[data-r]'); if (q && (ev === 'mouseover' || q.matches(':focus-visible'))) showTip(q); else tip.hidden = true; });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation(); const k = e.target.closest?.('.du-k');
    if (e.key === 'Escape') close();
    else if (k && (e.key === 'Enter' || e.key === ' ' || e.key === '+' || e.key === '-' || e.key === 'Delete')) { e.preventDefault(); add(+k.closest('.du-p').dataset.side, k.dataset.k, e.key === 'Delete' ? -99 : e.key === '-' ? -1 : 1); }
    else if (e.key === ' ' && !e.target.closest('button,input')) { e.preventDefault(); go(); }
  });
  let drag = 0, moved = 0; const free = (e) => !e.target.closest('.du-p,.du-bar,.du-res,.du-top button');
  el.addEventListener('pointerdown', (e) => { moved = 0; if (free(e)) { el.setPointerCapture(e.pointerId); drag = e.button === 2 || e.button === 1 || e.shiftKey ? 2 : 1; el.focus({ preventScroll: true }); } });
  el.addEventListener('pointermove', (e) => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    moved += Math.abs(e.movementX) + Math.abs(e.movementY); // a right drag moves the picture, only a click takes a unit away
    if (drag === 1) { view.yaw -= e.movementX * 0.006; view.pitch = Math.max(0.05, Math.min(1.5, view.pitch + e.movementY * 0.005)); }
    else { view.px -= e.movementX / innerHeight; view.py -= e.movementY / innerHeight; }
  });
  el.addEventListener('wheel', (e) => { if (!free(e)) return; e.preventDefault(); view.zoom = Math.max(0.3, Math.min(8, view.zoom * (e.deltaY > 0 ? 0.88 : 1.14))); view.cursor = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }; /* towards the cursor: stage-room.js lookAll */ }, { passive: false });
  document.body.append(el); document.body.classList.add('stage');
  SHOW.resetView('duel'); draw(0, true); draw(1, true); stand(); $('.du-x').focus({ preventScroll: true });
}
