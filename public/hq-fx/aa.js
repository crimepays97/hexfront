// hq-fx/aa.js - point 10: edge smoothing and a restrained sharpening (docs/packages/aaa-grafik.md).
// Two passes at the slot 'final', behind the output pass. Why there and not at 'aa' in front of it: both need the picture as the screen
// shows it (0..1, sRGB). SMAA finds edges by the difference in brightness; in linear light above 1 a sunlit roof against the sky is a
// huge step and a dark alley none at all, the thresholds would fit neither. And the 4-fold multisampling of the composer target is
// resolved in linear light BEFORE the bright values are cut to 1: an edge between a light above 1 and a dark wall comes out of that as a
// hard stair (four samples of 3.0, 3.0, 3.0, 0.1 average to more than 1 = white). SMAA on the finished picture catches exactly those
// stairs, plus everything multisampling never sees: edges inside textures, cut-out (alpha tested) leaves and fences, bloom rims.
//   1. SMAAPass (three/addons): edges -> blend weights -> blend. It only touches pixels on a detected stair; flat areas and fine
//      texture detail pass through unchanged, so it does not soften the picture.
//   2. Sharpening after the pattern of contrast adaptive sharpening (CAS): the amount is taken back where the neighbourhood already has
//      high contrast, and the result can never leave the range of the neighbours - no halo, no ringing at hard edges.
import { register } from './index.js';
import { sharpenPass } from '../sharpen.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

/** Values chosen by the AI against the magnified crops in docs/packages/aaa-grafik/aa/ (Ben has not confirmed them). */
export const AA = {
  threshold: 0.06, //  SMAA: smallest step in brightness (display values) that counts as an edge; the three.js default is 0.1
  searchSteps: 16, //  SMAA: how far along an edge the pattern search goes (three.js default 8): long, flat stairs of roof lines
  sharpen: 0.45, //    0 = mild .. 1 = strongest the method allows
};

register('aa', {
  skins: ['desert'],
  cost: 0.5, // ms per frame at 1600 x 900, measured: BASE_URL=http://127.0.0.1:8902 node test/hq-fx.mjs cost grade,aa,lens
  init(ctx) {
    const T = ctx.THREE, size = ctx.renderer.getDrawingBufferSize(new T.Vector2());
    const smaa = new SMAAPass(size.x, size.y);
    smaa.materialEdges.defines.SMAA_THRESHOLD = AA.threshold.toFixed(3);
    smaa.materialWeights.defines.SMAA_MAX_SEARCH_STEPS = String(AA.searchSteps);
    const sharp = sharpenPass(T, AA.sharpen, size.x, size.y);
    ctx.post.add('final', smaa); ctx.post.add('final', sharp);
    return { smaa, sharp };
  },
  dispose(s, ctx) { ctx.post.remove(s.sharp); ctx.post.remove(s.smaa); },
});
