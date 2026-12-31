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
/** Under which key a unit stands in TUG_STAT: its card, else its weapon (soldiers) or type. */
export const tugKey = (u) => u.kv ?? u.card ?? (u.t === 'sol' ? u.w : u.t); // kv: an emplacement under the fortifications, "key*damage*range"
function change(base, key) {
  const over = { ...TUG_STAT[key] };
  for (const k in over) if (typeof over[k] === 'object') over[k] = { ...base[k], ...over[k] }; // pods, scud
  const max = TUG_RANGE.longKeys.includes(key) ? TUG_RANGE.long : TUG_RANGE.base;
  const want = Math.min(over.r ?? base.r, max);
  if (want !== base.r) over.r = want; else delete over.r;
  if (base.min) over.min = 0;
  return Object.keys(over).length ? { ...base, ...over } : base;
}
function boost(base, key) {
  const [k, dmg, range] = key.split('*'), d = tugStats(base, k);
  return { ...d, d: d.d * +dmg, ...(+range ? { r: +range } : {}) };
}
/** New rules only (b.tug.v2): [factor on the range, factor on the damage] of a card. Close fighters short and hard, riflemen in the middle,
 *  snipers, missiles and artillery far (and slow, as they are). */
export const TUG_ROLE = {
  uzi: [0.6, 1.35], flame: [0.55, 1.3], gue: [0.65, 1.3], bku: [0.65, 1.35], mol: [0.8, 1.2], nar: [0.7, 1.3], sic: [0.75, 1.25], lob: [0.65, 1.35], gur: [0.8, 1.2], mini: [0.75, 1.25],
  ak: [1, 1], gl: [1.1, 1], rpg: [0.95, 1.05], eli: [1.05, 1], tgr: [0.9, 1.1], hmr: [0.85, 1.1], tec: [0.9, 1.1], apc: [0.85, 1.15], bab: [0.9, 1.1], btr: [0.85, 1.15], dhe: [0.85, 1.15],
  hal: [0.9, 1.1], dro: [1, 1], vos: [1, 1], kol: [1, 1.05], zar: [1.05, 1], mas: [1.15, 1], pkr: [1.1, 1], plz: [1.15, 0.95], shm: [1.15, 0.95],
  snp: [1.5, 0.9], snk: [1.6, 0.9], rsn: [1.35, 1], fco: [1.4, 0.95], jav: [1.35, 0.95], rkt: [1.25, 0.95], dar: [1.55, 0.85], vol: [1.7, 0.85],
};
const roles = new WeakMap();
/** The numbers of a card with its role laid over them; one stable object per input, as above. */
export function roleStats(d, key) {
  const f = TUG_ROLE[key];
  if (!f || !d.r) return d;
  let m = roles.get(d);
  if (!m) roles.set(d, (m = new Map()));
  let out = m.get(key);
  if (!out) m.set(key, (out = { ...d, r: Math.round(d.r * f[0]), d: d.d * f[1], ...(d.pods ? { pods: { ...d.pods, d: d.pods.d * f[1] } } : {}) }));
  return out;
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
