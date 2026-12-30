// ground-tex.js - loads the photos of the painted ground (public/textures/ground, made by tools/ground-photos.mjs). Only what a map uses is fetched.
import { GROUNDS } from './map-ground.js';

export const TN = 1024;
const M = TN * TN, done = new Map(), tone = (g) => [1, 3, 5].map((i) => parseInt(g.tone.slice(i, i + 2), 16));
/** The small picture for the palette of the editor. */
export const groundThumb = (id) => `/textures/ground/small/${GROUNDS[id - 1].key}.webp`;
/** The mean colour of a material as a picture, until the photo is there. */
export function groundPlain(id, out) { const [r, g, b] = tone(GROUNDS[id - 1]); for (let i = 0; i < out.length; i += 4) { out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 128; } }
/** The photo as RGBA; the fourth value is how high a spot lies, read from its brightness (joints and cracks are dark): the high ones win where two materials meet. */
export function groundPixels(id) {
  if (!done.has(id)) done.set(id, (async () => {
    const g = GROUNDS[id - 1], r = await fetch(`/textures/ground/${g.key}.webp`); if (!r.ok) throw new Error('ground picture ' + g.key + ' ' + r.status);
    const im = await createImageBitmap(await r.blob()), c = document.createElement('canvas'); c.width = c.height = TN; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, TN, TN); im.close?.();
    const d = x.getImageData(0, 0, TN, TN).data; let m = 0, s = 0; const l = (i) => d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15; for (let i = 0; i < d.length; i += 4) m += l(i) / M; for (let i = 0; i < d.length; i += 4) s += (l(i) - m) ** 2 / M; s = Math.max(3, Math.sqrt(s));
    for (let i = 0; i < d.length; i += 4) d[i + 3] = 128 + ((l(i) - m) / s) * 56; return d;
  })().catch((e) => { done.delete(id); throw e; }));
  return done.get(id);
}
