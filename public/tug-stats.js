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
/** New rules only (b.tug.v2): [range, factor on the damage, factor on the speed] of a card. The ranges follow the order of the base game,
 *  drawn closer together and spread so that hardly two cards share one: close fighters short and hard, snipers, missiles and artillery far. */
export const TUG_ROLE = {
  uzi: [420, 1.35, 1.1], flame: [330, 1.3, 0.95], mol: [520, 1.2, 1.05], gue: [600, 1.3, 1.1], ak: [750, 1, 1], rpg: [850, 1.05, 0.9], gl: [950, 1, 0.9], bku: [430, 1.35, 1],
  sic: [550, 1.25, 1], gur: [620, 1.2, 1], nar: [480, 1.3, 1], hmr: [700, 1.1, 0.95], tgr: [780, 1.1, 1.1], tec: [860, 1.1, 1], eli: [920, 1, 1], jav: [1250, 0.95, 0.9],
  rkt: [1350, 0.95, 0.9], rsn: [1450, 1, 1.2], fco: [1500, 0.95, 1], snp: [1650, 0.9, 0.9], snk: [1800, 0.9, 0.85],
  mini: [640, 1.25, 1], dhe: [700, 1.15, 1], vos: [760, 1, 1], apc: [800, 1.15, 1.1], bab: [820, 1.1, 1], hal: [870, 1.1, 0.9], btr: [920, 1.15, 1.2], dro: [970, 1, 1],
  shm: [900, 0.95, 1.1], kol: [1050, 1.05, 1.15], pkr: [1120, 1, 0.9], zar: [1180, 1, 0.85], plz: [1320, 0.95, 0.9],
  lob: [600, 1.35, 1], mas: [1220, 1, 0.9], dar: [1600, 0.85, 1], vol: [1900, 0.85, 0.85],
};
const roles = new WeakMap();
/** The numbers of a card with its role laid over them; one stable object per input, as above. */
export function roleStats(d, key) {
  const f = TUG_ROLE[key];
  if (!f || !d.r) return d;
  let m = roles.get(d);
  if (!m) roles.set(d, (m = new Map()));
  let out = m.get(key);
  if (!out) m.set(key, (out = { ...d, r: f[0], d: d.d * f[1], s: Math.round(d.s * f[2]), ...(d.pods ? { pods: { ...d.pods, d: d.pods.d * f[1] } } : {}) }));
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
