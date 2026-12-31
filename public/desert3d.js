// desert3d.js - the second look of the game ("desert war"): a staked-out field on open sand instead of the hologram table.
// Only the surroundings and the ground change; the unit models and how they move stay as they are (render3d.js decides what is shown).
//   mkbgDesert(k)               sand texture of the ground (blotches, wind ripples, pebbles, tyre tracks)
//   paintGroundDesert(ctx,bg,ME,k)  zone tints, tape line, chalk centre line, target zones, packed earth under the bases
//   buildDesert(k)              { field, env }: berm and barbed wire fence around the field (field), wide sand plain with rocks and dunes (env)
//   skyTexture()                the gradient behind everything
// k carries the numbers and helpers of render3d.js (sizes, outline, loft, zoneTint, current colours), so nothing is defined twice.
import { landHeight, reliefMesh } from './land-relief.js'; // hills and small mountains round the field
import { DAY_AIR } from './day-cycle.js';
import * as THREE from 'three';
import { plainGeometry } from './plain-geo.js';
import { PERF } from './perf.js';
import { groundTone } from './scene-tone.js';
import { groundDetail, buildSky, buildOutskirts, yardGround, buildYardDeco } from './world-desert.js';
import { buildLife } from './world-fx.js';
const SPHERE_DUNES = false; // true = the 16 big sand humps of the plain
const OLDW = typeof location !== 'undefined' && /[?&]oldworld=1/.test(location.search); // development: the desert as it was before world-desert.js
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const DESERT = {
  fog: 0xe2d2b2, // the haze at the edge of the plain: also the colour the plain fades into
  sun: 0xffe2b4, sky: 0xffeccc, ground: 0xa88a5e,
};

/** Sand texture of the field. Features are sized for the screen (one screen pixel is about 12 field units): wide soft patches, dune ripples in
 *  groups, cracked dry spots, pebbles with a shadow, dry tufts, two pairs of tyre tracks. Colours are muted tan, not orange. */
export function mkbgDesert(k) {
  const B = document.createElement('canvas'); B.width = k.TW; B.height = k.TH;
  const c = B.getContext('2d'), rnd = seeded(31), R = (a, b) => a + rnd() * (b - a);
  c.scale(k.TS, k.TS);
  c.fillStyle = '#c9b087'; c.fillRect(0, 0, k.GW, k.GH);
  for (const [n, r0, r1, a] of [[160, 700, 1800, 0.07], [420, 250, 800, 0.08], [900, 90, 320, 0.07]]) // three sizes of soft patches: lighter and darker sand
    for (let i = 0; i < n; i++) {
      const x = rnd() * k.GW, y = rnd() * k.GH, r = R(r0, r1);
      c.fillStyle = rnd() < 0.5 ? `rgba(238,224,190,${a + rnd() * 0.06})` : `rgba(138,112,76,${a + rnd() * 0.06})`;
      c.beginPath(); c.ellipse(x, y, r, r * R(0.5, 1), R(0, 3), 0, 7); c.fill();
    }
  for (let i = 0; i < 2600; i++) { // pebbles with a small shadow
    const x = rnd() * k.GW, y = rnd() * k.GH, r = R(7, 17), sh = rnd() < 0.5;
    c.fillStyle = 'rgba(70,54,34,.28)'; c.beginPath(); c.ellipse(x + r * 0.5, y + r * 0.5, r, r * 0.7, 0, 0, 7); c.fill();
    c.fillStyle = sh ? 'rgba(150,132,104,.7)' : 'rgba(188,168,132,.7)'; c.beginPath(); c.ellipse(x, y, r, r * 0.75, 0, 0, 7); c.fill();
  }
  if (!OLDW) groundDetail(c, k);
  return { canvas: B };
}

