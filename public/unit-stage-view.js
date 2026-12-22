// unit-stage-view.js - the frame round the firing demonstration (unit-stage.js): name, short text, close, previous and next unit. The picture itself is the canvas of the game behind it.
import { SHOW } from './unit-stage.js';
import { cardName, TIER } from './rt-cards.js';
import { cardTip } from './card-tip.js';

const T = {
  de: { close: 'Schließen', prev: 'Vorherige Einheit', next: 'Nächste Einheit', hint: 'Ziehen: drehen · Mausrad: Zoom · ← → nächste Einheit · Esc: schließen', tier: 'Tier' },
  en: { close: 'Close', prev: 'Previous unit', next: 'Next unit', hint: 'Drag: turn · Wheel: zoom · ← → next unit · Esc: close', tier: 'Tier' },
};
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
/** Opens the show for `key`; `list`: the units of the same page to leaf through; `done(key)` after closing. */
export function openStage(key, list, lang, color, done) {
  const t = T[lang] ?? T.en, el = document.createElement('div');
  el.id = 'stage'; el.tabIndex = -1; el.style.setProperty('--fc', color || '#ffcc55');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<button type="button" class="sg-x">✕ ${t.close}</button><button type="button" class="sg-a sg-p" aria-label="${t.prev}">‹</button><button type="button" class="sg-a sg-n" aria-label="${t.next}">›</button><div class="sg-t"><small></small><h2></h2><p></p></div><div class="sg-h">${t.hint}</div>`;
  const $ = (s) => el.querySelector(s), view = SHOW.view;
  const show = (k) => {
    key = k;
    const name = cardName(k, lang).replace(/\u00ad/g, ''), tmp = document.createElement('div'); tmp.innerHTML = cardTip(k, lang);
    $('h2').textContent = name; el.setAttribute('aria-label', name); $('small').textContent = TIER[k] ? `${t.tier} ${ROMAN[TIER[k]]}` : ''; $('p').textContent = tmp.querySelector('.ct-desc')?.textContent ?? '';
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
  el.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom = Math.max(0.35, Math.min(2.5, view.zoom * (e.deltaY > 0 ? 0.9 : 1.1))); }, { passive: false });
  document.body.append(el); document.body.classList.add('stage');
  show(key); $('.sg-x').focus({ preventScroll: true });
}
