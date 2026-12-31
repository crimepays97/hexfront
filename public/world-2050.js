// world-2050.js - ground, light and surroundings of the scenery style "2050" (map-theme.js). It takes the land of the green theme (world-terra.js: meadows, woods, wind turbines) in softer,
// paler greens and lays light paving round the houses. Picture only; see houses-2050.js and props-2050.js for what stands on it.
import * as THREE from 'three';
import { mkbgTerra, paintGroundTerra, paintTownTerra, buildTerra, grassTile } from './world-terra.js';

const AIR = new THREE.Color(0xe6efff), LAND = new THREE.Color(0xc3cabc), SUN = new THREE.Color(0xfff7ec), T = new THREE.Color();
const cool = (c, to, a) => c.lerp(T.copy(to).multiplyScalar(Math.max(c.r, c.g, c.b)), a);
/** The light of the hours is made for sand; here white has to be white. Evening and night keep part of their colour. */
const light = (hemi, sun) => { cool(hemi.color, AIR, 0.8); cool(hemi.groundColor, LAND, 0.85); cool(sun.color, SUN, 0.6); hemi.intensity *= 1.36; };
export const LOOK2050 = { light, fog: 0xd3dfdc, mist: 0x3b464b, mistLit: 0xa9b3ac, sun: 0xfff0d6, sky: 0xe2eefa, ground: 0x93a07e, fogOfWar: 0xb9cdc6, track: 0xb5ba98 };
const VEIL = 'rgba(203,206,176,.5)'; // over the meadow: the green calms down and the white houses stand out
const veil = (c) => { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = VEIL; g.fillRect(0, 0, c.width, c.height); g.restore(); };

export function mkbg2050(k) { const B = mkbgTerra(k); veil(B.canvas); return B; }
export const paintGround2050 = paintGroundTerra, paintTown2050 = paintTownTerra;
/** The paving round the houses of a map (city.$map): a light terrace with fine joints, and the soft shade a house leaves on the ground. */
export function paintMap2050(ctx, city, k) {
  const { TS, OX, OY } = k, E = 24; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(TS, TS); ctx.translate(-OX, -OY);
  const list = city.filter((c) => !c.stall && !c.water), box = (c, e, r) => { ctx.beginPath(); ctx.roundRect(c.x - c.hw - e, c.y - c.hh - e, 2 * (c.hw + e), 2 * (c.hh + e), r); };
  ctx.fillStyle = 'rgba(120,132,92,.35)'; for (const c of list) { box(c, E + 9, 30); ctx.fill(); }
  ctx.fillStyle = '#d2cfc3'; for (const c of list) { box(c, E, 22); ctx.fill(); }
  ctx.strokeStyle = 'rgba(120,120,106,.3)'; ctx.lineWidth = 2; for (const c of list) { ctx.save(); box(c, E, 22); ctx.clip(); ctx.beginPath(); for (let x = c.x - c.hw - E; x < c.x + c.hw + E; x += 40) { ctx.moveTo(x, c.y - c.hh - E); ctx.lineTo(x, c.y + c.hh + E); } for (let y = c.y - c.hh - E; y < c.y + c.hh + E; y += 40) { ctx.moveTo(c.x - c.hw - E, y); ctx.lineTo(c.x + c.hw + E, y); } ctx.stroke(); ctx.restore(); }
  for (const [e, a] of [[13, 0.07], [8, 0.09], [4, 0.12]]) { ctx.fillStyle = `rgba(60,66,54,${a})`; for (const c of list) { box(c, e, 12); ctx.fill(); } }
  ctx.restore();
}
/** The meadow of the map editor. */
export function tile2050() { const t = grassTile(); veil(t.image); t.needsUpdate = true; return t; }
export function build2050Land(k) {
  const o = buildTerra(k), soft = new THREE.Color(0xcbceb0); let plain = null;
  o.env.traverse((m) => { const g = m.material?.map; if (!plain && g?.image?.getContext && g.image.width === 512 && m.geometry.type === 'CircleGeometry') { plain = m; veil(g.image); g.needsUpdate = true; } if (m.isInstancedMesh && m.instanceColor && m.count === 26) for (let i = 0, c = new THREE.Color(); i < 26; i++) { m.getColorAt(i, c); m.setColorAt(i, c.lerp(soft, 0.3)); } });
  const pale = new THREE.Color(0xe9ebe4), sage = new THREE.Color(0x9fb079), calm = (a) => { for (let i = 0, c = new THREE.Color(); i < a.count; i++) { c.fromBufferAttribute(a, i); const top = Math.max(c.r, c.g, c.b), red = c.r > c.g * 1.25; if (c.r > c.g * 1.02 && top > 0.04) { c.lerp(red ? pale : sage, red ? 0.72 : 0.6); a.setXYZ(i, c.r, c.g, c.b); } } a.needsUpdate = true; }; // roofs and towers far off are white too, the fields quieter
  o.env.traverse((m) => { if (!m.isMesh || m.renderOrder < 0) return; if (m.geometry.attributes.color && m.geometry.attributes.color.itemSize === 3) calm(m.geometry.attributes.color); if (m.isInstancedMesh && m.instanceColor) calm(m.instanceColor); });
  o.field.traverse((m) => { if (m.material?.color?.getHex() === 0x4c8a2c) m.material.color.set(0x8aa567); });
  return o;
}
