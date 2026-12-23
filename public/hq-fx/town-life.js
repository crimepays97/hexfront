// hq-fx/town-life.js - point 15 the living town (docs/packages/aaa-grafik.md).
// Small motion in the town while nobody fights there. The AI chose four of the ideas (the town already has smoke from its chimneys and
// sways its washing and awnings in the wind, so those are not done again):
//   1. washing on lines across the lanes between two houses: a rope with a sag, shirts, towels, sheets and trousers that swing in the wind
//   2. pigeons that sit on the roofs, turn their heads, now and then change roof, and fly up and away when a shot or explosion comes near
//   3. paper and leaves that tumble along the ground with the wind and hop in the gusts
//   4. wisps of sand that blow along the lanes
// Draw calls: 3 (one for rope + washing + paper, one for the pigeons, one for the sand), fixed ceilings (LINES, MAXA, MAXG, NSAND).
// Where things are comes from the data of the town (the houses of st.city, the same list the rules use), chance is only a hash (nothing
// uses Math.random); the wind is WIND of world-plants.js (read only). Looks only: nothing here is read by the simulation, nothing is written
// to the game. A house that has fallen carries nothing any more (its washing is gone, its pigeons fly off). Under the war fog (st.fogAt, the
// same field that hides units) every single piece fades out (a dithered fade, like units): nothing is drawn where the player may not look,
// and nothing here reacts to a shot or an explosion in the fog.
import { register } from './index.js';
import { MAP } from '../map-theme.js';
import { WIND } from '../world-plants.js';
import { houseTop } from '../city.js';
import { RT } from '../rt.js';

const hash = (n) => { let h = (n ^ 0x9e3779b9) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LINES = 36, PER_LINE = 5, NPAPER = 16, NSAND = 24, MAXG = 54, NSLOT = 3;
const MAXA = LINES * (1 + PER_LINE) + NPAPER; // instances of the first draw call: ropes, washing, paper
const PAPER0 = LINES * (1 + PER_LINE);
const CELL = 24;
// washing: [width, height] in field units (a soldier is 35 high: a shirt about 0.6 m wide)
const CLOTH = [[13, 17], [13, 17], [10, 19], [24, 30], [11, 23], [14, 16]];
const COLORS = ['#f2ede0', '#c8553d', '#2f78b0', '#e2b43a', '#f2ede0', '#4f9a6c', '#b3413a', '#2f8a8f', '#f2ede0', '#d8a15a'];
const PERCH_DZ = 8; // the pigeons sit on the parapet of the roof (the parapets are about 7 high)
const FLY_SPEED = 190, SIT_HEAD = 0.6;

// ---------------------------------------------------------------------------------------------------------------- shaders
const COMMON_VERT = `uniform float uT; uniform vec2 uWD; uniform float uG; varying vec3 vInst; varying float vVis;`;
const A_ATTR = `attribute vec3 aA; attribute vec4 aB; attribute vec4 aC; attribute vec3 aCol;`;
const A_NORMAL = /* glsl */ `
vec3 objectNormal; vec3 hqPos;
{
  float u = position.x + 0.5, v = 0.5 - position.y;
  float kind = aC.x, ph = aC.y;
  vec3 ax = vec3(aB.x, 0.0, aB.y), nz = vec3(-aB.y, 0.0, aB.x);
  vInst = aCol; vVis = aC.w;
  if (kind < 0.5) {            // rope: a thin strip that sags in the middle
    hqPos = aA + ax * (u * aB.z) - vec3(0.0, 4.0 * aC.z * u * (1.0 - u) + v * aB.w, 0.0);
    objectNormal = nz;
  } else if (kind < 1.5) {     // washing: hangs from the rope, swings across the lane with the wind, ripples along its width
    float g = 0.3 + 0.7 * uG;
    float sw = sin(uT * 1.7 + ph + aA.x * 0.3) * 0.6 + sin(uT * 3.3 + ph * 1.7) * 0.4;
    float push = dot(uWD, vec2(nz.x, nz.z));
    float off = aC.z * g * v * v * (push * 0.8 + sw * 0.55);
    float rip = sin(u * 7.0 + uT * (1.6 + 4.0 * g) + ph) * 0.07 * aB.z * v * g;
    hqPos = aA + ax * ((u - 0.5) * aB.z) - vec3(0.0, v * aB.w, 0.0) + nz * (off + rip);
    hqPos.y += abs(off) * 0.3 * v;
    objectNormal = normalize(nz + vec3(0.0, 0.25 * sign(off) * min(abs(off) / max(aB.w, 0.001), 1.0), 0.0));
  } else {                     // paper and leaves: a small sheet tumbling about a slanted axis
    float a = uT * (2.2 + ph * 3.0) + ph * 17.0;
    vec3 k = normalize(vec3(sin(ph * 11.0), 0.6 + 0.4 * cos(ph * 5.0), cos(ph * 7.0)));
    float cs = cos(a), sn = sin(a);
    vec3 p = vec3(position.x * aB.z, position.y * aB.w, 0.0);
    hqPos = aA + p * cs + cross(k, p) * sn + k * dot(k, p) * (1.0 - cs);
    vec3 n0 = vec3(0.0, 0.0, 1.0);
    objectNormal = n0 * cs + cross(k, n0) * sn + k * dot(k, n0) * (1.0 - cs);
  }
}`;
const G_ATTR = `attribute vec4 aP; attribute vec4 aS; attribute vec4 aV; attribute float aPart; attribute vec3 aVC; uniform float uS;`;
const G_NORMAL = /* glsl */ `
vec3 objectNormal; vec3 hqPos;
{
  vec3 lp = position, ln = normal; float fly = aS.x, part = aPart;
  if (part > 0.5 && part < 2.5) {       // a wing: hinged on the shoulder, folded against the body when sitting, beating when flying
    float side = part < 1.5 ? -1.0 : 1.0;
    vec3 piv = vec3(0.0, 0.1, side * 0.14);
    vec3 q = lp - piv; float zz = q.z * side, nzz = ln.z * side;
    float th = mix(1.45, 0.15 - 0.9 * sin(aS.y), fly);
    zz *= mix(0.55, 1.0, fly);
    float c = cos(th), s = sin(th);
    float y2 = q.y * c - zz * s, z2 = zz * c + q.y * s;
    float ny = ln.y * c - nzz * s, nz2 = nzz * c + ln.y * s;
    lp = piv + vec3(q.x, y2, z2 * side); ln = vec3(ln.x, ny, nz2 * side);
  } else if (part > 2.5) {              // the head pecks while the bird sits
    float peck = max(0.0, sin(uT * 2.3 + aS.w) * sin(uT * 5.3 + aS.w * 3.0));
    lp.x += (1.0 - fly) * 0.07 * peck; lp.y -= (1.0 - fly) * 0.05 * peck;
  }
  float cp = cos(aS.z), sp = sin(aS.z);                                // nose up / down
  lp = vec3(lp.x * cp - lp.y * sp, lp.x * sp + lp.y * cp, lp.z); ln = vec3(ln.x * cp - ln.y * sp, ln.x * sp + ln.y * cp, ln.z);
  float cy = cos(aP.w), sy = sin(aP.w);                                // heading
  lp = vec3(lp.x * cy - lp.z * sy, lp.y, lp.x * sy + lp.z * cy); ln = vec3(ln.x * cy - ln.z * sy, ln.y, ln.x * sy + ln.z * cy);
  hqPos = aP.xyz + lp * uS; objectNormal = ln;
  vInst = aV.rgb * aVC; vVis = aV.a;
}`;
const FRAG_DITHER = `float hqDth = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (vVis < hqDth) discard;`;

/** The ambient occlusion pass draws the whole scene again with its own material (override material): instanced pieces with their own attributes would be drawn as one 100 x 100 unit sheet in the middle of the field. So during such a pass they draw nothing: instanceCount is set in onBeforeRender (the count of the frame is kept in userData.n). */
function guard(mesh) { mesh.userData.n = 0; mesh.onBeforeRender = (r, scene) => { mesh.geometry.instanceCount = scene.overrideMaterial ? 0 : mesh.userData.n; }; }

/** A Lambert material (so it is lit by the sun, the pooled lights and receives the shadows of the town like the houses) whose vertices are moved in the shader. */
function lambert(T, name, attr, normalChunk, side) {
  const m = new T.MeshLambertMaterial({ side: side || T.DoubleSide });
  m.customProgramCacheKey = () => name;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = WIND.t; sh.uniforms.uWD = { value: m.userData.wd }; sh.uniforms.uG = WIND.gust; if (m.userData.uS) sh.uniforms.uS = m.userData.uS;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON_VERT + '\n' + attr)
      .replace('#include <beginnormal_vertex>', normalChunk).replace('#include <begin_vertex>', 'vec3 transformed = hqPos;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vInst; varying float vVis;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FRAG_DITHER)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vInst;');
  };
  return m;
}

