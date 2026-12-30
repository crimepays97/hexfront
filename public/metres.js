// metres.js - lengths of the field as the player reads them (Bene 30.12.2026): 10 units of the simulation are one metre (the field: 1,140 x 506 m).
// Only for texts. The rules, the saved maps and the numbers in sim.js stay in units.
export const PER_METRE = 10;
/** '125 m', '262,5 m'; bare: without the m. */
export const metres = (units, lang, bare = false) => (Math.round((units / PER_METRE) * 10) / 10).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }) + (bare ? '' : ' m');
