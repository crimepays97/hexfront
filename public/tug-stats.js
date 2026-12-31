// tug-stats.js - numbers a unit has only in "Tauziehen" (docs/packages/tauziehen/preise.md). No imports; UNITS and WEAPONS of sim.js stay as they are.
export const TUG_STAT = {
  uzi: { r: 750, hp: 100 },
  mol: { hp: 160 },
  hmr: { d: 13 },
  dhe: { hp: 700, d: 5 },
  btr: { d: 10 },
  pkr: { d: 22 },
  vos: { d: 3, pods: { d: 75 } },
  vol: { hp: 2000, scud: { splash: 200, inner: 70 } }, // inner (full damage) shrunk with the splash: AI's choice
  dar: { hp: 1600 },
  mg: { noAir: 0 }, // the roof MG hits aircraft
  brk: { hp: 1400, s: 110, d: 0 }, // the wall breaker: it shoots only at the house, from tug-keep.js; fast enough for the long lane
  // one card alone must not win against the computer (tools/tug-measure.mjs, mode "one")
  gl: { cd: 5, d: 38, blast: 100 },
  rpg: { cd: 8, d: 160, hp: 90 },
  nar: { hp: 280, d: 2.5 },
  gue: { d: 15 },
  flame: { d: 4, hp: 160 },
};
/** The longest range: 900, snipers and emplacements 1000. No unit has a minimum range on the lane. */
export const TUG_RANGE = { base: 900, long: 1000, longKeys: ['snp', 'snk', 'rsn', 'fco', 'mg', 'pak', 'mor'] };
/** The target choice of a side (b.tug.focus): as usual, infantry, tanks (every ground vehicle), aircraft. */
export const TUG_FOCUS = ['std', 'inf', 'arm', 'air'];
/** Which of these a target is; null for a house and for what is none of them. d: its UNITS entry. */
export const focusKind = (u, d) => (d.air ? 'air' : u.t === 'sol' ? 'inf' : d.armor && !u.hq ? 'arm' : null);
/** Under which key a unit stands in TUG_STAT: its card, else its weapon (soldiers) or type. */
export const tugKey = (u) => u.kv ?? u.card ?? (u.t === 'sol' ? u.w : u.t); // kv: an emplacement under the fortifications, "key*damage*range"
function change(base, key) {
  const over = { ...TUG_STAT[key] };
  for (const k in over) if (typeof over[k] === 'object') over[k] = { ...base[k], ...over[k] }; // pods, scud
  const max = TUG_RANGE.longKeys.includes(key) ? TUG_RANGE.long : TUG_RANGE.base;
  const want = Math.min(over.r ?? base.r0 ?? base.r, max); // the base number, not the tripled one (sim.js): the lane is short
  if (want !== base.r) over.r = want; else delete over.r;
  if (base.min) over.min = 0;
  if (base.see0) over.see = base.see0;
  return Object.keys(over).length ? { ...base, ...over } : base;
}
function boost(base, key) {
  const [k, dmg, range] = key.split('*'), d = tugStats(base, k);
  return { ...d, d: d.d * +dmg, ...(+range ? { r: +range } : {}) };
}
const cache = new WeakMap();
/** The base numbers with the Tauziehen ones laid over them. Always the same object for the same unit: the caches in sim.js hang on it. */
export function tugStats(base, key) {
  let m = cache.get(base);
  if (!m) cache.set(base, (m = new Map()));
  let out = m.get(key);
  if (!out) m.set(key, (out = key.includes('*') ? boost(base, key) : change(base, key)));
  return out;
}