const SAND_VERT = /* glsl */ `
attribute vec4 aP; attribute vec4 aQ; varying vec2 vUv; varying vec4 vQ;
void main(){ vUv = uv; vQ = aQ;
  vec3 dir = vec3(cos(aP.w), 0.0, sin(aP.w)), pr = vec3(-dir.z, 0.0, dir.x);
  vec3 wp = aP.xyz + dir * position.x * aQ.x + pr * position.y * aQ.y;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(wp, 1.0); }`;
const SAND_FRAG = /* glsl */ `
uniform float uT; uniform vec3 uCol; varying vec2 vUv; varying vec4 vQ;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float e = max((1.0 - p.x * p.x) * (1.0 - p.y * p.y), 0.0);
  float n = vn(vec2(p.x * 2.2 - uT * 0.9 + vQ.z * 41.0, p.y * 6.0 + vQ.z * 13.0)) * 0.65 + vn(vec2(p.x * 5.0 - uT * 1.7, p.y * 14.0 + vQ.z * 7.0)) * 0.35;
  float a = e * e * (0.25 + 1.0 * n) * vQ.w;
  gl_FragColor = vec4(uCol, clamp(a, 0.0, 0.6));
}`;

// ---------------------------------------------------------------------------------------------------------------- pigeon geometry
function pigeonGeometry(T, scaleW) {
  const pos = [], nor = [], part = [], col = [];
  const C = (hex) => new T.Color(hex);
  const tris = [];
  const add = (a, b, c, p, color) => tris.push({ a, b, c, p, color });
  const grey = C('#98a1ad'), dark = C('#6a717b'), light = C('#c4cad2'), neck = C('#5f8478'), beak = C('#e6dccb'), wing = C('#7b838f'), tail = C('#555b64'), bar = C('#3b4048');
  // body: four rings of six points, closed at the tail and joined to the neck
  const ring = (x, ry, rz, yc) => { const r = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; r.push([x, yc + Math.sin(a) * ry, Math.cos(a) * rz]); } return r; };
  const R = [ring(-0.3, 0.07, 0.08, 0.02), ring(-0.12, 0.15, 0.18, 0.04), ring(0.1, 0.16, 0.19, 0.05), ring(0.26, 0.11, 0.12, 0.1)];
  for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) {
    const a = R[i][k], b = R[i][(k + 1) % 6], c = R[i + 1][(k + 1) % 6], d = R[i + 1][k], belly = k >= 3 && k <= 5 ? light : (i === 0 ? grey : (k === 0 || k === 1 ? grey : grey));
    add(a, b, c, 0, belly); add(a, c, d, 0, belly);
  }
  const t0 = [-0.36, 0.02, 0], n0 = [0.3, 0.1, 0];
  for (let k = 0; k < 6; k++) { add(R[0][(k + 1) % 6], R[0][k], t0, 0, tail); add(R[3][k], R[3][(k + 1) % 6], n0, 0, neck); }
  // tail: a flat fan
  add([-0.3, 0.05, 0], [-0.62, 0.03, -0.1], [-0.62, 0.03, 0.1], 0, tail); add([-0.3, 0.05, 0], [-0.62, 0.03, 0.1], [-0.62, 0.03, -0.1], 0, tail);
  // head: a small diamond on the neck, and a beak
  const h = [0.36, 0.16, 0], hr = 0.075;
  const hv = [[h[0] + hr, h[1], 0], [h[0] - hr * 0.8, h[1], 0], [h[0], h[1] + hr, 0], [h[0], h[1] - hr, 0], [h[0], h[1], hr], [h[0], h[1], -hr]];
  for (const [i, j, k] of [[0, 2, 4], [0, 5, 2], [0, 4, 3], [0, 3, 5], [1, 4, 2], [1, 2, 5], [1, 3, 4], [1, 5, 3]]) add(hv[i], hv[j], hv[k], 3, neck);
  add([0.43, 0.16, 0.03], [0.43, 0.16, -0.03], [0.52, 0.14, 0], 3, beak); add([0.43, 0.15, 0.03], [0.52, 0.14, 0], [0.43, 0.14, -0.03], 3, beak);
  // wings: a fan in the plane of the wing, built round the shoulder (part 1 left, part 2 right)
  for (const side of [-1, 1]) {
    const P = (x, z) => [x, 0.1, side * (0.14 + z)];
    const A = P(0.1, 0), B = P(-0.16, 0), Cc = P(-0.3, 0.42), D = P(0.0, 0.5), E = P(0.15, 0.22);
    add(A, B, Cc, side < 0 ? 1 : 2, wing); add(A, Cc, D, side < 0 ? 1 : 2, wing); add(A, D, E, side < 0 ? 1 : 2, grey);
    add(P(-0.1, 0.3), Cc, P(-0.3, 0.42), side < 0 ? 1 : 2, bar);
  }
  for (const t of tris) {
    const [a, b, c] = [t.a, t.b, t.c], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    if (t.p === 0 || t.p === 3) { const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3; if (n[0] * (cx - 0.05) + n[1] * (cy - 0.06) + n[2] * cz < 0) n = n.map((x) => -x); } // body and head: normals point outwards
    for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); part.push(t.p); col.push(t.color.r, t.color.g, t.color.b); }
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('aPart', new T.Float32BufferAttribute(part, 1)); g.setAttribute('aVC', new T.Float32BufferAttribute(col, 3));
  return g;
}

