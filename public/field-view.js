// field-view.js - how wide the field of the PICTURE is (field units across, y). Two against two plays on a field a quarter wider (RT.hDuo, V587).
// Only for drawing: the rules never read this, they use the width of their match (b.ch). It is set once, before the 3D view is built (game.js make3d): the scene is built for one width.
import { RT } from './rt.js';
export let FH = RT.h;
export const setFieldView = (h) => { FH = h; };
