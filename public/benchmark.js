// benchmark.js - the graphics benchmark of the main menu ("Grafik testen"). AAA graphics point 19.
// Runs a fixed scene (the menu show of menu-demo.js, seed and factions pinned, same orders) one after the other in the three levels
// (Performance, Normal, HQ: about 0.8 s warm-up + 1.5 s measuring each, in all about 7 s, about 10 s with the one-off hitches of the first HQ start), measures the WORK per frame (not the gap between frames:
// the browser caps the gap at the 60 Hz of the display, so every level would show 16.7 ms), and shows which level holds its goal (gfx-bench-logic.js judges).
// Work per frame = the time the game's own requestAnimationFrame callback takes (simulation, scene, draw calls) plus gl.finish() (waits for the GPU). The level is NEVER changed without a click: after the run the level from before is back,
// unless the player clicks "Uebernehmen". Aborts without a verdict when the tab goes to the background (document.hidden, visibilitychange) or a frame gap is conspicuously long.
import { hqSet, hqWanted } from './hq-tex.js';
import { DEMO } from './menu-demo.js';
import { currentLevel, setLevel, gfxLang, loadGfxCss } from './gfx-menu.js';
import { LEVELS, WARM_MS, WARM_MAX_MS, STALL_MS, MEASURE_MS, RUN_MAX_MS, PREP_MAX_MS, TARGET_P95_MS, HITCH_MS, HITCH_BUDGET_MS, MAX_GAP_MS, summarize, chooseLevel } from './gfx-bench-logic.js';

const KEY = 'wf_gfx_bench';
const TEXT = {
  de: {
    btn: 'Grafik testen', tip: 'Misst in etwa einer halben Minute, welche Grafik-Stufe dein Rechner hält', last: 'Letzter Test', rec1: 'empfohlen',
    lv: { perf: 'Performance', normal: 'Normal', hq: 'HQ' }, runTitle: 'Grafik wird getestet', step: (i, n, ph) => 'Stufe ' + i + ' von 3: ' + n + ' · ' + ph, warm: 'Aufwärmen', prep: 'Spielfeld wird vorbereitet …', meas: 'Messen',
    hint: 'Bitte dieses Fenster im Vordergrund lassen. Deine Einstellung bleibt, wie sie ist.', cancel: 'Abbrechen',
    resTitle: 'Ergebnis Grafik-Test', rec: (n) => 'Empfohlen: ' + n, none: 'Keine Empfehlung', cols: ['Stufe', 'Median', 'p95', 'Ruckler'],
    goal: (ms) => 'Gemessen wird die Rechenzeit je Bild. Ziel für Normal und HQ: p95 ≤ ' + ms + ' ms und keine Ruckler.', now: (n) => 'Eingestellt ist: ' + n + '. Das ändert sich erst mit „Übernehmen“.',
    apply: 'Übernehmen', already: 'Schon aktiv', close: 'Schließen', again: 'Nochmal testen',
    why: { hidden: 'Das Fenster war im Hintergrund, der Browser drosselt dann die Bildrate. Bitte noch einmal testen und das Fenster vorne lassen.', gap: 'Der Browser hat Bilder angehalten (ein Bildabstand von über ' + MAX_GAP_MS / 1000 + ' s). Bitte noch einmal testen.', few: 'Es kamen zu wenige Bilder zusammen, um etwas zu beurteilen. Bitte noch einmal testen.', nan: 'Die Messung war unbrauchbar. Bitte noch einmal testen.', missing: 'Die Messung war unvollständig. Bitte noch einmal testen.', time: 'Der Test hat zu lange gebraucht und wurde beendet.', demo: 'Die Vorführung im Menü läuft nicht, der Test hat keine feste Szene.' },
    abortTitle: 'Test abgebrochen',
  },
  en: {
    btn: 'Test graphics', tip: 'Measures in about half a minute which graphics level your computer can hold', last: 'Last test', rec1: 'recommended',
    lv: { perf: 'Performance', normal: 'Normal', hq: 'HQ' }, runTitle: 'Testing graphics', step: (i, n, ph) => 'Level ' + i + ' of 3: ' + n + ' · ' + ph, warm: 'Warming up', prep: 'Preparing the field …', meas: 'Measuring',
    hint: 'Please keep this window in the foreground. Your setting stays as it is.', cancel: 'Cancel',
    resTitle: 'Graphics test result', rec: (n) => 'Recommended: ' + n, none: 'No recommendation', cols: ['Level', 'Median', 'p95', 'Stutters'],
    goal: (ms) => 'Measured is the work time per frame. Goal for Normal and HQ: p95 ≤ ' + ms + ' ms and no stutters.', now: (n) => 'Currently set: ' + n + '. This only changes when you click “Apply”.',
    apply: 'Apply', already: 'Already active', close: 'Close', again: 'Test again',
    why: { hidden: 'The window was in the background, so the browser throttles the frame rate. Please test again and keep the window in front.', gap: 'The browser held back frames (a gap of more than ' + MAX_GAP_MS / 1000 + ' s between two frames). Please test again.', few: 'Too few frames came in to judge anything. Please test again.', nan: 'The measurement was unusable. Please test again.', missing: 'The measurement was incomplete. Please test again.', time: 'The test took too long and was stopped.', demo: 'The show in the menu is not running, so the test has no fixed scene.' },
    abortTitle: 'Test aborted',
  },
};
const T = () => TEXT[gfxLang()];
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (x, lang) => (Number.isFinite(x) ? x.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–');

export function lastResult() {
  try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && typeof r.t === 'number' ? r : null; } catch (e) { return null; }
}
const saveResult = (r) => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} };