// ---------------------------------------------------------------------------------------------------------------- the town
/** The lines of washing: two houses that face each other across a lane of 34 to 150 units get a rope between their walls (about a third of them). */
export function washingLines(city) {
  const H = []; city.forEach((c, i) => { if (!c.stall && !c.dead && (c.fl | 0) >= 1) H.push(i); });
  const out = [];
  for (let m = 0; m < H.length && out.length < LINES; m++) for (let n = m + 1; n < H.length && out.length < LINES; n++) {
    const ia = H[m], ib = H[n], A = city[ia], B = city[ib];
    for (let axis = 0; axis < 2 && out.length < LINES; axis++) {
      const p = axis === 0 ? 'x' : 'y', q = axis === 0 ? 'y' : 'x', hp = axis === 0 ? 'hw' : 'hh', hq = axis === 0 ? 'hh' : 'hw';
      const lo = A[p] < B[p] ? A : B, hi = lo === A ? B : A, gap = (hi[p] - hi[hp]) - (lo[p] + lo[hp]);
      const o0 = Math.max(lo[q] - lo[hq], hi[q] - hi[hq]) + 10, o1 = Math.min(lo[q] + lo[hq], hi[q] + hi[hq]) - 10;
      if (gap < 34 || gap > 150 || o1 - o0 < 10) continue;
      const h = hash(ia * 733 + ib * 131 + axis * 17); if (h > 0.42) continue;
      const at = o0 + (o1 - o0) * hash(ia * 17 + ib * 3 + axis), a0 = lo[p] + lo[hp] + 1.5, a1 = hi[p] - hi[hp] - 1.5;
      const fmin = Math.min(lo.fl, hi.fl), z = 1.15 * (2 + 58 * fmin + 1.5) + 2 + hash(ia * 5 + ib) * 3; // at the level of the roof of the lower house (hooks on the parapets): from above the washing shows in the lane
      if (z < 46) continue;
      const x0 = axis === 0 ? a0 : at, y0 = axis === 0 ? at : a0, x1 = axis === 0 ? a1 : at, y1 = axis === 0 ? at : a1;
      let free = true; // nothing between the two walls that stands as high as the rope
      for (let j = 0; j < city.length && free; j++) { if (j === ia || j === ib) continue; const c = city[j]; if (c.stall || c.dead || (c.fl | 0) < 1) continue; if (x1 + 3 > c.x - c.hw && x0 - 3 < c.x + c.hw && y1 + 3 > c.y - c.hh && y0 - 3 < c.y + c.hh ) free = false; }
      if (free) out.push({ axis, x0, y0, x1, y1, z, ia, ib, len: gap - 3, seed: ia * 977 + ib * 31 + axis });
    }
  }
  return out;
}

