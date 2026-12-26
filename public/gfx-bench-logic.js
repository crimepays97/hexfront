// gfx-bench-logic.js - the numbers and the pure decision of the graphics benchmark (public/benchmark.js measures, this file only judges).
// No DOM, no timers: the work per frame (ms; benchmark.js measures callback + gl.finish(), NOT the gap between frames, which the 60 Hz cap flattens) in, recommended level out. Tested in test/gfx-bench.test.ts.

/** The three levels, from light to heavy. */
export const LEVELS = ['perf', 'normal', 'hq'];

// ---- thresholds (chosen by the AI on 19.12.2026 until Ben confirms them; docs/packages/aaa-grafik.md section 5) ----
/** A level holds its goal when the 95th percentile of its WORK per frame is at most this many ms (14 ms leaves 2.7 ms of the 16.7 ms at 60 Hz for the browser and the display)
 *  AND it counts no more than MAX_JANKY stutters. */
export const TARGET_P95_MS = { hq: 14, normal: 14 };
/** A frame whose work is longer than this counts as stuttering (two display frames at 60 Hz). */
export const JANK_MS = 34;
/** So many stutters in the measuring window are allowed at most (none). */
export const MAX_JANKY = 0;
/** A frame whose work is this long is a one-off hitch (a shader that compiles, a model or texture that loads for the first time): it is counted as a hitch, left out of median, p95 and stutters
 *  (a first-time cost is not what the level costs frame after frame) and does not use up the measuring window. Chosen by the AI. */
export const HITCH_MS = 400;
/** More hitches than this in one measuring window mean that the browser throttled or froze the page, not a one-off load: the measurement is void ('gap'). */
export const MAX_HITCHES = 3;
/** Kept for the texts of benchmark.js: a gap between two frames this long (a frozen page) aborts the run at once. */
export const MAX_GAP_MS = 4000;
/** Fewer frames than this in the measuring window: not enough to judge (void). */
export const MIN_FRAMES = 10;

// ---- timing of the run (benchmark.js); the run takes about 7 s plus the one-off hitches of HQ, about 10 s ----
export const WARM_MS = 800; // per level: warm-up (shaders, textures, models), not counted
export const WARM_MAX_MS = 1200; // the warm-up is extended up to this long while a stall (> STALL_MS) is still fresh
export const STALL_MS = 250; // a frame this long during the warm-up counts as a stall (shader compile, model load)
export const MEASURE_MS = 1500; // per level: the measured window (the time of hitches does not count into it)
export const HITCH_BUDGET_MS = 2500; // per level: the measuring window ends at the latest this long after its normal end, hitches or not (what was measured by then is judged)
export const PREP_MAX_MS = 60000; // ceiling for the preparation before the clock starts: building the field (the main menu has none), loading and compiling every level once
export const RUN_MAX_MS = 14000; // hard ceiling for the whole run (hitches of the first HQ start are on top of the normal 7 s)

/** The sorted-array percentile (nearest rank), `p` in 0..1. */
export function percentile(sorted, p) {
  if (!sorted.length) return NaN;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[i];
}

/** Work per frame (ms) of one level -> { frames, median, p95, janky, hitches, maxGap, valid, reason }; frames, median, p95 and janky leave out the hitches (HITCH_MS and longer).
 *  Invalid: a value that is not a positive finite number ('nan'), more than MAX_HITCHES hitches ('gap'), or fewer than MIN_FRAMES steady frames ('few'). */
export function summarize(times) {
  const t = Array.isArray(times) ? times : [];
  const bad = t.some((x) => typeof x !== 'number' || !Number.isFinite(x) || x <= 0);
  const clean = t.filter((x) => typeof x === 'number' && Number.isFinite(x) && x > 0);
  const hitches = clean.filter((x) => x >= HITCH_MS).length;
  const steady = clean.filter((x) => x < HITCH_MS);
  const sorted = [...steady].sort((a, b) => a - b);
  const maxGap = clean.length ? Math.max(...clean) : 0;
  const out = { frames: steady.length, median: percentile(sorted, 0.5), p95: percentile(sorted, 0.95), janky: steady.filter((x) => x > JANK_MS).length, hitches, maxGap, valid: true, reason: '' };
  if (bad) { out.valid = false; out.reason = 'nan'; }
  else if (hitches > MAX_HITCHES) { out.valid = false; out.reason = 'gap'; }
  else if (steady.length < MIN_FRAMES) { out.valid = false; out.reason = 'few'; }
  return out;
}

/** Summaries of the levels ({perf, normal, hq}) -> { level, valid, reason, at }.
 *  The highest level that holds its target (p95 and no stutters) wins: HQ, else Normal, else Performance (which has no target of its own).
 *  A level that is checked on the way down and has no valid measurement makes the whole result void (level null, `at` names it):
 *  throttled or too short, nothing is recommended on a guess. The Performance measurement is only shown, never needed. */
export function chooseLevel(m) {
  const get = (k) => (m && m[k] && typeof m[k] === 'object' ? m[k] : null);
  for (const k of ['hq', 'normal']) {
    const s = get(k);
    if (!s || !s.valid || !Number.isFinite(s.p95)) return { level: null, valid: false, reason: (s && s.reason) || 'missing', at: k };
    if (s.p95 <= TARGET_P95_MS[k] && s.janky <= MAX_JANKY) return { level: k, valid: true, reason: '', at: k };
  }
  return { level: 'perf', valid: true, reason: '', at: 'perf' };
}