/** The button in the main menu (bottom right); the last result stands in its tooltip. */
export function mountBenchButton(startEl, before) { // before: called first (the options window closes)
  loadGfxCss();
  if (!startEl || startEl.querySelector('[data-bench]')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ow-btn'; b.dataset.bench = '1';
  startEl.appendChild(b);
  const paint = () => {
    const t = T(), r = lastResult(), lang = gfxLang();
    b.textContent = t.btn;
    b.title = t.tip + (r ? '\n' + t.last + ': ' + new Date(r.t).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + (r.level ? ' · ' + t.lv[r.level] + ' ' + t.rec1 : '') : '');
  };
  paint();
  b.onclick = () => { before?.(); startBench(startEl, paint); };
}

let running = false;
let rawRaf = null; // the browser's own requestAnimationFrame, saved while the probe is installed
const nextFrame = () => new Promise((res) => (rawRaf || requestAnimationFrame)(res));

/** The work probe: wraps window.requestAnimationFrame for the length of the test, so that every callback of the game (game.js loop) is timed: callback + gl.finish().
 *  Callbacks of the same display frame (same timestamp) add up to one value in `probe.work`. Our own waiting uses the unwrapped function (`nextFrame`). */
const probe = { on: false, work: [], ts: -1, sum: 0, gl: null };
function probeFlush() { if (probe.ts >= 0) probe.work.push(probe.sum); probe.ts = -1; probe.sum = 0; }
function installProbe() {
  const cv = document.getElementById('cv');
  probe.gl = cv ? (cv.getContext('webgl2') || cv.getContext('webgl')) : null; // the game's context (the canvas has one already, so none is created here)
  probe.on = true; probe.work = []; probe.ts = -1; probe.sum = 0;
  rawRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => rawRaf((ts) => {
    const t0 = performance.now();
    try { cb(ts); } finally {
      if (probe.gl) probe.gl.finish();
      if (ts !== probe.ts) probeFlush();
      probe.ts = ts; probe.sum += performance.now() - t0;
    }
  });
}
function removeProbe() {
  if (rawRaf) window.requestAnimationFrame = rawRaf;
  rawRaf = null; probe.on = false; probe.gl = null;
}

/** Pins the show: same seed and factions at every start (hook `DEMO.pin` in menu-demo.js), then plays the first part ahead at once (at most 400 ms) so every level starts in a populated field. */
function freshScene() {
  DEMO.pin = 0;
  DEMO.start();
  const t0 = performance.now();
  while (DEMO.b && DEMO.acc > 1 / 60 && performance.now() - t0 < 400) DEMO.step(0);
}

/** Before the clock starts (Bene 26.12.2026): the field is built (the slideshow of the main menu draws none) and every level is shown once until its pictures come evenly, so that
 *  loading and compiling do not end the run. Slow computers simply prepare longer. */
async function prepare(st) {
  const t = T(), t0 = performance.now(), over = () => { if (!st.abort && performance.now() - t0 > PREP_MAX_MS) st.abort = 'time'; return !!st.abort; };
  st.set(0, t.prep); await nextFrame(); await nextFrame(); // the window is on the screen before the long frame that builds the field
  DEMO.pin = 0;
  for (const level of LEVELS) {
    setLevel(level, false); if (!DEMO.b) DEMO.start();
    if (hqWanted()) await hqSet(true);
    let last = await nextFrame(), calm = last;
    while (last - calm < 700) { if (over()) return false; const ts = await nextFrame(); if (ts - last > STALL_MS / 2) calm = ts; last = ts; }
  }
  return !over();
}

/** Runs one level: warm-up, then the measuring window. Resolves to the work per frame (ms) or null when aborted (st.abort says why). */
async function oneLevel(level, st) {
  setLevel(level, false);
  if (hqWanted()) { const at = performance.now(); await hqSet(true); st.t0 += performance.now() - at; if (st.abort) return null; } // the surfaces of the normal and the HQ level were freed by the performance level: loading them is neither measured nor counted against the time limit
  freshScene();
  const t = T();
  let last = await nextFrame(), start = last, stallAt = last, phase = 'warm', mStart = 0, from = 0, hitchMs = 0;
  for (;;) {
    const ts = await nextFrame();
    if (st.abort) return null;
    if (document.hidden) { st.abort = 'hidden'; return null; }
    if (ts - st.t0 > RUN_MAX_MS) { st.abort = 'time'; return null; }
    const d = ts - last; last = ts;
    if (phase === 'warm') {
      if (d > STALL_MS) stallAt = ts;
      const el = ts - start;
      if (el >= WARM_MS && (ts - stallAt > 250 || el >= WARM_MAX_MS)) { phase = 'meas'; mStart = ts; probeFlush(); from = probe.work.length; }
      st.set(st.base + Math.min(WARM_MS, el) / (WARM_MS + MEASURE_MS) * st.share, t.step(st.i + 1, t.lv[level], t.warm));
    } else {
      if (d >= MAX_GAP_MS) { st.abort = 'gap'; return null; } // the browser froze the page: nothing to measure
      if (d >= HITCH_MS) hitchMs += d; // a one-off hitch (compile, first load) is left out by summarize() and does not use up the window
      const el = ts - mStart - hitchMs;
      st.set(st.base + (WARM_MS + Math.min(MEASURE_MS, el)) / (WARM_MS + MEASURE_MS) * st.share, t.step(st.i + 1, t.lv[level], t.meas));
      if (el >= MEASURE_MS || ts - mStart >= MEASURE_MS + HITCH_BUDGET_MS) { probeFlush(); return probe.work.slice(from); }
    }
  }
}

function panel(cls, html) {
  let p = $('gfxBench');
  if (!p) { p = document.createElement('div'); p.id = 'gfxBench'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-live', 'polite'); document.body.appendChild(p); }
  p.className = cls; p.innerHTML = html;
  return p;
}
const closePanel = () => { const p = $('gfxBench'); if (p) p.remove(); };

async function startBench(startEl, onDone) {
  if (running) return;
  running = true;
  loadGfxCss();
  const t = T(), prev = currentLevel(), opener = startEl.querySelector('[data-bench]');
  const p = panel('gb-run', '<h2>' + esc(t.runTitle) + '</h2><p class="gb-step"></p><div class="gb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="gb-fill"></div></div><p class="gb-hint">' + esc(t.hint) + '</p><div class="gb-row"><button type="button" class="gb-cancel">' + esc(t.cancel) + '</button></div>');
  const stepEl = p.querySelector('.gb-step'), fill = p.querySelector('.gb-fill'), bar = p.querySelector('.gb-bar');
  const st = { abort: null, t0: performance.now(), i: 0, base: 0, share: 1 / LEVELS.length, set(f, text) { const pc = Math.round(Math.min(1, f) * 100); fill.style.width = pc + '%'; bar.setAttribute('aria-valuenow', String(pc)); if (stepEl.textContent !== text) stepEl.textContent = text; } };
  st.set(0, t.prep);
  p.querySelector('.gb-cancel').onclick = () => { st.abort = 'user'; };
  const onKey = (e) => { if (e.key === 'Escape') { st.abort = 'user'; e.stopPropagation(); } };
  const onVis = () => { if (document.hidden) st.abort = 'hidden'; };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('visibilitychange', onVis);
  document.body.dataset.gfxbench = '1';
  p.querySelector('.gb-cancel').focus();
  const times = {}, had = !!DEMO.b;
  let ok = true;
  try {
    if (!document.hidden && await prepare(st)) { st.t0 = performance.now(); installProbe(); }
    if (document.hidden) st.abort = 'hidden';
    for (let i = 0; i < LEVELS.length && !st.abort; i++) {
      st.i = i; st.base = i / LEVELS.length;
      const g = await oneLevel(LEVELS[i], st);
      if (!g) { ok = false; break; }
      times[LEVELS[i]] = g;
    }
    if (st.abort) ok = false;
  } catch (e) { console.warn('graphics test failed', e); st.abort = st.abort || 'missing'; ok = false; }
  finally {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('visibilitychange', onVis);
    removeProbe();
    setLevel(prev, false); // the level from before is back, whatever happened
    delete DEMO.pin;
    delete document.body.dataset.gfxbench;
    if (!had) DEMO.stop(); // the menu had no field of its own running
  }
  const total = performance.now() - st.t0;
  window.__gfxBench = { ms: Math.round(total), abort: st.abort, times };
  running = false;
  if (!ok) {
    if (st.abort === 'user') { closePanel(); opener?.focus(); return; }
    showAborted(st.abort, startEl, onDone);
    return;
  }
  const m = {};
  for (const k of LEVELS) m[k] = summarize(times[k]);
  const v = chooseLevel(m);
  const rec = { t: Date.now(), level: v.level, valid: v.valid, reason: v.reason, at: v.at, ms: Math.round(total), m };
  saveResult(rec);
  window.__gfxBench.result = rec;
  onDone?.();
  showResult(rec, startEl, onDone);
}

function showAborted(why, startEl, onDone) {
  const t = T();
  const p = panel('gb-res', '<h2>' + esc(t.abortTitle) + '</h2><p class="gb-rec gb-void">' + esc(t.none) + '</p><p class="gb-hint">' + esc(t.why[why] || t.why.missing) + '</p><div class="gb-row"><button type="button" class="gb-close">' + esc(t.close) + '</button><button type="button" class="gb-again">' + esc(t.again) + '</button></div>');
  p.querySelector('.gb-close').onclick = () => { closePanel(); startEl.querySelector('[data-bench]')?.focus(); };
  p.querySelector('.gb-again').onclick = () => { closePanel(); startBench(startEl, onDone); };
  p.querySelector('.gb-close').focus();
}

function showResult(rec, startEl, onDone) {
  const t = T(), lang = gfxLang(), cur = currentLevel();
  const rows = LEVELS.map((k) => {
    const s = rec.m[k], ok = s && s.valid;
    return '<tr class="' + (rec.level === k ? 'gb-pick' : '') + (ok ? '' : ' gb-bad') + '"><td>' + esc(t.lv[k]) + '</td><td>' + (ok ? num(s.median, lang) + ' ms' : '–') + '</td><td>' + (ok ? num(s.p95, lang) + ' ms' : '–') + '</td><td>' + (ok ? s.janky + ' / ' + s.frames : '–') + '</td></tr>';
  }).join('');
  const head = rec.level ? '<p class="gb-rec">' + esc(t.rec(t.lv[rec.level])) + '</p>' : '<p class="gb-rec gb-void">' + esc(t.none) + '</p><p class="gb-hint">' + esc(t.why[rec.reason] || t.why.missing) + '</p>';
  const p = panel('gb-res', '<h2>' + esc(t.resTitle) + '</h2>' + head + '<table><thead><tr>' + t.cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table><p class="gb-hint">' + esc(t.goal(TARGET_P95_MS.hq)) + ' ' + esc(t.now(t.lv[cur])) + '</p><div class="gb-row"><button type="button" class="gb-close">' + esc(t.close) + '</button>' + (rec.level ? '<button type="button" class="gb-apply"' + (rec.level === cur ? ' disabled' : '') + '>' + esc(rec.level === cur ? t.already : t.apply) + '</button>' : '<button type="button" class="gb-again">' + esc(t.again) + '</button>') + '</div>');
  const done = () => { closePanel(); startEl.querySelector('[data-bench]')?.focus(); };
  p.querySelector('.gb-close').onclick = done;
  const ap = p.querySelector('.gb-apply');
  if (ap) ap.onclick = () => { setLevel(rec.level, true); done(); };
  const ag = p.querySelector('.gb-again');
  if (ag) ag.onclick = () => { closePanel(); startBench(startEl, onDone); };
  (ap && !ap.disabled ? ap : p.querySelector('.gb-close')).focus();
}