register('town-life', {
  skins: ['desert'],
  cost: 0.3, // ms per frame (frame delta 0.0 ms median, within noise; update() 0.05 ms CPU; 3 draw calls, ~48k triangles), node test/hq-town.mjs cost, 18.12.2026, under load of 6 parallel agents
  init(ctx) {
    const T = ctx.THREE, ws = ctx.f2w(1, 0, 0).x - ctx.f2w(0, 0, 0).x, o = ctx.f2w(0, 0, 0);
    const wd = new T.Vector2(1, 0);
    // --- first draw call: ropes, washing, paper
    const gA = new T.InstancedBufferGeometry(), base = new T.PlaneGeometry(1, 1, 6, 3);
    gA.index = base.index; gA.setAttribute('position', base.attributes.position); gA.setAttribute('normal', base.attributes.normal); gA.setAttribute('uv', base.attributes.uv);
    const aA = new T.InstancedBufferAttribute(new Float32Array(MAXA * 3), 3), aB = new T.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4),
      aC = new T.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4), aCol = new T.InstancedBufferAttribute(new Float32Array(MAXA * 3), 3);
    for (const a of [aA, aB, aC, aCol]) a.setUsage(T.DynamicDrawUsage);
    gA.setAttribute('aA', aA); gA.setAttribute('aB', aB); gA.setAttribute('aC', aC); gA.setAttribute('aCol', aCol); gA.instanceCount = 0;
    const matA = lambert(T, 'hq-town-A', A_ATTR, A_NORMAL); matA.userData.wd = wd;
    const meshA = new T.Mesh(gA, matA); guard(meshA); meshA.frustumCulled = false; meshA.receiveShadow = true; meshA.castShadow = false; meshA.name = 'hq-town-cloth'; ctx.dyn.add(meshA);
    // --- second: pigeons
    const gG = pigeonGeometry(T);
    const aP = new T.InstancedBufferAttribute(new Float32Array(MAXG * 4), 4), aS = new T.InstancedBufferAttribute(new Float32Array(MAXG * 4), 4), aV = new T.InstancedBufferAttribute(new Float32Array(MAXG * 4), 4);
    for (const a of [aP, aS, aV]) a.setUsage(T.DynamicDrawUsage);
    gG.setAttribute('aP', aP); gG.setAttribute('aS', aS); gG.setAttribute('aV', aV); gG.instanceCount = 0;
    const matG = lambert(T, 'hq-town-G', G_ATTR, G_NORMAL); matG.userData.wd = wd; matG.userData.uS = { value: 16 * ws };
    const meshG = new T.Mesh(gG, matG); guard(meshG); meshG.frustumCulled = false; meshG.receiveShadow = true; meshG.castShadow = false; meshG.name = 'hq-town-pigeons'; ctx.dyn.add(meshG);
    // --- third: sand
    const gS = new T.InstancedBufferGeometry(), sb = new T.PlaneGeometry(1, 1);
    gS.index = sb.index; gS.setAttribute('position', sb.attributes.position); gS.setAttribute('uv', sb.attributes.uv);
    const sP = new T.InstancedBufferAttribute(new Float32Array(NSAND * 4), 4), sQ = new T.InstancedBufferAttribute(new Float32Array(NSAND * 4), 4);
    sP.setUsage(T.DynamicDrawUsage); sQ.setUsage(T.DynamicDrawUsage); gS.setAttribute('aP', sP); gS.setAttribute('aQ', sQ); gS.instanceCount = 0;
    const matS = new T.ShaderMaterial({ vertexShader: SAND_VERT, fragmentShader: SAND_FRAG, transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, uniforms: { uT: WIND.t, uCol: { value: new T.Vector3(0.30, 0.24, 0.16) } /* linear sand albedo like dust.js (was 0.95/0.78/0.52: far brighter than the ground, tone-mapped to white streaks) */ } });
    const meshS = new T.Mesh(gS, matS); guard(meshS); meshS.frustumCulled = false; meshS.renderOrder = 1; meshS.name = 'hq-town-sand'; ctx.dyn.add(meshS);
    const pal = COLORS.map((h) => new T.Color(h));
    const s = { ctx, T, ws, o, wd, meshA, meshG, meshS, gA, gG, gS, matA, matG, matS, aA, aB, aC, aCol, aP, aS, aV, sP, sQ, pal,
      city: null, lines: [], nCloth: 0, perches: [], pigeons: [], paper: [], sand: [], block: null, gw: 0, gh: 0, t: 0, lastCombat: -1e9, seen: new WeakSet(),
      focus: new T.Vector3(), dir: new T.Vector3(), fx: 0, fy: 0, R: 600, haveFocus: false, gen: 0, k: ctx.ZG.getWorldScale(new T.Vector3()).x };
    window.__hqfx.town = () => ({ lines: s.lines, perches: s.perches, pigeons: s.pigeons, paper: s.paper, sand: s.sand, focus: [s.fx, s.fy, s.R], t: s.t, calls: 3 });
    return s;
  },
  update(s, f) {
    const { ctx, T, ws, o } = s, st = f.st || {}, dt = Math.min(f.dt || 0.016, 0.1);
    s.t += dt; const t = s.t;
    const fogAt = st.fogAt, vis = (x, y) => (fogAt ? 1 - sstep(0.15, 0.75, fogAt(x, y)) : 1);
    const toX = (wx) => (wx - o.x) / ws, toY = (wz) => (wz - o.z) / ws;
    s.wd.set(WIND.dir.value.x, WIND.dir.value.y);
    const gust = WIND.gust.value, wang = Math.atan2(WIND.dir.value.y, WIND.dir.value.x);
    if (st.city && st.city !== s.city) build(s, st.city);
    const city = s.city; if (!city) return;
    // --- what happens near the pigeons: shots and explosions that the player can see
    for (const e of (st.S && st.S.fx) || []) {
      if (s.seen.has(e)) continue; s.seen.add(e);
      let r = 0;
      if (e.sp) r = 250 + e.sp * 2.2; else if (e.wave) r = 300 + e.wave * 1.5; else if (e.x2 !== undefined && e.mg === undefined && !e.wave) r = 230; else if (e.mg) r = 230;
      if (!r || !(e.x > -1e5) || vis(e.x, e.y) < 0.9) continue;
      s.lastCombat = t; scare(s, e.x, e.y, r, t);
    }
    // --- washing: fade out under the fog, gone when one of its houses has fallen
    const A = s.aA.array, B = s.aB.array, C = s.aC.array;
    let ci = 0;
    for (const L of s.lines) {
      const dead = city[L.ia].dead || city[L.ib].dead, v = dead ? 0 : vis((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2);
      C[(L.rope) * 4 + 3] = v; for (const k of L.cloth) C[k * 4 + 3] = v;
    }
    s.aC.needsUpdate = true;
    // --- the pigeons
    pigeons(s, st, t, dt, gust, vis);
    // --- sand and paper blow with the wind across the part of the ground the camera looks at
    const cam = ctx.camera; cam.getWorldDirection(s.dir);
    if (s.dir.y < -0.05) {
      const tt = Math.min(-cam.position.y / s.dir.y, 80); s.focus.copy(cam.position).addScaledVector(s.dir, tt); // where the middle of the picture meets the ground, in world units
      ctx.ZG.worldToLocal(s.focus); // the town lives in the local space of ZG (f2w), which is scaled
      s.fx = toX(s.focus.x); s.fy = toY(s.focus.z); s.R = Math.min(1100, Math.max(350, (tt * 0.3) / (s.k * ws))); s.haveFocus = true;
    }
    if (s.haveFocus) drift(s, t, dt, gust, wang, vis);
    s.meshA.userData.n = PAPER0 + NPAPER; s.meshS.userData.n = NSAND;
  },
  dispose(s, ctx) {
    ctx.dyn.remove(s.meshA); ctx.dyn.remove(s.meshG); ctx.dyn.remove(s.meshS);
    for (const g of [s.gA, s.gG, s.gS]) g.dispose(); for (const m of [s.matA, s.matG, s.matS]) m.dispose();
    s.lines = []; s.pigeons = []; s.perches = []; s.city = null; s.block = null; delete window.__hqfx.town;
  },
});

