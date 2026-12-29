// hq-fx/facade-depth.js - point 12 depth on facades and roofs (docs/packages/aaa-grafik.md, docs/packages/aaa-grafik/facade-depth/).
// The work is done by ../relief.js, which the normal mode uses too (since V730); this effect asks for the full version while the high-quality mode is on.
import { register } from './index.js';
import { reliefTick, reliefOff } from '../relief.js';
export { STRENGTH, HEIGHT_LAYERS, HEIGHT_MB } from '../relief.js';
export { heightFromNormals } from '../relief-height.js';

register('facade-depth', {
  skins: ['desert'],
  cost: 0.5, // ms, median in the close views (0.1 in the overview), 10 agents on the GPU at once (node test/hq-facade.mjs cost); without the ground
  init(ctx) { return { ctx }; },
  update(s) { reliefTick(s.ctx.sun, true); },
  dispose() { reliefOff(); },
});
