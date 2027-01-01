// metres.js - lengths of the field as the player reads them (Bene 30.12.2026): 34 units of the simulation are one metre, so that a man
// (68 units) stands 2 m tall (Ben 30.12.2026; before: 10 units).
// Only for texts. The rules, the saved maps and the numbers in sim.js stay in units.
export const PER_METRE = 34;
/** A speed of the simulation (units per second) as the player reads it: '6,9 km/h' (Bene 30.12.2026). The same scale as the metres. */
export const kmh = (units, lang) => (Math.round((units / PER_METRE) * 36) / 10).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }) + ' km/h';
/** The size of a map: always as an area, '0,17 km²' (Bene 01.01.2027). Two figures after the point, a tiny map gets three. */
export const km2 = (w, h, lang) => { const a = (w / PER_METRE) * (h / PER_METRE) / 1e6; return a.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: a < 0.1 ? 3 : 2 }) + ' km²'; };
/** '125 m', '262,5 m'; bare: without the m. */
export const metres = (units, lang, bare = false) => (Math.round((units / PER_METRE) * 10) / 10).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }) + (bare ? '' : ' m');