/** A new town: ropes, washing, perches and pigeons, the grid of cells that the houses block. */
function build(s, city) {
  const { ctx, T, ws } = s; s.city = city;
  // blocked cells (houses and stalls, padded): where paper and sand do not go
  s.gw = Math.ceil(RT.w / CELL); s.gh = Math.ceil(RT.h / CELL); s.block = new Uint8Array(s.gw * s.gh);
  for (const c of city) { const x0 = Math.max(0, Math.floor((c.x - c.hw - 6) / CELL)), x1 = Math.min(s.gw - 1, Math.floor((c.x + c.hw + 6) / CELL)), y0 = Math.max(0, Math.floor((c.y - c.hh - 6) / CELL)), y1 = Math.min(s.gh - 1, Math.floor((c.y + c.hh + 6) / CELL)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) s.block[y * s.gw + x] = 1; }
  // washing
  const A = s.aA.array, B = s.aB.array, C = s.aC.array, K = s.aCol.array;
  s.green = MAP.id === 'terra'; // the green town: pigeons on the taller roofs, no washing across the lanes, no drifting sand
  s.lines = s.green ? [] : washingLines(city); let n = 0;
  s.lines.forEach((L, li) => {
    const dx = L.axis === 0 ? 1 : 0, dz = L.axis === 0 ? 0 : 1, len = L.len, sag = 0.02 * len + 1.5;
    L.rope = n; const w = ctx.f2w(L.x0, L.y0, L.z);
    A.set([w.x, w.y, w.z], n * 3); B.set([dx, dz, len * ws, 1.6 * ws], n * 4); C.set([0, 0, sag * ws, 1], n * 4); K.set([0.35, 0.28, 0.2], n * 3); n++;
    L.cloth = [];
    const cnt = Math.max(1, Math.min(PER_LINE, Math.floor(len / 22)));
    for (let k = 0; k < cnt; k++) {
      const h = hash(L.seed * 13 + k * 7), tt = (k + 0.5 + (hash(L.seed + k) - 0.5) * 0.4) / cnt, ct = CLOTH[Math.floor(hash(L.seed * 3 + k * 11) * CLOTH.length)];
      const wp = ctx.f2w(L.x0 + dx * len * tt, L.y0 + dz * len * tt, L.z - sag * 4 * tt * (1 - tt)), col = s.pal[Math.floor(hash(L.seed * 5 + k * 19) * s.pal.length)];
      L.cloth.push(n); A.set([wp.x, wp.y, wp.z], n * 3); B.set([dx, dz, ct[0] * ws * (0.9 + 0.2 * h), ct[1] * ws * (0.9 + 0.2 * hash(h * 1000))], n * 4);
      C.set([1, h * 6.283, (2.5 + ct[1] * 0.28) * ws, 1], n * 4); K.set([col.r, col.g, col.b], n * 3); n++;
    }
  });
  // the unused instances are shrunk to nothing
  for (; n < PAPER0; n++) { B.set([1, 0, 0, 0], n * 4); C.set([1, 0, 0, 0], n * 4); }
  s.paper = []; for (let i = 0; i < NPAPER; i++) { const k = PAPER0 + i, c = new T.Color(['#f4efe2', '#d6c79a', '#7d9a4a', '#a98a4a', '#f4efe2'][i % 5]); K.set([c.r, c.g, c.b], k * 3); s.paper.push({ x: 0, y: 0, z: 1, age: 0, gen: 0, on: false, i, sz: 0 }); }
  s.sand = []; for (let i = 0; i < NSAND; i++) s.sand.push({ x: 0, y: 0, z: 3, age: 0, life: 8, gen: 0, on: false, i, L: 90, Wd: 20 });
  // pigeons: on the roofs of about a third of the houses, up to NSLOT apiece
  s.perches = []; s.pigeons = [];
  city.forEach((c, i) => {
    if (c.stall || c.dead || (c.fl | 0) < 1 || hash(i * 41 + 3) > 0.36) return;
    for (let j = 0; j < NSLOT; j++) {
      const side = Math.floor(hash(i * 11 + j * 5) * 4), fr = (hash(i * 7 + j * 13) - 0.5) * 1.6, inset = 11;
      const x = side < 2 ? c.x + fr * (c.hw - inset) : c.x + (side === 2 ? 1 : -1) * (c.hw - inset), y = side < 2 ? c.y + (side === 0 ? 1 : -1) * (c.hh - inset) : c.y + fr * (c.hh - inset);
      s.perches.push({ ci: i, x, y, z: (s.green ? 1.15 * (2 + c.fl * 58 * MAP.lift + 1.5) : houseTop(c)) + PERCH_DZ, by: -1, hot: -1e9 });
    }
  });
  s.perches.forEach((p, k) => { if (s.pigeons.length < MAXG && hash(k * 29 + 5) < 0.62) { const g = { i: s.pigeons.length, perch: k, x: p.x, y: p.y, z: p.z, yaw: hash(k * 3) * 6.283, pitch: 0, state: 0, t0: 0, dur: 1, A: [0, 0, 0], Bx: [0, 0, 0], H: 0, delay: 0, next: 20 + hash(k * 17) * 80, fl: 0, ph: hash(k * 37) * 6.283, gen: 0, fp: 0, tint: [1, 1, 1], px: p.x, py: p.y, pz: p.z, ysit: hash(k * 3) * 6.283, ynext: 2 + hash(k * 5) * 6 }; const m = hash(k * 53 + 1); g.tint = m < 0.08 ? [2.3, 2.3, 2.2] : m < 0.22 ? [1.5, 1.0, 0.8] : [0.85 + 0.3 * hash(k * 59), 0.85 + 0.3 * hash(k * 59), 0.9 + 0.3 * hash(k * 59)]; p.by = g.i; s.pigeons.push(g); } });
}

