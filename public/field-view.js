// field-view.js - how wide the field of the PICTURE is (field units across, y). Two against two plays on a field a quarter wider (RT.hDuo, V587).
// Only for drawing: the rules never read this, they use the width of their match (b.ch). It is set once, before the 3D view is built (game.js make3d): the scene is built for one width.
import { RT, setSiteHeight } from './rt.js';
export let FH = RT.h, FW = RT.w; // FW: how long (x); Classic Alternativ plays on a longer field
// The shape of the table. A rectangle, unless the map says otherwise (Außenposten): a box as wide as its two ends, where the bases stand, and a circle over the middle.
export let FSHAPE = null; // { end: half width of the ends, r: radius of the circle, corner: radius of the table's corners }
export let FEND = RT.h / 2; // half width of the ends: how wide the bases are built
export const halfAt = (x) => { if (!FSHAPE) return FH / 2; const dx = x - FW / 2; return Math.max(FSHAPE.end, Math.sqrt(Math.max(0, FSHAPE.r * FSHAPE.r - dx * dx))); }; // half width of the field at x
export const setFieldView = (h, w = RT.w, shape = null) => { FH = h; FW = w; FSHAPE = shape; FEND = shape ? shape.end : h / 2; setSiteHeight(h); };
