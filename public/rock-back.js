// rock-back.js - the recoil of the Francotirador over time (used by model-soldier.js; drawing only).
/** The Francotirador's .50 rifle throws his whole upper body back (Bene 26.12.2026). 0..1 by the seconds since the shot: slammed back until the boom of the
 *  recording (0.1 s after its crack, fco-sfx.js), held there shaking, then he rocks forward again, a little past his aim, and settles. */
export function rockBack(s) {
  if (s < 0 || s >= 1.7) return 0;
  if (s < 0.1) { const u = 1 - s / 0.1; return 1 - u * u * u; }
  if (s < 0.3) return 1 - 0.1 * (s - 0.1) / 0.2 + 0.05 * Math.sin((s - 0.1) * 75) * (1 - (s - 0.1) / 0.2);
  if (s < 1.0) { const u = (s - 0.3) / 0.7, e = u * u * (3 - 2 * u); return 0.9 - 1.02 * e; }
  const u = (s - 1.0) / 0.7; return -0.12 * (1 - u * u * (3 - 2 * u));
}