/** A shot or an explosion at (x, y), reach r: the pigeons within it fly off, the roofs there are not landed on for a while. */
function scare(s, x, y, r, t) {
  for (const p of s.perches) if (Math.hypot(p.x - x, p.y - y) < r * 1.2) p.hot = t;
  for (const g of s.pigeons) { if (g.state === 2 || g.state === 1 || Math.hypot(g.x - x, g.y - y) > r) continue; takeoff(s, g, t, 0.04 + hash(g.i * 7 + s.t * 3) * 0.4, 'flee', x, y); }
}

/** Takes the next free roof (not hot, alive, not under the fog, not full) at a distance in the range of the kind of flight. */
function takeoff(s, g, t, delay, kind, ex, ey) {
  const P = s.perches, n = P.length; if (!n) return;
  const [d0, d1] = kind === 'flee' ? [350, 1300] : [150, 800];
  const start = Math.floor(hash(g.i * 131 + (g.fl + 1) * 977 + Math.floor(t)) * n), fog = s.fogAt || null;
  let pick = -1;
  for (let k = 0; k < n && pick < 0; k++) {
    const j = (start + k) % n, p = P[j]; if (p.by >= 0 || t - p.hot < 25 || s.city[p.ci].dead) continue;
    const d = Math.hypot(p.x - g.x, p.y - g.y); if (d < d0 || d > d1) continue;
    if (ex !== undefined && Math.hypot(p.x - ex, p.y - ey) < 450) continue;
    if (s.visAt && s.visAt(p.x, p.y) < 0.95) continue;
    pick = j;
  }
  if (pick < 0) { if (kind === 'flee') { g.state = 1; g.delay = t + delay; g.target = -1; g.kind = kind; } return; } // no roof: it circles and comes back
  const p = P[pick]; p.by = g.i; P[g.perch].by = -1; g.from = g.perch; g.perch = pick; g.state = 1; g.delay = t + delay; g.kind = kind; g.target = pick;
}

