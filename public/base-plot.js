import { FW } from './field-view.js';
// base-plot.js - the ground every building of a base takes up, for the dashed outline round what can be clicked and the small upgrade button on its corner (Bene 26.12.2026).
import { sitePos, worksPos, oilNext, chipNext, RT, sideOf } from './rt.js';
import { DUO } from './estate.js';
/** Edges round the middle of the building in field units, seen from the left base: [x0, x1, y0, y1] (x towards the field). Measured on the models (siteSection in models3d.js). */
const FOOT = { oil: [-228, 228, -228, 228], chip: [-318, 228, -228, 266], sat: [-234, 228, -228, 233], meth: [-228, 228, -228, 228], fact: [-440, 400, -586, 606], air: [-390, 404, -1027, 1027], hq: [-280, 288, -470, 470] };
/** Price of the next level, null when there is none (or the building has no levels). */
const NEXT = {
  oil: oilNext, chip: chipNext,
  fact: (b, p) => (b.factLv?.[p] < RT.factMax ? RT.factCost[b.factLv[p]] : null), air: (b, p) => (b.airLv?.[p] < RT.airMax ? RT.airCost : null), meth: (b, p) => (b.methLv?.[p] < RT.methMax ? RT.methCost[b.methLv[p]] : null),
};
/** Own buildings that open a window: [{ key, x0, x1, y0, y1, cost }], cost: of the next level or null. */
export function plotsOf(b, player, duo) {
  const s = sideOf(player) === 0 ? 1 : -1, k = duo ? DUO.size : 1;
  return Object.entries(FOOT).filter(([key]) => key === 'hq' || (key === 'oil' ? b.oilLv[player] > 0 : b[key]?.[player])).map(([key, f]) => {
    const p = key === 'hq' ? worksPos(player, 'hq', duo, FW) : sitePos(player, key, duo, FW), xs = [p.x + s * f[0] * k, p.x + s * f[1] * k], ys = [p.y + s * f[2] * k, p.y + s * f[3] * k];
    return { key, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), cost: NEXT[key]?.(b, player) ?? null };
  });
}
