// unit-stage-view.js - the frame round the firing demonstration (unit-stage.js): name, short text, close, previous and next unit. The picture itself is the canvas of the game behind it.
import { SHOW } from './unit-stage.js';
import { cardName, cardPrice, chipPrice, scrapPrice, TIER, UNIT_FACTION } from './rt-cards.js';
import { statIcon } from './stat-icons.js';
import { cardTip, statRank } from './card-tip.js';

const T = {
  de: { close: 'Schließen', prev: 'Vorherige Einheit', next: 'Nächste Einheit', hint: 'Ziehen: drehen · Mausrad: Zoom · ← → nächste Einheit · Esc: schließen', tier: 'Tier', stats: 'Werte', best: 'Balken: Platz unter allen Einheiten, voll = Bestwert', chips: 'Chips', scrap: 'Schrott', boss: 'Von Beginn an dabei' },
  en: { close: 'Close', prev: 'Previous unit', next: 'Next unit', hint: 'Drag: turn · Wheel: zoom · ← → next unit · Esc: close', tier: 'Tier', stats: 'Stats', best: 'Bars: rank among all units, full = best', chips: 'chips', scrap: 'scrap', boss: 'There from the start' },
};
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
/** The big stats of `key`, read from the card window (card-tip.js), so that both always say the same: the main numbers with a bar, the rest as small rows below. */
function statsHtml(key, tip, t, lang) {
  const rows = [...tip.querySelectorAll('.ct-row')].filter((r) => !['chips', 'scrap'].includes(r.dataset.i)), big = rows.filter((r) => r.dataset.s && !(r.dataset.s === 'speed' && !r.querySelector('b').textContent)), rest = rows.filter((r) => !r.dataset.s);
  const n = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), chips = UNIT_FACTION[key] === 'krasny' ? 0 : chipPrice(key), scrap = scrapPrice(key), lab = (r) => r.querySelector('span').textContent, val = (r) => r.querySelector('b').textContent;
  return `<div class="sg-pr">${key === 'bos' ? `<b>${t.boss}</b>` : `<b>${n(cardPrice(key))} $</b>`}${chips ? `<span>${statIcon('chips', 18)}${n(chips)} ${t.chips}</span>` : ''}${scrap ? `<span>${statIcon('scrap', 18)}${n(scrap)} ${t.scrap}</span>` : ''}</div>`
    + big.map((r, i) => `<div class="sg-r">${statIcon(r.dataset.i, 26)}<span>${lab(r)}</span><b>${val(r)}</b><i style="--v:${(statRank(key, r.dataset.s) * 100).toFixed(1)}%;--d:${i * 60}ms"></i></div>`).join('')
    + `<div class="sg-m">${rest.map((r) => `<div>${r.dataset.i ? statIcon(r.dataset.i, 17) : ''}<span>${lab(r)}</span><b>${val(r)}</b></div>`).join('')}</div><small>${t.best}</small>`;
}
/** Opens the show for `key`; `list`: the units of the same page to leaf through; `done(key)` after closing. */
export function openStage(key, list, lang, color, done) {
  const t = T[lang] ?? T.en, el = document.createElement('div');
  el.id = 'stage'; el.tabIndex = -1; el.style.setProperty('--fc', color || '#ffcc55');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<button type="button" class="sg-x">✕ ${t.close}</button><button type="button" class="sg-a sg-p" aria-label="${t.prev}">‹</button><button type="button" class="sg-a sg-n" aria-label="${t.next}">›</button><div class="sg-t"><small></small><h2></h2><p></p></div><aside class="sg-s" aria-label="${t.stats}"></aside><div class="sg-h">${t.hint}</div>`;
  const $ = (s) => el.querySelector(s), view = SHOW.view;
  const show = (k) => {
    key = k;
    const name = cardName(k, lang).replace(/\u00ad/g, ''), tmp = document.createElement('div'); tmp.innerHTML = cardTip(k, lang);
    $('h2').textContent = name; el.setAttribute('aria-label', name); $('small').textContent = TIER[k] ? `${t.tier} ${ROMAN[TIER[k]]}` : ''; $('p').textContent = tmp.querySelector('.ct-desc')?.textContent ?? '';
    $('.sg-s').innerHTML = statsHtml(k, tmp, t, lang); $('.sg-s').scrollTop = 0;
    SHOW.resetView(k); SHOW.start(k);
  };
  const step = (d) => { if (list.length > 1) show(list[(list.indexOf(key) + d + list.length) % list.length]); };
  const close = () => { SHOW.stop(); document.body.classList.remove('stage'); el.remove(); done?.(key); };
  $('.sg-x').onclick = close; $('.sg-p').onclick = () => step(-1); $('.sg-n').onclick = () => step(1);
  $('.sg-p').hidden = $('.sg-n').hidden = list.length < 2;
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key !== 'Tab') return;
    if (e.key === 'Tab') { const b = [...el.querySelectorAll('button:not([hidden])')], i = b.indexOf(document.activeElement); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
    e.preventDefault(); e.stopPropagation();
  });
  el.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { el.setPointerCapture(e.pointerId); view.held = true; } });
  el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) { view.yaw -= e.movementX * 0.008; view.pitch = Math.max(0.03, Math.min(1.4, view.pitch + e.movementY * 0.006)); } });
  el.addEventListener('wheel', (e) => { const s = e.target.closest('.sg-s'); if (s && s.scrollHeight > s.clientHeight + 1) return; e.preventDefault(); view.zoom = Math.max(0.35, Math.min(2.5, view.zoom * (e.deltaY > 0 ? 0.9 : 1.1))); }, { passive: false });
  document.body.append(el); document.body.classList.add('stage');
  show(key); $('.sg-x').focus({ preventScroll: true });
}