function pigeons(s, st, t, dt, gust, vis) {
  s.visAt = vis; s.fogAt = st.fogAt;
  const P = s.aP.array, S = s.aS.array, V = s.aV.array, ws = s.ws, ctx = s.ctx;
  const calm = t - s.lastCombat > 20;
  let n = 0;
  for (const g of s.pigeons) {
    const perch = s.perches[g.perch];
    if (g.state === 0) {
      const house = s.city[perch.ci];
      if (house.dead) takeoff(s, g, t, 0.05 + hash(g.i) * 0.4, 'flee');
      else if (calm && t >= g.next && vis(g.x, g.y) > 0.95) { g.fl++; g.next = t + 30 + hash(g.i * 23 + g.fl) * 70; takeoff(s, g, t, 0, 'idle'); }
      if (g.state === 0 && t >= g.ynext) { g.ysit = g.yaw + (hash(g.i * 31 + Math.floor(t)) - 0.5) * 1.6; g.ynext = t + 3 + hash(g.i * 7 + Math.floor(t * 3)) * 8; }
      if (g.state === 0) g.yaw += Math.atan2(Math.sin(g.ysit - g.yaw), Math.cos(g.ysit - g.yaw)) * Math.min(1, dt * 6);
      g.pitch *= 0.9;
    }
    if (g.state === 1 && t >= g.delay) { // lift off
      const tp = g.target >= 0 ? s.perches[g.target] : null; g.state = 2; g.t0 = t; g.fp = hash(g.i + t) * 6.283;
      g.A = [g.x, g.y, g.z];
      if (tp) { g.Bx = [tp.x, tp.y, tp.z]; const d = Math.hypot(tp.x - g.x, tp.y - g.y); g.dur = Math.min(9, Math.max(1.6, d / (g.kind === 'flee' ? FLY_SPEED : FLY_SPEED * 0.7) + 0.9)); g.H = (g.kind === 'flee' ? 55 : 30) + d * 0.12; }
      else { const a = hash(g.i * 3 + t) * 6.283; g.Bx = [g.x + Math.cos(a) * 500, g.y + Math.sin(a) * 500, g.z]; g.dur = 3.6; g.H = 95; g.loop = true; }
    }
    if (g.state === 2) {
      const sx = (t - g.t0) / g.dur;
      if (sx >= 1) {
        g.state = 0; g.fl++;
        if (g.loop) { g.loop = false; takeoff(s, g, t, 0, 'idle'); if (g.state === 0) { g.x = g.A[0]; g.y = g.A[1]; g.z = g.A[2]; } }
        else { g.x = g.Bx[0]; g.y = g.Bx[1]; g.z = g.Bx[2]; g.next = t + 30 + hash(g.i * 23 + g.fl) * 70; g.ysit = g.yaw; }
      } else {
        const e = sx * sx * (3 - 2 * sx), wob = Math.sin(sx * 9.4 + g.fp) * 14 * Math.sin(Math.PI * sx);
        const dxy = [g.Bx[0] - g.A[0], g.Bx[1] - g.A[1]], dl = Math.hypot(dxy[0], dxy[1]) || 1, px = -dxy[1] / dl, py = dxy[0] / dl;
        const nx = g.A[0] + dxy[0] * e + px * wob, ny = g.A[1] + dxy[1] * e + py * wob, nz = g.A[2] + (g.Bx[2] - g.A[2]) * e + g.H * Math.pow(Math.sin(Math.PI * sx), 0.8);
        const vx = nx - g.x, vy = ny - g.y, vz = nz - g.z, sp = Math.hypot(vx, vy);
        if (sp > 0.05) { const ty = Math.atan2(vy, vx); g.yaw += Math.atan2(Math.sin(ty - g.yaw), Math.cos(ty - g.yaw)) * Math.min(1, dt * 10); g.pitch += (Math.atan2(vz, Math.max(sp, 1)) * 0.8 - g.pitch) * Math.min(1, dt * 8); }
        g.x = nx; g.y = ny; g.z = nz; g.fp += dt * 22;
      }
    }
    const k = n++, w = ctx.f2w(g.x, g.y, g.z), fly = g.state === 2 ? Math.min(1, (t - g.t0) * 6) * Math.min(1, (1 - (t - g.t0) / g.dur) * 8) : 0;
    P[k * 4] = w.x; P[k * 4 + 1] = w.y; P[k * 4 + 2] = w.z; P[k * 4 + 3] = g.yaw;
    S[k * 4] = g.state === 2 ? Math.max(fly, 0.0) : 0; S[k * 4 + 1] = g.fp; S[k * 4 + 2] = g.pitch; S[k * 4 + 3] = g.ph;
    V[k * 4] = g.tint[0]; V[k * 4 + 1] = g.tint[1]; V[k * 4 + 2] = g.tint[2]; V[k * 4 + 3] = vis(g.x, g.y);
  }
  s.meshG.userData.n = n; s.aP.needsUpdate = s.aS.needsUpdate = s.aV.needsUpdate = true;
}

