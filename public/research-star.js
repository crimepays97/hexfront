// research-star.js - the research star of the new "Classic" (b.alt): eight strands of three stages, the same for every faction. Pure data, no imports.
// A stage costs one commander point and no money and works at once (type-levels.js starBuy). It stands in the research of each player: b.research[p].st = { key: stage }.
// The values are the TOTAL of the stage and hold for every own unit, also for those already in the field (not for emplacements and buildings).
export const STAR = {
  points: 1, // commander points per stage
  strands: 4, // different strands a player may take in a match
  list: [ // unit: pct = share (0.08 = 8 %), abs = points of armour or penetration, m = metres, kmh = km/h, money = $ per second; sign: -1 = the value is taken off
    { key: "dmg", de: "Schaden", en: "Damage", unit: "pct", sign: 1, values: [0.08, 0.16, 0.25] },
    { key: "hp", de: "Leben", en: "Health", unit: "pct", sign: 1, values: [0.1, 0.2, 0.3] },
    { key: "arm", de: "Panzerung", en: "Armor", unit: "abs", sign: 1, values: [2, 4, 6] },
    { key: "pen", de: "Durchschlag", en: "Penetration", unit: "abs", sign: 1, values: [4, 8, 12] },
    { key: "rng", de: "Reichweite", en: "Range", unit: "m", sign: 1, values: [2, 4, 6] },
    { key: "spd", de: "Tempo", en: "Speed", unit: "kmh", sign: 1, values: [1, 2, 3] },
    { key: "oil", de: "Ölverbrauch", en: "Oil use", unit: "pct", sign: -1, values: [0.15, 0.3, 0.45] },
    { key: "inc", de: "Einkommen", en: "Income", unit: "money", sign: 1, values: [400, 800, 1500] },
  ],
};
export const STAR_KEYS = STAR.list.map((s) => s.key);
const VALUES = Object.fromEntries(STAR.list.map((s) => [s.key, s.values]));
/** The value a player's research gives on a strand: 0 without a stage. */
export const starVal = (res, key) => { const n = res?.st?.[key]; return n ? VALUES[key][n - 1] : 0; };
