// field-view.js - how wide the field of the PICTURE is (field units across, y). Two against two plays on a field a quarter wider (RT.hDuo, V587).
// Only for drawing: the rules never read this, they use the width of their match (b.ch). It is set once, before the 3D view is built (game.js make3d): the scene is built for one width.
import { RT, setSiteHeight } from './rt.js';
export let FH = RT.h, FW = RT.w; // FW: how long (x); Classic Alternativ plays on a longer field
export const setFieldView = (h, w = RT.w) => { FH = h; FW = w; setSiteHeight(h); };
