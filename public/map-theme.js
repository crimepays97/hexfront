// map-theme.js - which surroundings the field wears. A theme is a picture and a piece of lore, nothing else: the field, the houses, their
// heights in the rules, the obstacles (deco.js) and every number of the simulation are the same in all of them (Bene 23.12.2026).
//   desert  the desert town (the original)
//   terra   the home of Terra Firma: meadows, wind turbines, asphalt, tall modern flats (world-terra.js, house-modern.js, props-modern.js)
// The game picks one at random for every match, from all listed here that are not `off`. The pick follows from the seed of the match, so both players
// (and every replay) see the same place, and nothing has to be sent. A new theme: one line in MAP_THEMES, its look in LOOKS (render3d.js),
// its ground and surroundings (ENVS there) and its houses (city3d.js). No three.js in here. ?map=terra or ?map=desert fixes the theme (also one that is off).
// terra is off until it is developed further (Bene 23.12.2026, V667): to bring it back, take `off` away.

const TALL = 1.7; // a storey is 3.1 m high next to a man of 1.83 m, before 2 m (Bene, 28.12.2026 for 2050, 29.12.2026 for the desert as well)
/** lift: how much taller the houses are DRAWN than the rules count them. Everything that stands on a roof is lifted with them (roofLift). */
export const MAP_THEMES = [{ id: 'desert', lift: TALL }, { id: 'terra', lift: 1.6, off: true }];
const FIXED = typeof location !== 'undefined' ? (/[?&]map=([a-z]+)/.exec(location.search || '') || [])[1] : null;

/** The theme of a match, from its seed: every theme that is not off has the same chance. */
export function themeOf(seed) {
  let h = seed >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; h = (h ^ (h >>> 16)) >>> 0;
  const open = MAP_THEMES.filter((t) => !t.off);
  return open[h % open.length].id;
}

/** The scenery style (options, Graphics; Bene 28.12.2026): `standard` is the look of the theme, `2050` a green-tech town in white, glass and plants. It is the choice of each player
 *  for his own picture: nothing of it is sent, no rule knows it. In 2050 the drawn theme is Y2050 (houses-2050.js, props-2050.js, world-2050.js). `flat` ("Flat White", Bene
 *  29.12.2026) draws the models of the desert like the analysis view, all in white, units in the colour of their side (flat-view.js); its theme is FLAT. */
export const STYLES = ['standard', '2050', 'flat', 'outpost'];
export const Y2050 = { id: 'y2050', lift: TALL }, FLAT = { id: 'flat', lift: TALL }, OUTPOST = { id: 'outpost', lift: TALL }, OST = { id: 'ost', lift: TALL }; // ost: the late-autumn ghost town of the map Vostokgorod (ost-world.js), never a choice of the player: the map brings it // outpost: a far-future desert settlement (houses-outpost.js, props-outpost.js, world-outpost.js)
export const SCENERY = { id: 'standard' };
try { const s = localStorage.getItem('wf_scenery'); if (STYLES.includes(s)) SCENERY.id = s; } catch (e) {}
/** Is the style 2050 drawn now? */
export const is2050 = () => MAP.id === Y2050.id;
/** Is the style Flat White drawn now? */
export const isFlat = () => MAP.id === FLAT.id;
/** Is the style Outpost drawn now? */
export const isOutpost = () => MAP.id === OUTPOST.id;
/** Is the world Ost drawn now? */
export const isOst = () => MAP.id === OST.id;
/** How much larger than its model a unit is drawn, in every style. A man is then 1.83 m of a storey of 3.1 m; aircraft, a third of their true length before, grow
 *  most. What lies on the grid or belongs to a house keeps its size: walls, wire, dugouts. The hit bodies in the rules stay. */
const GROW = { bun: 1, wrb: 1, wire: 1, bag: 1, hes: 1, tex: 1, tux: 1, tun: 1, mgx: 1, hal: 1.6, dhe: 1.6, vos: 1.6, bmb: 1.8, dro: 1.4, med: 1.2, rad: 1.2, spw: 1.2 };
export const unitGrow = (t) => GROW[t] ?? 1.12;

/** The theme that is drawn now. */
export const MAP = { id: 'desert', lift: TALL };
let plain = 'desert'; // the theme of the match itself, for the way back from 2050
export function setScenery(id) { SCENERY.id = STYLES.includes(id) ? id : 'standard'; setMap(plain); }
let forced = null; // a map that is always drawn in one style (the large map in the style Outpost); the player's own choice stays stored
export function forceScenery(id) { if (id !== forced) { forced = id; setMap(plain); } }
export function setMap(id) {
  plain = id;
  const t = (!FIXED && { 2050: Y2050, flat: FLAT, outpost: OUTPOST, ost: OST }[forced ?? SCENERY.id]) || MAP_THEMES.find((m) => m.id === FIXED) || MAP_THEMES.find((m) => m.id === id) || MAP_THEMES[0];
  MAP.id = t.id; MAP.lift = t.lift;
}
setMap(MAP.id);

const STOREY = 58, BASE = 3.5 * 1.15; // a storey in kit units (city3d.js); what lies under the first storey and on the deck, in field units (house-up.js topBox)
/** Drawn height of the walls of a house in kit units. */
export const wallTop = (c) => 2 + c.fl * STOREY * MAP.lift;
/** Where something on a roof is drawn: rz is the height in the rules (u.rz), the answer the height in the picture (field units). */
export const roofLift = (rz) => (rz > BASE ? BASE + (rz - BASE) * MAP.lift : rz);
