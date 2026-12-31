// terrain.js - the gentle relief of the open ground (picture only: the simulation stays flat).
// terrainH(x, y) is the height of the ground in field units at a field point. It is zero in the town, in front of the bases and along the edge, and
// rises up to TERRAIN_AMP in between: long, soft swells, no hills. Everything that stands on the ground (units, props, shots)
// is lifted by it in f2w (models3d.js); the ground mesh, the scenery mesh and the mouse pick use it directly.
import { FH } from './field-view.js';
import { RT } from './rt.js';
import { CITY_REACH } from './city.js';
import { heightAt, HMAX, HMIN } from './map-height.js';

export const TERRAIN_AMP = 0; // 0 = flat ground. Switched off 17.12.2026 (Ben): the swells made the range views wrong and were hardly visible; set 50 to bring them back
const TOWN = (RT.w / 2 - RT.nestX) * CITY_REACH + 260; // half width of the flat ground around the middle of the town
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1597334677); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function noise(x, y, s) { // smooth value noise, -1 .. 1
  const i = Math.floor(x), j = Math.floor(y), u = fade(x - i), v = fade(y - j);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return 2 * ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) - 1;
}
const ramp = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

let flatSide = 0; // +1: no relief on the right half (x > W/2), -1: on the left, 0: everywhere. The half under the fog stays flat: hills would stick out of it.
export const setFlatSide = (s) => { flatSide = s; };
export const getFlatSide = () => flatSide;
/** The heights of the map in the picture (map-height.js heightField; a map of the editor with hills), null: none. Whoever shows such a map sets it and takes it away again. */
let relief = null;
export const setRelief = (f) => { relief = f ?? null; };
export const getRelief = () => relief;
/** Where a ray meets the ground of a map with hills: (ox, oy, oz) its start, (dx, dy, dz) its direction, all in field units (z: height). It is followed step by step to the first ground it runs into,
 *  so a point on a cliff or behind a hill is the one that is seen there. -> [x, y, z] or null. */
export function groundHit(ox, oy, oz, dx, dy, dz) {
  if (!(dz < 0)) return null;
  const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  let t = oz > HMAX ? (HMAX - oz) / dz : 0; const end = (HMIN - 1 - oz) / dz, over = (s) => oz + dz * s - terrainH(ox + dx * s, oy + dy * s), step = 20 / Math.max(0.05, Math.hypot(dx, dy)); // the heights lie 50 apart
  if (over(t) <= 0) return [ox + dx * t, oy + dy * t, terrainH(ox + dx * t, oy + dy * t)];
  for (let n = 0; n < 6000; n++) {
    const u = Math.min(end, t + step);
    if (over(u) <= 0) { let a = t, b = u; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m; } const x = ox + dx * b, y = oy + dy * b; return [x, y, terrainH(x, y)]; }
    if (u >= end) return null; t = u;
  }
  return null;
}
export function terrainH(x, y) {
  if (relief) return heightAt(relief, x, y);
  if (!TERRAIN_AMP) return 0;
  if (flatSide && (x - RT.w / 2) * flatSide > 0) return 0;
  const town = ramp((Math.abs(x - RT.w / 2) - TOWN) / 1100); // flat across the town, rising to full over 1100
  const base = ramp((Math.min(x, RT.w - x) - 900) / 1300); // flat in front of the bases
  const side = ramp(Math.min(y, FH - y) / 260); // and along the long edges, where the berm and the fence stand
  const m = town * base * side;
  if (m <= 0) return 0;
  const n = 0.62 * noise(x / 2300 + 3.1, y / 2300 + 7.7, 1) + 0.28 * noise(x / 1050 + 11.3, y / 1050 + 2.9, 2) + 0.1 * noise(x / 430 + 5.5, y / 430 + 9.1, 3);
  return TERRAIN_AMP * m * (0.5 + 0.5 * n); // never below the plane of the field (the hologram clips the ground there): rises only
}
