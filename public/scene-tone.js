// scene-tone.js - the colours of the desert town, the style "Standard" (Bene 30.12.2026, chosen from two trials): the houses and the scenery stand back (less colour, dark
// walls lighter), so the units stand out, and the sand is light (#f5d7b5 as the guide). The pictures and the grain stay: only the colour they are multiplied with changes. No three.js in here.
import { MAP } from './map-theme.js';
import { M } from './world-mats.js';

/** Ground (desert3d.js detailize): x, y, z = gain of red, green, blue; w = how much of its colour stays. Neutral in every other style. */
export const SAND = [1.24, 1.39, 1.92, 1], PLAIN = [1, 1, 1, 1];
/** The gain on a colour: full up to the tone of the plain sand (#c9b087), less and less above it, so ground that is light already (the lanes of the town) is not washed out and keeps its grain. */
const REF = [0.584, 0.434, 0.242];
export const gain = (v, c, g) => v * (1 + (g - 1) * Math.min(1, 2 / (1 + (v / REF[c]) ** 2)));
export const groundTone = () => (MAP.id === 'desert' ? SAND : PLAIN);
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A linear colour of a house or a piece of scenery: 68 % of its colour, walls of middle darkness up to a third lighter, dark openings and light trims as they were. */
export function calm(r, g, b) {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b, green = g > r && g > b, s = green ? 0.85 : 0.68, k = 1 + 0.36 * step(0.03, 0.13, y) * (1 - step(0.3, 0.62, y));
  return [(y + (r - y) * s) * k, (y + (g - y) * s) * k, (y + (b - y) * s) * k];
}
/** The corner colours C of a finished shape (world-kit.js done), in place; MT: what each corner is made of. */
export function toneShape(C, MT) {
  if (MAP.id !== 'desert') return C;
  for (let i = 0; i < C.length; i += 3) {
    if ((MT[i / 3] & 63) === M.sand) for (let c = 0; c < 3; c++) C[i + c] = gain(C[i + c], c, SAND[c]); // drifts and heaps have the colour of the ground
    else { const q = calm(C[i], C[i + 1], C[i + 2]); C[i] = q[0]; C[i + 1] = q[1]; C[i + 2] = q[2]; }
  }
  return C;
}
