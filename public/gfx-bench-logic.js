// gfx-bench-logic.js - the numbers and the pure decision of the graphics benchmark (public/benchmark.js measures, this file only judges).
// No DOM, no timers: frame times (ms) in, recommended level out. Tested in test/gfx-bench.test.ts.

/** The three levels, from light to heavy. */
export const LEVELS = ['perf', 'normal', 'hq'];

// ---- thresholds (assumed by the AI on 18.12.2026 until Ben confirms them; docs/packages/aaa-grafik.md section 5) ----
/** A level holds its goal when the 95th percentile of its frame time is at most this many ms (22 ms = about 45 fps in the worst 5 % of the frames). */
export const TARGET_P95_MS = { hq: 22, normal: 22 };
/** A frame longer than this counts as stuttering (two display frames at 60 Hz). */
export const JANK_MS = 34;
/** A gap between two frames this long means the tab was throttled or frozen: the measurement is void. */
export const MAX_GAP_MS = 1000;
/** Fewer frames than this in the measuring window: not enough to judge (void). */
export const MIN_FRAMES = 20;

// ---- timing of the run (benchmark.js); the whole run stays under 10 s ----
export const WARM_MS = 1000; // per level: warm-up (shaders, textures, models), not counted
export const WARM_MAX_MS = 1400; // the warm-up is extended up to this long while a stall (> STALL_MS) is still fresh
export const STALL_MS = 250; // a frame this long during the warm-up counts as a stall (shader compile, model load)
export const MEASURE_MS = 1800; // per level: the measured window
export const RUN_MAX_MS = 10000; // hard ceiling for the whole run

/** The sorted-array percentile (nearest rank), `p` in 0..1. */
export function percentile(sorted, p) {
  if (!sorted.length) return NaN;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[i];
}

/** Frame times (ms) of one level -> { frames, median, p95, janky, maxGap, valid, reason }.
 *  Invalid: too few frames ('few'), a value that is not a positive finite number ('nan'), or a gap of MAX_GAP_MS or more ('gap'). */
export function summarize(times) {
  const t = Array.isArray(times) ? times : [];
  const bad = t.some((x) => typeof x !== 'number' || !Number.isFinite(x) || x <= 0);
  const clean = t.filter((x) => typeof x === 'number' && Number.isFinite(x) && x > 0);
  const sorted = [...clean].sort((a, b) => a - b);
  const maxGap = sorted.length ? sorted[sorted.length - 1] : 0;
  const out = { frames: clean.length, median: percentile(sorted, 0.5), p95: percentile(sorted, 0.95), janky: clean.filter((x) => x > JANK_MS).length, maxGap, valid: true, reason: '' };
  if (bad) { out.valid = false; out.reason = 'nan'; }
  else if (clean.length < MIN_FRAMES) { out.valid = false; out.reason = 'few'; }
  else if (maxGap >= MAX_GAP_MS) { out.valid = false; out.reason = 'gap'; }
  return out;
}

/** Summaries of the levels ({perf, normal, hq}) -> { level, valid, reason, at }.
 *  The highest level that holds its target wins: HQ, else Normal, else Performance (which has no target of its own).
 *  A level that is checked on the way down and has no valid measurement makes the whole result void (level null, `at` names it):
 *  throttled or too short, nothing is recommended on a guess. The Performance measurement is only shown, never needed. */
export function chooseLevel(m) {
  const get = (k) => (m && m[k] && typeof m[k] === 'object' ? m[k] : null);
  for (const k of ['hq', 'normal']) {
    const s = get(k);
    if (!s || !s.valid || !Number.isFinite(s.p95)) return { level: null, valid: false, reason: (s && s.reason) || 'missing', at: k };
    if (s.p95 <= TARGET_P95_MS[k]) return { level: k, valid: true, reason: '', at: k };
  }
  return { level: 'perf', valid: true, reason: '', at: 'perf' };
}
