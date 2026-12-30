// metres.js - lengths of the field as the player reads them (Bene 30.12.2026): 34 units of the simulation are one metre, so that a man
// (68 units) stands 2 m tall (Ben 30.12.2026; before: 10 units).
// Only for texts. The rules, the saved maps and the numbers in sim.js stay in units.
export const PER_METRE = 34;
/** '125 m', '262,5 m'; bare: without the m. */
export const metres = (units, lang, bare = false) => (Math.round((units / PER_METRE) * 10) / 10).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }) + (bare ? '' : ' m');
