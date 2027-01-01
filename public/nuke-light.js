/** The light of an atom bomb on the whole map, after colour film of a desert test (Bene, 01.01.2027): a violet white flash, a warm glare half a second later,
 *  then for a short time everything is deep orange under a dark sky, and after about five seconds it is day again.
 *  nukeLight(age): age = seconds since the blast. flash 0..1 = how much the fireball outshines everything, dusk 0..1 = how far the day is drowned in orange. */
const KEYS = [ // age, flash, dusk, colour of the flash
  [0, 1, 0, [0.90, 0.80, 1.0]], [0.18, 1, 0, [0.95, 0.84, 0.98]], [0.5, 0.75, 0.1, [1.0, 0.90, 0.70]], [0.9, 0.3, 0.6, [1.0, 0.72, 0.40]],
  [1.5, 0, 1, [1.0, 0.55, 0.18]], [2.6, 0, 0.85, [1.0, 0.55, 0.18]], [4, 0, 0.35, [1.0, 0.55, 0.18]], [5.5, 0, 0, [1.0, 0.55, 0.18]]];
export const NUKE_LIGHT_SECS = KEYS.at(-1)[0];
export function nukeLight(age) {
  if (!(age >= 0) || age >= NUKE_LIGHT_SECS) return { flash: 0, dusk: 0, col: KEYS.at(-1)[3] };
  let i = 1; while (KEYS[i][0] < age) i++;
  const a = KEYS[i - 1], b = KEYS[i], t = (age - a[0]) / (b[0] - a[0]), mix = (x, y) => x + (y - x) * t;
  return { flash: mix(a[1], b[1]), dusk: mix(a[2], b[2]), col: a[3].map((v, k) => mix(v, b[3][k])) };
}
