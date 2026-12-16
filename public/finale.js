// finale.js - the run of the closing scene after the briefing and the key moment: the analysis look is put on again for a breath, the camera
// swings out, the simulation dissolves, the table with the two laughing generals appears, then it goes dark, the name stands there, and the
// statistics page follows (onDone). Esc, a click or a key skips it. The pictures come from finale3d.js through R.finale(t).
import { FINALE } from './finale3d.js';

const PRE = 0.7; // seconds of the wipe into the analysis look before the table scene begins
const TXT = { de: { title: 'No Man’s Table', sub: 'Das Spiel ist aus.', skip: 'Überspringen (Esc)' }, en: { title: 'No Man’s Table', sub: 'The game is over.', skip: 'Skip (Esc)' } };
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/** o: { lang, R: { finale, sim }, colors: [own, enemy], sound(kind), onDone(skipped) } */
export function runFinale(o) {
  const t = TXT[o.lang] || TXT.en, total = PRE + FINALE.total;
  const root = document.createElement('div');
  root.className = 'fin'; root.style.cssText = 'position:fixed;inset:0;z-index:70;pointer-events:auto;cursor:pointer';
  root.innerHTML = '<div data-fade style="position:absolute;inset:0;background:#000;opacity:0"></div>' +
    '<div data-title style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;opacity:0;color:#e8d8b0;text-align:center">' +
    `<b style="font:700 clamp(28px,5vw,56px)/1.1 'Courier New',ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase">${t.title}</b>` +
    `<span style="font:14px/1 'Courier New',ui-monospace,monospace;letter-spacing:.2em;color:#a69468;text-transform:uppercase">${t.sub}</span></div>` +
    `<div style="position:absolute;right:14px;bottom:10px;font:12px/1 'Courier New',ui-monospace,monospace;color:rgba(232,216,176,.55)">${t.skip}</div>`;
  document.body.append(root); document.body.classList.add('finale');
  if (!document.getElementById('finaleCss')) { const st = document.createElement('style'); st.id = 'finaleCss'; st.textContent = 'body.finale>*:not(#cv):not(.fin){visibility:hidden}'; document.head.append(st); }
  const fade = root.querySelector('[data-fade]'), title = root.querySelector('[data-title]');
  let raf = 0, t0 = null, over = false, wiped = false, laughed = false, rumbled = false;
  function end(skipped) {
    if (over) return; over = true; cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey); root.remove(); document.body.classList.remove('finale');
    o.R.finale(null); o.R.sim(0);
    o.onDone(skipped);
  }
  const born = performance.now(), early = () => performance.now() - born < 600; // the press that skipped the analysis must not skip this too
  const onKey = (e) => { if (early()) return; if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); end(true); } };
  addEventListener('keydown', onKey); root.addEventListener('click', () => { if (!early()) end(true); });
  function frame(ms) {
    if (over) return;
    if (t0 === null) t0 = ms;
    const T = (ms - t0) / 1000, f = T - PRE; // f: time of the table scene
    if (!rumbled) { rumbled = true; o.sound('reveal', 1); }
    if (T < PRE) o.R.sim(Math.max(0.001, ease(T / PRE))); // into the analysis look again
    else {
      o.R.finale(f, o.colors);
      o.R.sim(f < 1.0 ? 1 : Math.max(0, 1 - ease((f - 1.0) / 2.4))); // the model view runs back to the left while the world dissolves into the table
      if (!wiped && f >= FINALE.dissolve0) { wiped = true; o.sound('finale-dissolve', 1); }
      if (!laughed && f >= FINALE.laugh0) { laughed = true; o.sound('laugh', 1); }
    }
    fade.style.opacity = String(ease((f - FINALE.fade0) / (FINALE.fade1 - FINALE.fade0)));
    title.style.opacity = String(ease((f - (FINALE.fade1 - 0.2)) / 0.5));
    if (T >= total) return end(false);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  /** Cancels without going on to the statistics (the player left the match). */
  return { stop() { if (over) return; over = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); root.remove(); document.body.classList.remove('finale'); o.R.finale(null); o.R.sim(0); } };
}
