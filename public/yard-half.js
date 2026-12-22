// yard-half.js - two against two: workers and traffic of a player are built for a whole base (yard-crew.js, yard-life.js); here their group moves into the player's own half (estate.js DUO).
import { WS } from './models3d.js';
import { DUO } from './estate.js';

const shift = (pl) => ((pl & 1) ? -1 : 1) * (pl < 2 ? -1 : 1) * DUO.mid;
export function toHalf(g, pl, duo) {
  g.position.z = duo ? shift(pl) * WS : 0;
  g.scale.z = duo ? DUO.k : 1;
}
/** A point of the whole base as this group shows it (dust and sparks are drawn outside the group). */
export function inYard(g, v) { v.z = v.z * g.scale.z + g.position.z; return v; }
/** The same for a field position across (y). */
export const yardY = (g, y, H) => H / 2 + (y - H / 2) * g.scale.z + g.position.z / WS;