function drift(s, t, dt, gust, wang, vis) {
  const { ctx } = s, A = s.aA.array, B = s.aB.array, C = s.aC.array, ws = s.ws;
  const blocked = (x, y) => { if (x < 0 || y < 0 || x >= RT.w || y >= RT.h) return false; return s.block[Math.floor(y / CELL) * s.gw + Math.floor(x / CELL)] === 1; };
  const place = (p, kind, i, anywhere) => { // a free spot upwind (or anywhere in the disc at first), not under the fog and not in a house
    for (let k = 0; k < 8; k++) {
      p.gen++; const h1 = hash(i * 7919 + p.gen * 131 + k * 17), h2 = hash(i * 104729 + p.gen * 37 + k * 5);
      const up = p.on && !anywhere, a = up ? wang + Math.PI + (h1 - 0.5) * Math.PI * 0.9 : h1 * 6.283, r = s.R * (up ? 0.75 + 0.25 * h2 : Math.sqrt(h2) * 0.95);
      const x = s.fx + Math.cos(a) * r, y = s.fy + Math.sin(a) * r;
      if (x < 40 || y < 40 || x > RT.w - 40 || y > RT.h - 40 || blocked(x, y) || vis(x, y) < 0.98) continue;
      p.x = x; p.y = y; p.age = 0; p.on = true; return true;
    }
    p.on = false; return false;
  };
  const wx = Math.cos(wang), wy = Math.sin(wang);
  s.paper.forEach((p, i) => {
    const k = PAPER0 + i;
    if (!p.on || Math.hypot(p.x - s.fx, p.y - s.fy) > s.R * 1.2 || blocked(p.x, p.y)) { p.sz = 0; place(p, 0, i); }
    if (!p.on) { C[k * 4 + 3] = 0; return; }
    p.age += dt; const sp = 48 * gust * (0.75 + 0.45 * Math.sin(p.age * 1.7 + i * 2.3)), sw = Math.sin(p.age * 2.1 + i) * 14;
    p.x += (wx * sp - wy * sw) * dt; p.y += (wy * sp + wx * sw) * dt;
    p.z = 1.2 + 9 * Math.pow(Math.abs(Math.sin(p.age * (1.6 + hash(i) * 1.4) + i * 6.1)), 2) * Math.min(1.2, gust);
    p.sz += (1 - p.sz) * Math.min(1, dt * 3);
    const w = ctx.f2w(p.x, p.y, p.z), q = 11 + 4 * hash(i * 3 + 1);
    A[k * 3] = w.x; A[k * 3 + 1] = w.y; A[k * 3 + 2] = w.z; B[k * 4] = 1; B[k * 4 + 1] = 0; B[k * 4 + 2] = q * ws * p.sz; B[k * 4 + 3] = q * ws * 0.75 * p.sz;
    C[k * 4] = 2; C[k * 4 + 1] = hash(i * 61 + 7); C[k * 4 + 3] = vis(p.x, p.y);
  });
  const P = s.sP.array, Q = s.sQ.array;
  s.sand.forEach((p, i) => {
    if (s.green) { Q[i * 4 + 3] = 0; return; }
    if (!p.on || p.age > p.life || Math.hypot(p.x - s.fx, p.y - s.fy) > s.R * 1.2 || blocked(p.x, p.y)) { const old = p.on && p.age > p.life; p.life = 6 + hash(i * 3 + p.gen) * 7; p.L = 110 + hash(i * 5 + p.gen) * 110; p.Wd = 22 + hash(i * 9 + p.gen) * 22; place(p, 1, i + 500, old); }
    if (!p.on) { Q[i * 4 + 3] = 0; return; }
    p.age += dt; const sp = 38 * gust * (0.8 + 0.4 * Math.sin(p.age * 0.9 + i)); p.x += wx * sp * dt; p.y += wy * sp * dt;
    const w = ctx.f2w(p.x, p.y, 2.5 + 2 * Math.sin(p.age + i)), u = p.age / p.life, env = sstep(0, 0.22, u) * (1 - sstep(0.7, 1, u));
    P[i * 4] = w.x; P[i * 4 + 1] = w.y; P[i * 4 + 2] = w.z; P[i * 4 + 3] = wang;
    Q[i * 4] = p.L * ws; Q[i * 4 + 1] = p.Wd * ws; Q[i * 4 + 2] = hash(i * 13 + p.gen); Q[i * 4 + 3] = env * vis(p.x, p.y) * (0.55 + 0.45 * Math.min(1, gust));
  });
  s.aA.needsUpdate = s.aB.needsUpdate = s.aC.needsUpdate = s.aCol.needsUpdate = true; s.sP.needsUpdate = s.sQ.needsUpdate = true;
}
