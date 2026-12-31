// field-view.js - how wide the field of the PICTURE is (field units across, y). Two against two plays on a field a quarter wider (RT.hDuo, V587).
// Only for drawing: the rules never read this, they use the width of their match (b.ch). It is set once, before the 3D view is built (game.js make3d): the scene is built for one width.
import { RT, setSiteHeight, setSiteFit, setSiteHomes } from './rt.js';
export let FH = RT.h, FW = RT.w; // FW: how long (x); Classic Alternativ plays on a longer field
// The shape of the table. A rectangle, unless the map says otherwise (Außenposten): a box as wide as its two ends, where the bases stand, and a circle over the middle.
export let FSHAPE = null; // { end: half width of the ends, r: radius of the circle, corner: radius of the table's corners }
export let FEND = RT.h / 2; // half width of the ends: how wide the bases are built
export const halfAt = (x) => { if (!FSHAPE) return FH / 2; const dx = x - FW / 2; return Math.max(FSHAPE.end, Math.sqrt(Math.max(0, FSHAPE.r * FSHAPE.r - dx * dx))); }; // half width of the field at x
// A map whose world is drawn in real size (Vostokgorod) has its bases larger and further out: { s: how many times larger than they are built, out: field units between
// the end of the field and the base, dy: to the side (to the road the base stands at), end: half width the base is built for }. Picture only.
export let FBASE = null;
// The bases of a map that places them itself (map.bases, base-place.js), or null: both in the middle of their end and as wide as it.
export let FHOMES = null;
/** The middle of a side's base across the field, and half the width its front is built for. */
export const homeY = (side) => FHOMES?.[side].y ?? FH / 2, homeEnd = (side) => (FHOMES ? FHOMES[side].w / 2 : FEND);
export const setFieldView = (h, w = RT.w, shape = null, base = null, homes = null) => { FHOMES = homes; setSiteHomes(homes); FH = h; FW = w; FSHAPE = shape; FEND = shape ? shape.end : h / 2; FBASE = base; setSiteHeight(h); setSiteFit(base); };
/** Builds the bases (fn) for the field they are drawn on: shorter and narrower by FBASE, so that the finished group, made s times larger about the middle of the field, stands `out` beyond its ends. */
export function baseField(fn) {
  if (!FBASE) return fn();
  const w = FW, e = FEND; FW = (w + 2 * FBASE.out) / FBASE.s; FEND = FBASE.end;
  try { return fn(); } finally { FW = w; FEND = e; }
}