/** The ground of the field in the desert look. Own half and enemy half keep their team colours. */
export function paintGroundDesert(ctx, bg, ME, k) {
  const { TS, OX, OY, W, H, RT, Q, HL, BACK, zoneTint, current, mkzone } = k;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.scale(TS, TS);
  ctx.translate(-OX, -OY);
  const own = zoneTint(current.own), foe = zoneTint(current.enemy);
  ctx.drawImage(mkzone(ME === 0 ? own : foe, 0, W / 2 + 10), 0, 0, W, H);
  ctx.drawImage(mkzone(ME === 0 ? foe : own, W / 2 - 10, W), 0, 0, W, H);
  ctx.fillStyle = 'rgba(201,176,135,.82)'; ctx.beginPath(); ctx.rect(-1600, -1600, W + 3200, H + 3200); ctx.rect(0, 0, W, H); ctx.fill('evenodd'); // outside the field: calm sand over the busy painting
  ctx.fillStyle = 'rgba(96,76,50,.16)'; ctx.beginPath(); ctx.rect(-1600, -1600, W + 3200, H + 3200); ctx.rect(0, 0, W, H); ctx.fill('evenodd'); // a little darker, trampled
  ctx.fillStyle = 'rgba(244,222,170,.10)'; ctx.fillRect(0, 0, W, H); // the field itself: a little lighter, packed down
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,38,14,.35)'; ctx.lineWidth = 18; ctx.strokeRect(-6, -6, W + 12, H + 12);
  for (const tm of [0, 1]) { // target zones: the end strip of each team, tinted, with a dashed team-coloured line at its edge
    const x0 = tm ? W - RT.zone : 0, col = tm === ME ? own : foe, rgbs = col.replace(/,[^,]*\)$/, '');
    const g = ctx.createLinearGradient(tm ? W : 0, 0, tm ? W - RT.zone : RT.zone, 0);
    g.addColorStop(0, rgbs + ',.55)'); g.addColorStop(1, rgbs + ',.14)');
    ctx.fillStyle = g; ctx.fillRect(x0, 0, RT.zone, H);
    ctx.save(); ctx.setLineDash([46, 30]); ctx.strokeStyle = rgbs + ',.9)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(tm ? W - RT.zone : RT.zone, 0); ctx.lineTo(tm ? W - RT.zone : RT.zone, H); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.setLineDash([70, 50]); ctx.strokeStyle = 'rgba(250,246,232,.75)'; ctx.lineWidth = 6; // chalk line across the middle
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = 'rgba(250,246,232,.92)'; ctx.lineWidth = 7; ctx.strokeRect(0, 0, W, H); // white tape line along the edge
  for (const tm of [0, 1]) { // packed earth under the bases
    const ang = tm ? Math.PI : 0, ca = Math.cos(ang), sa = Math.sin(ang), ox = tm ? W : 0, oy = H / 2;
    const w = (lx, ly) => [ox + (lx * ca - ly * sa) * Q, oy + (lx * sa + ly * ca) * Q];
    const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = w(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); };
    ctx.fillStyle = 'rgba(70,46,22,.34)'; path([[22, -HL], [22, HL], [-BACK, HL], [-BACK, -HL]]); ctx.fill();
    ctx.fillStyle = 'rgba(70,46,22,.24)'; path([[22, -14], [130, -14], [130, 14], [22, 14]]); ctx.fill();
    if (!OLDW) yardGround(ctx, w, { HL, BACK, tm }); // tracks, stains, gravel and paths of the yard
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Gradient behind everything (only seen at the edges of the picture): pale blue above, hazy sand at the horizon. */
export function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#79a9d4'); gr.addColorStop(0.55, '#d4dfe0'); gr.addColorStop(1, '#ecd2a0');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---- fine ground detail: a tiling grey texture (mean 0.5) that is laid over any ground in the shader, in world space, at two scales, and
// fades out with distance. It brings back the small structure the big baked texture cannot hold: grain, tiny pebbles, soft bumps.
export const DETAIL = { on: { value: 0 }, tone: { value: new THREE.Vector4().fromArray(groundTone()) } }; // tone: the colour of the sand (scene-tone.js)
let detailTex = null;
function makeDetail() {
  const N = 512, rnd = seeded(91), img = new Float32Array(N * N);
  const lattice = (p) => { const g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) g[i] = rnd(); return (x, y) => { const fx = (x / N) * p, fy = (y / N) * p, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), at = (a, b) => g[(b % p) * p + (a % p)]; return (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy; }; };
  const oct = [[24, 0.2], [48, 0.28], [96, 0.26], [192, 0.2]].map(([p, a]) => [lattice(p), a]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [f, a] of oct) v += (f(x, y) - 0.5) * a; img[y * N + x] = 0.5 + v * 0.9 + (rnd() - 0.5) * 0.16; }
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), id = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, img[i] * 255)); id.data[i * 4] = v; id.data[i * 4 + 1] = v * 0.985; id.data[i * 4 + 2] = v * 0.96; id.data[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0);
  const wrap = (fn) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) fn(dx, dy); };
  for (let i = 0; i < 260; i++) { const x = rnd() * N, y = rnd() * N, r = 0.7 + rnd() * rnd() * 2.2; // pebbles: a dark rim to the lower right, a light top left
    wrap((dx, dy) => { g.fillStyle = 'rgba(40,40,40,.32)'; g.beginPath(); g.ellipse(x + dx + r * 0.35, y + dy + r * 0.35, r, r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(176,176,176,.4)'; g.beginPath(); g.ellipse(x + dx, y + dy, r * 0.9, r * 0.72, 0, 0, 7); g.fill(); }); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** Lay the detail over a material (chained after anything already hooked in, e.g. the tint). s1/s2: tiles per world unit; d1/d2: distance where each layer is gone. */
export function detailize(m, s1 = 0.5, s2 = 2.2, d1 = 60, d2 = 16, amt = 0.7) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    detailTex = detailTex || makeDetail();
    sh.uniforms.tDet = { value: detailTex }; sh.uniforms.uTone = DETAIL.tone; sh.uniforms.uDetOn = DETAIL.on; sh.uniforms.uDetS = { value: new THREE.Vector4(s1, s2, d1, d2) }; sh.uniforms.uDetAmt = { value: amt };
    sh.vertexShader = 'varying vec3 vDW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n #ifdef USE_INSTANCING\n vDW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n vDW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    sh.fragmentShader = 'uniform vec4 uTone; uniform sampler2D tDet; uniform float uDetOn; uniform vec4 uDetS; uniform float uDetAmt; varying vec3 vDW;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float dd = length(vViewPosition);
        vec3 da = texture2D(tDet, vDW.xz * uDetS.x).rgb, db = texture2D(tDet, vDW.xz * uDetS.y + 0.37).rgb;
        float fa = (1.0 - smoothstep(uDetS.z * 0.4, uDetS.z, dd)) * uDetOn * uDetAmt, fb = (1.0 - smoothstep(uDetS.w * 0.4, uDetS.w, dd)) * uDetOn * uDetAmt;
        diffuseColor.rgb *= mix(vec3(1.0), da * 2.2, fa) * mix(vec3(1.0), db * 2.2, fb); }`).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, uTone.w);\n { vec3 tx = diffuseColor.rgb / vec3(0.584, 0.434, 0.242); diffuseColor.rgb *= 1.0 + (uTone.xyz - 1.0) * min(vec3(1.0), 2.0 / (1.0 + tx * tx)); }'); // scene-tone.js gain(): the same sum
  };
  m.customProgramCacheKey = () => key + 'det';
  m.needsUpdate = true;
  return m;
}

export function sandTile() { // sand texture of the wide plain, repeated: grain, soft patches and a few ripples, edges drawn shifted so the tiles meet
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), rnd = seeded(5), R = (a, b) => a + rnd() * (b - a);
  g.fillStyle = '#c9b087'; g.fillRect(0, 0, 512, 512);
  const wrap = (fn) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) fn(dx, dy); };
  for (let i = 0; i < 260; i++) { const x = rnd() * 512, y = rnd() * 512, r = R(6, 40), col = rnd() < 0.5 ? 'rgba(238,224,190,.045)' : 'rgba(138,112,76,.045)';
    wrap((dx, dy) => { g.fillStyle = col; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }); }
  for (let i = 0; i < 3500; i++) { const x = rnd() * 512, y = rnd() * 512; g.fillStyle = rnd() < 0.5 ? 'rgba(250,240,214,.10)' : 'rgba(96,76,48,.10)'; g.fillRect(x, y, 1 + rnd() * 1.2, 1 + rnd() * 1.2); } // grain
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** Everything around the field. field: berm, barbed wire fence (fixed to the field); env: the sand plain with rocks and dunes. */
/** Scenery that never moves: one mesh per material instead of hundreds. */
export function mergeStill(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || o.children.length || !o.visible) return;
    const g = o.geometry, key = o.material.uuid + o.castShadow + o.receiveShadow + Object.keys(g.attributes).sort() + !!g.index;
    (by.get(key) || by.set(key, []).get(key)).push(o);
  });
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const geo = mergeGeometries(list.map((o) => o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))), false);
    if (!geo) continue;
    const m = new THREE.Mesh(geo, list[0].material);
    m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.matrixAutoUpdate = false;
    root.add(m);
    for (const o of list) o.removeFromParent();
  }
}

export function buildDesert(k) {
  const { outline, loft, HX, HZ } = k;
  const field = new THREE.Group(), env = new THREE.Group(), rnd = seeded(404);
  const deko = new THREE.Group(); // scenery nothing in the game touches: hidden in performance mode
  const sand = new THREE.MeshLambertMaterial({ color: 0xc9a468 });
  const dirt = detailize(new THREE.MeshLambertMaterial({ color: 0xa28b62 }), 0.5, 2.2, 60, 16, 0.5);
  const PY = -0.14; // height of the plain under the field
  // the plain: a huge disc below the field, fading into the haze
  const tile = sandTile(); tile.repeat.set(70, 70);
  const plain = new THREE.Mesh(plainGeometry(THREE, outline(0.992)), detailize(new THREE.MeshLambertMaterial({ map: tile }), 0.12, 0.45, 90, 22, 0.35));
  plain.rotation.x = -Math.PI / 2; plain.position.y = PY; plain.receiveShadow = true; env.add(plain);
  const plainMap = plain.material.map, plainCol = new THREE.Color(0xc9b087); // performance mode: the plain is one flat colour (the average of the sand tile), no texture is sampled
  { const c = plainMap.image, g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let r = 0, gg = 0, b = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } plainCol.setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace); }
  let plainFlat = false;
  const hill = landHeight(HX, HZ, 23); // the hills round the field (land-relief.js)
  const outs = OLDW ? null : buildOutskirts(k, PY, hill); // dunes, stone fields and plants outside the fence, and the sky dome
  if (outs) { deko.add(outs.group); env.add(buildSky()); }
  const life = OLDW ? null : buildLife(HX, HZ, PY); // cloud shadows, birds, dust whirls, sand running low
  if (life) deko.add(life.group);
  const gear = OLDW ? null : buildYardDeco(k);
  if (gear) field.add(gear); // the loose gear of both yards
  // low earth bank around the field (the berm)
  const berm = new THREE.Mesh(loft(outline(1, 14), [{ y: PY, s: 1.02 }, { y: 0.03, s: 1.006 }, { y: 0.07, s: 1.0 }], 0.01, 11), dirt);
  berm.castShadow = true; berm.receiveShadow = true; field.add(berm);
  // barbed wire fence: low posts every ~1.2 units, three strands, barbs in pairs along the strands
  const curve = new THREE.CatmullRomCurve3(outline(1.025, 10).map(([x, z]) => new THREE.Vector3(x, 0.05, z)), true);
  const N = 230, POST = 0.36, STR = [0.1, 0.2, 0.3], len = curve.getLength();
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, POST, 0.09), new THREE.MeshLambertMaterial({ color: 0x6b5c46 }), N);
  posts.castShadow = true;
  const wireMat = new THREE.MeshLambertMaterial({ color: 0x4d4d4a });
  const wires = STR.map(() => new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 0.03), wireMat, N));
  const nBarb = Math.ceil(len / 0.3) * STR.length;
  const barbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.025, 0.025), wireMat, nBarb);
  const P = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < N; i++) P.push(curve.getPointAt(i / N));
  for (let i = 0; i < N; i++) {
    const a = P[i], b = P[(i + 1) % N];
    q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.1, rnd() * 6.28, (rnd() - 0.5) * 0.1));
    m4.compose(v.set(a.x, a.y + POST / 2 - 0.05, a.z), q, sc); posts.setMatrixAt(i, m4);
    const d = a.distanceTo(b), ang = Math.atan2(-(b.z - a.z), b.x - a.x);
    q.setFromEuler(new THREE.Euler(0, ang, 0));
    STR.forEach((y, j) => { m4.compose(v.set((a.x + b.x) / 2, a.y + y - 0.05 - Math.sin(i * 1.7 + j) * 0.01, (a.z + b.z) / 2), q, sc.set(d, 1, 1)); wires[j].setMatrixAt(i, m4); });
    sc.set(1, 1, 1);
  }
  let nb = 0;
  for (let j = 0; j < STR.length; j++) for (let u = 0.15 + rnd() * 0.1; u < len && nb < nBarb; u += 0.3) {
    const p = curve.getPointAt(u / len);
    q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 6.28, rnd() * 3));
    m4.compose(v.set(p.x, p.y + STR[j] - 0.05, p.z), q, sc); barbs.setMatrixAt(nb++, m4);
  }
  barbs.count = nb;
  if (/[?&]fence=1/.test(typeof location !== 'undefined' ? location.search : '') || OLDW) field.add(posts, ...wires, barbs); // the barbed-wire fence: only with ?fence=1 (Bene 23.12.2026: the border is natural now, see TRANSITION in world-desert.js)
  // rocks around the field, dunes further out
  const rockGeo = new THREE.IcosahedronGeometry(1, 0), rockMat = new THREE.MeshLambertMaterial({ color: 0x8a7a64, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 90);
  const inField = (x, z) => Math.abs(x) < HX * 1.1 && Math.abs(z) < HZ * 1.25;
  for (let i = 0, n = 0; n < 90 && i < 2000; i++) {
    const a = rnd() * 6.283, r = 40 + rnd() * rnd() * 420, x = Math.cos(a) * r * 1.6, z = Math.sin(a) * r;
    if (inField(x, z)) continue;
    const s = 0.09 + rnd() * rnd() * 0.75;
    q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); m4.compose(v.set(x, PY + s * 0.2 + hill(x, z), z), q, sc.set(s * 1.3, s * 0.7, s)); sc.set(1, 1, 1);
    rocks.setMatrixAt(n, m4); rocks.setColorAt(n, new THREE.Color().setHSL(0.09 + rnd() * 0.03, 0.16 + rnd() * 0.1, 0.3 + rnd() * 0.16)); n++;
  }
  rocks.castShadow = true; deko.add(rocks);
  const duneMat = detailize(new THREE.MeshLambertMaterial({ color: 0xd0bb92 }), 0.12, 0.6, 200, 60, 0.3);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + rnd() * 0.3, r = 180 + rnd() * 500;
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), duneMat);
    d.scale.set(60 + rnd() * 110, 8 + rnd() * 14, 40 + rnd() * 70); d.position.set(Math.cos(a) * r * 1.5, PY, Math.sin(a) * r); d.rotation.y = rnd() * 3;
    if (SPHERE_DUNES) env.add(d); // off since 21.12. (Ben: no dune waves round the map)
  }
  // ---- scenery: far mesas in the haze, dry bushes, dead trees, props along the fence, dust drifting over the field
  // far rock formations: weathered crags with ledges, a waist and banded strata, boulders and a spire at their feet
  const cragMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); cragMat.userData.horizon = true; // not drawn where the land runs out into the grid (sim-edge.js)
  const STRATA = ['#a9744a', '#b98a5a', '#c79a68', '#8f6440', '#d2ad78', '#9d7048'];
  const nz = (x, y, z) => Math.sin(x * 1.7 + y * 0.9) * Math.cos(z * 1.3 - y * 1.1) * 0.5 + Math.sin(x * 3.9 + z * 3.1 + y * 2.3) * 0.25 + Math.sin(y * 5.3 + x * 2.1) * 0.15;
  const crag = (rx, h, rz, top, seed) => {
    const g = new THREE.CylinderGeometry(top, 1, 1, 11, 9, false), p = g.attributes.position, col = new Float32Array(p.count * 3), c3 = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = y + 0.5, n = nz(x * 3 + seed, y * 3, z * 3 + seed);
      const prof = 1 + 0.2 * Math.sin(t * 8 + seed) - 0.18 * t * t, rad = prof * (1 + n * 0.3);
      p.setXYZ(i, x * rad * rx, (y + n * 0.05 + 0.5) * h - h * 0.05, z * rad * rz);
      c3.set(STRATA[Math.abs(Math.floor(t * 7 + n * 1.6 + seed)) % STRATA.length]).multiplyScalar(0.8 + t * 0.3 + n * 0.1);
      col[i * 3] = c3.r; col[i * 3 + 1] = c3.g; col[i * 3 + 2] = c3.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Mesh(g, cragMat);
  };
  const far = HX > 90, ringX = far ? (HX + 120) / 105 : 1.3, ringZ = far ? (HZ + 100) / 105 : 1; // round the long field of Classic Alternativ the ring stands further out, so that no rock reaches into it (Bene 26.12.2026)
  for (let i = 0; i < 18; i++) { // formations in a wide ring: the haze softens them
    const a = (i / 18) * 6.283 + rnd() * 0.25, r = 105 + rnd() * 60, g = new THREE.Group();
    const big = 16 + rnd() * 22, hh = 12 + rnd() * 20;
    g.add(crag(big, hh, big * (0.6 + rnd() * 0.5), 0.45 + rnd() * 0.3, rnd() * 6));
    for (let j = 0, n = 3 + Math.floor(rnd() * 4); j < n; j++) { const b = crag(3 + rnd() * 7, 2 + rnd() * 7, 3 + rnd() * 6, 0.5 + rnd() * 0.3, rnd() * 6), aa = rnd() * 6.283, dd = big * (0.9 + rnd() * 0.7); b.position.set(Math.cos(aa) * dd, 0, Math.sin(aa) * dd * 0.8); b.rotation.y = rnd() * 6; g.add(b); }
    if (rnd() < 0.6) { const sp = crag(2.5 + rnd() * 2, hh * (0.9 + rnd() * 0.7), 2.5 + rnd() * 2, 0.3, rnd() * 6); sp.position.set(big * 0.9, 0, -big * 0.4); g.add(sp); } // a spire
    g.position.set(Math.cos(a) * r * ringX, PY - 0.5, Math.sin(a) * r * ringZ); g.rotation.y = rnd() * 6.283; g.traverse((o) => { o.castShadow = true; }); deko.add(g);
  }
  const bushGeo = new THREE.IcosahedronGeometry(1, 0), bushes = new THREE.InstancedMesh(bushGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), 90);
  for (let i = 0, n = 0; n < 90 && i < 3000; i++) { // dry shrubs
    const a = rnd() * 6.283, r = 22 + rnd() * rnd() * 130, x = Math.cos(a) * r * 1.5, z = Math.sin(a) * r;
    if (inField(x, z)) continue;
    const s = 0.07 + rnd() * 0.11;
    q.setFromEuler(new THREE.Euler(0, rnd() * 6, 0)); m4.compose(v.set(x, PY + s * 0.35 + hill(x, z), z), q, sc.set(s * 1.3, s * 0.7, s)); sc.set(1, 1, 1);
    bushes.setMatrixAt(n, m4); bushes.setColorAt(n, new THREE.Color().setHSL(0.14 + rnd() * 0.05, 0.28 + rnd() * 0.12, 0.26 + rnd() * 0.12)); n++;
  }
  bushes.castShadow = true; deko.add(bushes);
  const wood = new THREE.MeshLambertMaterial({ color: 0x6a5842, flatShading: true });
  for (let i = 0, n = 0; n < 12 && i < 400; i++) { // dead trees: a trunk with a few bare branches
    const a = rnd() * 6.283, r = 26 + rnd() * 90, x = Math.cos(a) * r * 1.5, z = Math.sin(a) * r;
    if (inField(x, z)) continue;
    n++;
    const t = new THREE.Group(), th = 0.7 + rnd() * 0.6;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, th, 5), wood); trunk.position.y = th / 2; t.add(trunk);
    for (let b = 0, nb = 3 + Math.floor(rnd() * 3); b < nb; b++) {
      const bl = 0.25 + rnd() * 0.35, br = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.035, bl, 4), wood);
      br.position.set(Math.cos(b * 2.2) * bl * 0.3, th * (0.55 + rnd() * 0.4), Math.sin(b * 2.2) * bl * 0.3); br.rotation.set(Math.sin(b * 2.2) * 0.9, 0, -Math.cos(b * 2.2) * 0.9); t.add(br);
    }
    t.position.set(x, PY + hill(x, z) - 0.03, z); t.rotation.y = rnd() * 6; t.traverse((o) => { o.castShadow = true; }); deko.add(t);
  }
  // props along the fence: barrels, crates, tyres, sandbag heaps, a few burnt-out wrecks
  const prop = (geo, mat2, count, fn) => { const m = new THREE.InstancedMesh(geo, mat2, count); for (let i = 0; i < count; i++) { fn(i); m.setMatrixAt(i, m4); } m.castShadow = m.receiveShadow = true; deko.add(m); return m; };
  const spot = () => { // a place outside the fence: [x, z, tangent angle]
    const u = rnd(), p = curve.getPointAt(u), t = curve.getTangentAt(u);
    let nx = t.z, nz = -t.x; if (nx * p.x + nz * p.z < 0) { nx = -nx; nz = -nz; }
    const off = 0.5 + rnd() * 1.2; return [p.x + nx * off, p.z + nz * off, Math.atan2(-t.z, t.x)];
  };
  const bar = prop(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), 44, (i) => { const [x, z] = spot(); q.setFromEuler(new THREE.Euler(i % 7 === 0 ? 1.5 : 0, rnd() * 6, 0)); m4.compose(v.set(x, PY + (i % 7 === 0 ? 0.075 : 0.1), z), q, sc.set(1, 1, 1)); });
  for (let i = 0; i < 44; i++) bar.setColorAt(i, new THREE.Color([0x8a5a3a, 0x4d5a3a, 0x6b6f72, 0x9a7a3a][i % 4]));
  prop(new THREE.BoxGeometry(0.2, 0.15, 0.2), new THREE.MeshLambertMaterial({ color: 0x8a7650 }), 26, (i) => { const [x, z, an] = spot(); q.setFromEuler(new THREE.Euler(0, an + rnd(), 0)); m4.compose(v.set(x, PY + 0.075 + (i % 4 === 0 ? 0.15 : 0), z), q, sc.set(1, 1, 1)); });
  prop(new THREE.TorusGeometry(0.08, 0.035, 6, 12), new THREE.MeshLambertMaterial({ color: 0x2b2a28 }), 30, (i) => { const [x, z] = spot(); q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, rnd())); m4.compose(v.set(x, PY + 0.035 + (i % 3 === 0 ? 0.07 : 0), z), q, sc.set(1, 1, 1)); });
  prop(new THREE.SphereGeometry(0.16, 8, 5), new THREE.MeshLambertMaterial({ color: 0xb9a679 }), 40, () => { const [x, z, an] = spot(); q.setFromEuler(new THREE.Euler(0, an, 0)); m4.compose(v.set(x, PY + 0.04, z), q, sc.set(1.1, 0.45, 0.55)); });
  const wreckMat = new THREE.MeshLambertMaterial({ color: 0x3a342d, flatShading: true }), rustMat = new THREE.MeshLambertMaterial({ color: 0x6b4a30, flatShading: true });
  for (let i = 0; i < 5; i++) { // wrecks: hull, tilted turret, a bent gun, rust patches
    const [x, z, an] = spot(), w = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.2), wreckMat); hull.position.y = 0.35; w.add(hull);
    const tur = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 0.9), rustMat); tur.position.set(-0.2, 0.75, 0.1); tur.rotation.set(0.15, 0.2, 0.12); w.add(tur);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), wreckMat); gun.position.set(0.9, 0.82, 0.1); gun.rotation.set(0.1, 0.2, Math.PI / 2 - 0.3); w.add(gun);
    w.position.set(x, PY, z); w.scale.setScalar(0.55); w.rotation.y = an + rnd() * 1.5; w.traverse((o) => { o.castShadow = true; }); env.add(w);
  }
  // dust drifting across the field: a few hundred soft motes
  const NDU = 280, dpos = new Float32Array(NDU * 3), dseed = [];
  for (let i = 0; i < NDU; i++) { dpos[i * 3] = (rnd() * 2 - 1) * HX * 1.5; dpos[i * 3 + 1] = 0.3 + rnd() * 4; dpos[i * 3 + 2] = (rnd() * 2 - 1) * HZ * 1.5; dseed.push(rnd() * 6.28); }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const g = dc.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xf0dfba, size: 0.45, map: new THREE.CanvasTexture(dc), transparent: true, opacity: 0.16, depthWrite: false }));
  const dustC = dust.material.color.clone(); dust.onBeforeRender = () => { const a = DAY_AIR.value; dust.material.color.setRGB(dustC.r * a.x * a.x, dustC.g * a.y * a.y, dustC.b * a.z * a.z); }; // the motes darken with the evening
  dust.frustumCulled = false; deko.add(dust);
  let lastT = 0;
  const update = (t) => {
    deko.visible = !PERF.on;
    if (plainFlat !== PERF.on) { plainFlat = PERF.on; plain.material.map = plainFlat ? null : plainMap; plain.material.color.set(plainFlat ? plainCol : 0xffffff); plain.material.needsUpdate = true; }
    if (gear) gear.visible = !PERF.on;
    if (PERF.on) return;
    if (life) life.update(t);
    const dt = Math.min(0.1, t - (lastT || t)); lastT = t;
    for (let i = 0; i < NDU; i++) {
      dpos[i * 3] += (1.1 + Math.sin(t * 0.3 + dseed[i]) * 0.4) * dt; // a steady breeze with gusts
      dpos[i * 3 + 2] += Math.sin(t * 0.5 + dseed[i] * 3) * 0.25 * dt;
      dpos[i * 3 + 1] += Math.sin(t * 0.7 + dseed[i]) * 0.1 * dt;
      if (dpos[i * 3] > HX * 1.5) dpos[i * 3] = -HX * 1.5;
    }
    dgeo.attributes.position.needsUpdate = true;
  };
  mergeStill(env); mergeStill(deko); deko.add(reliefMesh(hill, HX, HZ, PY, detailize(new THREE.MeshLambertMaterial({ map: tile }), 0.12, 0.45, 90, 22, 0.35), { a: 0xc9a06c, b: 0x8a6442, dry: 0xc2a271 })); env.add(deko);
  field.visible = env.visible = false;
  return { field, env, update };
}
