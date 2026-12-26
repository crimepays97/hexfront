// finale.js - the run of the closing scene after the briefing and the key moment: the analysis look is put on again for a breath, the camera
// swings out, the simulation dissolves, the table with the two laughing generals appears, then it goes dark, the name stands there, and the
// statistics page follows (onDone). With o.skip (the mode Classic (probe.js), from the second time on) Esc, a click or a key skips it. The pictures come from finale3d.js through R.finale(t).
import { GENERALS } from './finale-scenes.js';
import { OUTRO } from './music.js';

const PRE = 0.7; // seconds of the wipe into the analysis look before the table scene begins
/** When the title comes in, seconds after the start of the scene; it then stands OUTRO.hold seconds, then the statistics follow. */
export const titleAt = (S = GENERALS) => PRE + S.fade1 - 0.2;
const TXT = { de: { title: 'No Man’s Table', sub: 'Das Spiel ist aus.', skip: 'Überspringen (Esc)' }, en: { title: 'No Man’s Table', sub: 'The game is over.', skip: 'Skip (Esc)' } };
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/** o: { lang, scene (SCENE of finale-scenes.js), track (its sound, finale-sound.js playTrack, or null), R: { finale, sim }, colors: [own, enemy], sound(kind), skip (may be skipped), keep (leave the table standing behind what follows), onDone(skipped) } */
export function runFinale(o) {
  const t = TXT[o.lang] || TXT.en, S = o.scene ?? GENERALS, TITLE_AT = titleAt(S), total = TITLE_AT + OUTRO.hold;
  const root = document.createElement('div');
  root.className = 'fin'; root.style.cssText = 'position:fixed;inset:0;z-index:70;pointer-events:auto;cursor:default'; // without o.skip nothing skips it
  root.innerHTML = '<div data-fade style="position:absolute;inset:0;background:#000;opacity:0"></div>' +
    '<div data-title style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;opacity:0;color:#e8d8b0;text-align:center">' +
    `<b style="font:700 clamp(28px,5vw,56px)/1.1 'Courier New',ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase">${t.title}</b>` +
    `<span style="font:14px/1 'Courier New',ui-monospace,monospace;letter-spacing:.2em;color:#a69468;text-transform:uppercase">${t.sub}</span></div>` +
    (o.skip ? `<div style="position:absolute;right:18px;bottom:16px;font:13px/1 Bahnschrift,'Segoe UI',system-ui,sans-serif;color:#d8d3c6;text-shadow:0 1px 3px #000">${t.skip}</div>` : '');
  document.body.append(root); document.body.classList.add('finale');
  if (!document.getElementById('finaleCss')) { const st = document.createElement('style'); st.id = 'finaleCss'; st.textContent = 'body.finale>*:not(#cv):not(.fin){visibility:hidden}body.endscene>*:not(#cv):not(#svEnd):not(#menubtn){visibility:hidden}'; document.head.append(st); }
  const fade = root.querySelector('[data-fade]'), title = root.querySelector('[data-title]');
  let raf = 0, last = null, T = 0, over = false, wiped = false, laughed = false, rumbled = false, warmed = 0;
  function end(skipped) {
    if (over) return; over = true; o.track?.stop(); cancelAnimationFrame(raf); removeEventListener('keydown', key, true);
    root.remove(); document.body.classList.remove('finale');
    if (o.keep && !skipped) document.body.classList.add('endscene'); // the table stays on the field, dimmed, behind the statistics (game.js lets it go when they close)
    else o.R.finale(null);
    if (!o.keep || skipped || S.simFrom < total) o.R.sim(0); // the hologram of the aliens stays behind the statistics; game.js switches it off with the scene
    o.onDone(skipped);
  }
  const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); end(true); } };
  if (o.skip) { root.addEventListener('pointerdown', () => end(true)); addEventListener('keydown', key, true); }
  function frame(ms) {
    if (over) return;
    // the clock may not jump (Ben 19.12.2026: the scene lagged at the end and the change to the table was not seen): a frame that took long counts as at most 50 ms,
    // so a hitch slows the scene down instead of eating the dissolve
    if (last !== null) T += Math.min(0.05, (ms - last) / 1000); last = ms;
    const f = T - PRE; // f: time of the table scene
    if (!rumbled) { rumbled = true; o.sound('reveal', 1); }
    if (T < PRE) {
      o.R.sim(Math.max(0.001, ease(T / PRE))); // into the analysis look again
      // warm-up behind a black cover: the table, the generals and their shaders are built and compiled once, here, not at the first visible frame of the dissolve
      if (warmed === 0 && T > 0.1) { warmed = 1; o.R.finale(S.warm, o.colors); fade.style.opacity = '1'; } // one single frame
      else if (warmed === 1) { warmed = 2; o.R.finale(null); fade.style.opacity = "0"; }
    }
    else {
      o.R.finale(Math.min(f, S.total), o.colors); // the table scene is over long before the music is
      o.R.sim(f < S.simFrom ? 1 : Math.max(0, 1 - ease((f - S.simFrom) / (S.simTo - S.simFrom)))); // the model view runs back to the left while the world dissolves into the table
      if (!wiped && f >= S.dissolve0) { wiped = true; o.sound('finale-dissolve', 1); }
      o.track?.step(f);
      if (!laughed && f >= S.laugh0) { laughed = true; o.sound('laugh', 1); }
    }
    if (!(warmed === 1)) fade.style.opacity = String(ease((f - S.fade0) / (S.fade1 - S.fade0)));
    title.style.opacity = String(ease((T - TITLE_AT) / 0.5) * (1 - ease((T - (total - 1)) / 0.9))); // in with the outro, out as it dies away
    if (T >= total) return end(false);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  /** Cancels without going on to the statistics (the player left the match). */
  return { stop() { if (over) return; over = true; o.track?.stop(); cancelAnimationFrame(raf); removeEventListener('keydown', key, true); root.remove(); document.body.classList.remove('finale'); o.R.finale(null); o.R.sim(0); } };
}
