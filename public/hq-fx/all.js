// hq-fx/all.js - every effect module of the high-quality mode, loaded only when the mode goes on for the first time (index.js).
// One line per module; a module registers itself (register() in index.js). Order here = order of the updates per frame.
import './sky-env.js';
import './pbr.js';
import './glass.js';
import './contact.js';
import './dyn-light.js';
import './lamps.js';
import './facade-depth.js';
import './house-damage.js';
import './town-life.js';
import './dust.js';
import './oil.js';
import './smoke.js';
import './blast.js';
import './unit-life.js';
import './heat.js';
import './sunrays.js';
import './dof.js'; // back on 19.12.2026: focus plane with a dead zone, off in the follow view (docs/packages/aaa-grafik/bildabnahme-1.md)
import './lens.js';
// grade.js is not here: the colour grading belongs to render3d.js itself (own switch, also in the normal mode)
import './aa.js';
