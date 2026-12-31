// ost/ground.js - the ground of the style probe "Ost": photographed materials (Poly Haven, CC0) laid by a painted map, wet in late autumn (damp everywhere,
// standing water where the map says so), and a second map that the world writes into while it runs: ruts of wheels and tracks, footprints, burnt and thrown earth.
// A rut on soft ground turns it to wet mud; on asphalt the same wheel only leaves the dirt it carried. Metres, x east, z south.
import * as THREE from 'three';
import { rng } from './kit.js';
import { photo } from './tex.js';
import { TOWN, inRiver } from './plan.js';
import { RIVER_GLSL, RIVER_CUT } from './river.js';

export const SIZE = TOWN, PPM = 3.2, N = SIZE * PPM; // the painted square and its pixels per metre (2752)
export const TRACK = 640, TN = 4096; // the square that keeps traces and its pixels

const LAYERS = { asphalt: ['a', '#f00'], slabs: ['a', '#0f0'], mud: ['a', '#00f'], gravel: ['b', '#f00'], leaves: ['b', '#0f0'], wet: ['b', '#00f'] };
const KEYS = ['dryGrass', 'mud', 'forest', 'gravel', 'slabs', 'oldAsphalt', 'field'];

export function createGround(renderer) {
  const cv = (fill) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); if (fill) { x.fillStyle = fill; x.fillRect(0, 0, N, N); } return [c, x]; };
  const [ca, xa] = cv('#000'), [cb, xb] = cv('#000048'), [co, xo] = cv(null), ctxOf = { a: xa, b: xb, o: xo };
  const P = (v) => (v + SIZE / 2) * PPM;
  /** Runs draw(ctx) in metres, turned about (x, z). */
  const at = (ctx, x, z, turn, draw) => { ctx.save(); ctx.translate(P(x), P(z)); ctx.rotate(-turn); ctx.scale(PPM, PPM); draw(ctx); ctx.restore(); };
  const G = {
    /** Lays (amount > 0) or takes away (amount < 0) a material in a rectangle with its middle at x, z. soft: metres of blurred edge. */
    rect(layer, x, z, w, d, { turn = 0, amount = 1, soft = 0 } = {}) {
      const [k, col] = LAYERS[layer], ctx = ctxOf[k];
      at(ctx, x, z, turn, () => { ctx.globalCompositeOperation = amount > 0 ? 'lighter' : 'difference'; ctx.globalAlpha = Math.abs(amount); ctx.fillStyle = col; if (soft) ctx.filter = `blur(${soft * PPM}px)`; if (amount < 0) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = col === '#f00' ? '#0ff' : col === '#0f0' ? '#f0f' : '#ff0'; } ctx.fillRect(-w / 2, -d / 2, w, d); });
      return G;
    },
    /** A soft round patch. */
    blob(layer, x, z, r, amount = 1) {
      const [k, col] = LAYERS[layer], ctx = ctxOf[k], g = ctx.createRadialGradient(P(x), P(z), 0, P(x), P(z), r * PPM), c = col === '#f00' ? '255,0,0' : col === '#0f0' ? '0,255,0' : '0,0,255';
      const neg = amount < 0, cc = neg ? (col === '#f00' ? '0,255,255' : col === '#0f0' ? '255,0,255' : '255,255,0') : c, am = Math.abs(amount); g.addColorStop(0, `rgba(${cc},${am})`); g.addColorStop(0.6, `rgba(${cc},${am * 0.7})`); g.addColorStop(1, `rgba(${cc},0)`); ctx.globalCompositeOperation = neg ? 'multiply' : 'lighter'; ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(P(x - r), P(z - r), r * 2 * PPM, r * 2 * PPM); return G;
    },
    /** A line of a material through the points, w metres wide. */
    line(layer, pts, w, amount = 1) {
      const [k, col] = LAYERS[layer], ctx = ctxOf[k]; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amount; ctx.strokeStyle = col; ctx.lineWidth = w * PPM; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(P(p[0]), P(p[1])) : ctx.moveTo(P(p[0]), P(p[1])))); ctx.stroke(); ctx.globalAlpha = 1; return G;
    },
    /** A path people wore into the grass: mud that wanders a little, with water standing in it here and there. */
    trail(pts, w, seed = 1) {
      const r = rng(seed), out = [];
      for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 5)); for (let j = 0; j < n; j++) { const t = j / n; out.push([x0 + (x1 - x0) * t + (r() - 0.5) * 1.4, z0 + (z1 - z0) * t + (r() - 0.5) * 1.4]); } }
      out.push(pts[pts.length - 1]); G.line('mud', out, w * 1.6, 0.45); G.line('mud', out, w, 0.9);
      for (const p of out) if (r() < 0.2) G.blob('wet', p[0] + (r() - 0.5) * w, p[1] + (r() - 0.5) * w, 0.8 + r() * 1.6, 0.9);
      return G;
    },
    /** Paint on top of the materials: fn(ctx) draws in metres about x, z. Colours with alpha cover what is below. */
    over(x, z, turn, fn) { xo.globalCompositeOperation = 'source-over'; xo.globalAlpha = 1; xo.filter = 'none'; at(xo, x, z, turn, fn); return G; },
    /** The dark damp strip round the foot of a wall. */
    foot(x, z, w, d, turn = 0, a = 0.5) { at(xo, x, z, turn, (c) => { c.filter = `blur(${1.6 * PPM}px)`; c.fillStyle = `rgba(14,13,11,${a})`; c.fillRect(-w / 2 - 0.7, -d / 2 - 0.7, w + 1.4, d + 1.4); c.filter = 'none'; }); G.rect('wet', x, z, w + 3, d + 3, { turn, amount: 0.22, soft: 1.5 }); return G; },
  };
  /** After the roads are laid: a function (x, z) -> [asphalt, slabs, mud, gravel] 0..1 from the map as it is now. */
  G.readerSteps = function* () { const da = xa.getImageData(0, 0, N, N).data; yield; const db = xb.getImageData(0, 0, N, N).data; yield; return (x, z) => { const px = Math.min(N - 1, Math.max(0, Math.round(P(x)))), pz = Math.min(N - 1, Math.max(0, Math.round(P(z)))), i = (pz * N + px) * 4; return [da[i] / 255, da[i + 1] / 255, da[i + 2] / 255, db[i] / 255]; }; };
  const run = (it) => { let r; while (!(r = it.next()).done); return r.value; }; G.reader = () => run(G.readerSteps());
  const img = (k) => { const t = new THREE.Texture(photo(k)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.needsUpdate = true; return t; };
  const lin = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.flipY = false; return t; };
  const ta = lin(ca), tb = lin(cb), to = lin(co); to.colorSpace = THREE.SRGBColorSpace;
  // ---- the map of traces ----
  const rt = new THREE.WebGLRenderTarget(TN, TN, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); rt.texture.anisotropy = 8;
  const tcam = new THREE.OrthographicCamera(-TRACK / 2, TRACK / 2, TRACK / 2, -TRACK / 2, 0, 10), tscene = new THREE.Scene(); tcam.position.set(0, 5, 0); tcam.up.set(0, 0, -1); tcam.lookAt(0, 0, 0);
  const brush = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); draw(x, 128); const t = new THREE.CanvasTexture(c); return t; };
  const BR = {
    tyre: brush((x, n) => { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.strokeStyle = '#fff'; x.lineWidth = 11; for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(14, i * 32 + 22); x.lineTo(n / 2, i * 32); x.lineTo(n - 14, i * 32 + 22); x.stroke(); } const g = x.createLinearGradient(0, 0, n, 0); g.addColorStop(0, '#000'); g.addColorStop(0.15, 'rgba(0,0,0,0)'); g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, n, n); }),
    cleat: brush((x, n) => { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(8, i * 32 + 4, n - 16, 19); x.fillStyle = '#777'; x.fillRect(n / 2 - 9, 0, 18, n); }),
    foot: brush((x, n) => { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(n / 2, n * 0.36, n * 0.2, n * 0.3, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(n / 2, n * 0.8, n * 0.16, n * 0.14, 0, 0, 7); x.fill(); }),
    soft: brush((x, n) => { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, n, n); }),
    blast: brush((x, n) => { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); const r = rng(77); x.translate(n / 2, n / 2); const g = x.createRadialGradient(0, 0, 0, 0, 0, n * 0.3); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#bbb'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-n / 2, -n / 2, n, n); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = r() * 6.283, l = n * (0.2 + r() * r() * 0.28); x.globalAlpha = 0.25 + r() * 0.5; x.lineWidth = 1.5 + r() * 5; x.beginPath(); x.moveTo(Math.cos(a) * n * 0.08, Math.sin(a) * n * 0.08); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.stroke(); } }),
  };
  const CAP = 512, quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pools = {}, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), COL = new THREE.Color();
  for (const k of Object.keys(BR)) { const m = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial({ map: BR[k], blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false }), CAP); m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3); tscene.add(m); pools[k] = m; }
  let dirty = false, cleared = false;
  const tracks = {
    /** One mark. kind: tyre | cleat | foot | soft | blast. rgb: [rut, burn, churn] strengths 0..1. */
    stamp(kind, x, z, ang, w, l, rgb) {
      const m = pools[kind]; if (m.count >= CAP || Math.abs(x) > TRACK / 2 || Math.abs(z) > TRACK / 2) return;
      Q.setFromAxisAngle(UP, ang); M4.compose(P3.set(x, 0, z), Q, S3.set(w, 1, l)); m.setMatrixAt(m.count, M4); m.setColorAt(m.count, COL.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace)); m.count++; dirty = true;
    },
    flush() {
      if (!dirty && cleared) return; const was = renderer.getRenderTarget(), ac = renderer.autoClear;
      renderer.setRenderTarget(rt); if (!cleared) { renderer.setClearColor(0, 1); renderer.clear(); cleared = true; }
      renderer.autoClear = false; for (const m of Object.values(pools)) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } renderer.render(tscene, tcam); renderer.autoClear = ac; renderer.setRenderTarget(was);
      for (const m of Object.values(pools)) m.count = 0; dirty = false;
    },
    tex: rt.texture,
  };
  // ---- the surface ----
  const U = { tA: { value: ta }, tB: { value: tb }, tO: { value: to }, tT: { value: rt.texture }, uTime: { value: 0 }, uApron: { value: 0 } /* metres of wasteland round the quarter before the ploughed fields begin (0: they begin at its edge) */ }; KEYS.forEach((k, i) => (U['p' + i] = { value: img(k) }));
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = normal; vW = position; // metres of the quarter, wherever the world is put and however it is scaled (ost-world.js)');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW, vG; ${RIVER_GLSL} ${RIVER_CUT} uniform sampler2D tA, tB, tO, tT, p0, p1, p2, p3, p4, p5, p6; uniform float uTime, uApron;
float gWet, gPud, gRough; vec3 gN;
float edge(float w, float n, float k){ return smoothstep(.5 - k, .5 + k, w + (n - .5) * .55); }`)
      .replace('#include <map_fragment>', `
vec2 xz = vW.xz; if (riverCut(xz) > .5) discard; /* the river: ost/river.js */ vec2 uv = xz / ${SIZE.toFixed(1)} + .5; float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
vec3 A = texture2D(tA, uv).rgb, B = texture2D(tB, uv).rgb; vec4 O = texture2D(tO, uv) * inside;
vec2 tuv = vec2(xz.x, -xz.y) / ${TRACK.toFixed(1)} + .5; float tin = step(0., tuv.x) * step(tuv.x, 1.) * step(0., tuv.y) * step(tuv.y, 1.); vec3 T = texture2D(tT, tuv).rgb * tin;
float big = texture2D(p3, xz / 97.).g, mid = texture2D(p1, xz / 31. + .37).g, fine = texture2D(p5, xz / 2.3).g;
vec3 grass = texture2D(p0, xz / 4.6).rgb, grass2 = texture2D(p0, xz / 13.3 + .2).rgb, fld = texture2D(p6, xz / 9.).rgb;
float pat = texture2D(p4, xz / 61. + .27).g, pat2 = texture2D(p0, xz / 143. + .71).g; vec3 col = mix(grass, grass2, .45) * mix(vec3(.30, .31, .19), vec3(.43, .40, .25), smoothstep(.3, .7, pat)) * (.5 + .9 * big); col = mix(col, texture2D(p2, xz / 5.1).rgb * vec3(.36, .29, .19), .6 * smoothstep(.42, .6, mid)); col = mix(col, texture2D(p1, xz / 5.3 + .4).rgb * vec3(.42, .37, .31), .75 * smoothstep(.5, .62, pat2 + (fine - .5) * .25)); vec2 off = abs(uv - .5) * ${SIZE.toFixed(1)}; float beyond = max(off.x, off.y) - ${(SIZE / 2).toFixed(1)}, fields = uApron > 0. ? smoothstep(uApron * .55, uApron, beyond + (big - .5) * 90. + (mid - .5) * 30.) : 1. - inside;
col = mix(col, fld * vec3(.42, .38, .30), fields * .75 + .2 * smoothstep(.55, .75, mid));
vec3 mud = texture2D(p1, xz / 4.).rgb * vec3(.56, .5, .44), leaf = (texture2D(p2, xz / 3.4).rgb * 1.8 + .04) * mix(vec3(1., .63, .15), vec3(.82, .34, .11), smoothstep(.36, .64, texture2D(p1, xz / 11. + .13).g + (fine - .5) * .5)) /* gold where the birches shed, rust under the lindens (Bene 30.12.2026: autumn colour) */, grav = texture2D(p3, xz / 3.).rgb * vec3(.66, .64, .6);
vec3 slab = texture2D(p4, xz / 4.2).rgb * vec3(.70, .69, .66), asph = mix(texture2D(p5, xz / 6.).rgb, texture2D(p5, xz / 17. + .5).rgb, .35) * vec3(.5, .5, .51) * (.8 + .4 * big);
float brk = mix(mid, fine, .55); float wMud = edge(A.b, brk, .16), wLeaf = edge(B.g, fine, .2) * (.55 + .45 * mid), wGrav = edge(B.r, brk, .12), wSlab = edge(A.g, fine, .05), wAsph = edge(A.r, brk, .05);
col = mix(col, mud, wMud); col = mix(col, leaf, wLeaf * .85); col = mix(col, grav, wGrav); col = mix(col, slab, wSlab); col = mix(col, asph, wAsph);
{ float hard = max(wSlab, wAsph), flake = smoothstep(.1, .19, texture2D(p2, xz / 1.9 + .31).g) * smoothstep(.15, .8, B.g); col = mix(col, leaf * 1.1, hard * flake * .9); } // leaves lie on roads and pavements too, loose and blown together at the kerbs
float hard = max(wSlab, wAsph), soft = 1. - hard;
// what the world has written: ruts, burns, churned earth
float rut = T.r, burn = T.g, churn = T.b;
vec3 wetMud = texture2D(p1, xz / 3.1 + .13).rgb * vec3(.34, .29, .24);
col = mix(col, wetMud, clamp(rut * 1.15, 0., 1.) * mix(.38, .95, soft)); col = mix(col, mud * .8, clamp(churn, 0., 1.) * mix(.5, .9, soft));
col = mix(col, vec3(.016, .015, .014) + .03 * fine, clamp(burn * 1.2, 0., 1.));
col = mix(col, O.rgb, O.a);
// water: damp everywhere, standing where the map is high or a rut is deep in soft ground
float wn = texture2D(p3, xz / 23. + .61).r; float wet = B.b * (.55 + .9 * wn) + (mid - .5) * .3 + (big - .5) * .25 + rut * soft * .5 - burn * .5 + clamp(-vW.y - .12, 0., .5) * .55 /* the dips hold the water */; gWet = smoothstep(.12, .5, wet); gPud = smoothstep(.57, .6, wet); gPud *= gPud;
col *= mix(1., .58, gWet); col = mix(col, col * .45 + vec3(.01), gPud); col = mix(col, leaf * .5, gPud * wLeaf * .7);
gRough = mix(mix(.97, .55, gWet) - hard * .12 * gWet, .04, gPud);
// relief: the grain of the photo, and the ruts pressed in
float hgt = dot(col, vec3(.33)) * (1. - gPud); vec2 e = vec2(${(TRACK / TN * 1.5).toFixed(5)}, 0.) / ${TRACK.toFixed(1)};
float rx = texture2D(tT, tuv + e.xy).r - texture2D(tT, tuv - e.xy).r, rz = texture2D(tT, tuv - e.yx).r - texture2D(tT, tuv + e.yx).r;
gN = normalize(vec3(rx * tin * 1.6 * mix(.3, 1., soft), 1., rz * tin * 1.6 * mix(.3, 1., soft))); gN.xz += vG.xz / max(vG.y, .3) * 1.7; gN = normalize(mix(gN, vec3(0., 1., 0.), gPud));
diffuseColor.rgb = col;
vec3 dpx = dFdx(vW), dpz = dFdy(vW); float dhx = dFdx(hgt), dhz = dFdy(hgt); vec3 r1 = cross(dpz, vec3(0., 1., 0.)), r2 = cross(vec3(0., 1., 0.), dpx); float det = dot(dpx, r1);
vec3 grad = sign(det) * (dhx * r1 + dhz * r2); gN = normalize(gN * abs(det) - .06 * grad * (1. - gPud));
`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gPud * .8 * (1. - wLeaf * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .09, .095), metalnessFactor);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);');
  };
  // The lie of the land (Bene 30.12.2026: slight unevenness, for the eye only): the painted square is a net of points that sags a little wherever nothing was laid or built; it never rises above 0,
  // the level all units walk on, so no rule and no unit has to know of it. land(rects) is called once everything is painted; heightAt(x, z) then says how low a place lies (0 on every road).
  const STEP = 2.5, MN = SIZE / STEP, hs = new Float32Array((MN + 1) * (MN + 1));
  const heightAt = (x, z) => { const u = (x + SIZE / 2) / STEP, v = (z + SIZE / 2) / STEP, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= MN || j >= MN) return 0; const a = u - i, b = v - j, k = j * (MN + 1) + i; return (hs[k] * (1 - a) + hs[k + 1] * a) * (1 - b) + (hs[k + MN + 1] * (1 - a) + hs[k + MN + 2] * a) * b; };
  function* landSteps(rects) {
    const at0 = yield* G.readerSteps(), soft = new Float32Array(hs.length), rn = rng(313), tab = Array.from({ length: 4096 }, rn), g = (i, j) => tab[((i * 73 + j * 151) % 4096 + 4096) % 4096], vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q; };
    for (let j = 0; j <= MN; j++) { if (j % 48 === 47) yield; for (let i = 0; i <= MN; i++) {
      const x = i * STEP - SIZE / 2, z = j * STEP - SIZE / 2, q = at0(x, z); let s = 1 - Math.min(1, 2.2 * Math.max(q[0], q[1], q[3] * 0.6));
      s *= Math.min(1, (SIZE / 2 - Math.max(Math.abs(x), Math.abs(z))) / 20); if (inRiver(x, z, 5, true)) s = 0; if (s > 0 && rects.some(([bx, bz, bw, bd]) => Math.abs(x - bx) < bw / 2 + 3 && Math.abs(z - bz) < bd / 2 + 3)) s = 0;
      soft[j * (MN + 1) + i] = Math.max(0, s);
    } }
    yield;
    const P0 = MN + 1; for (let j = 1; j < MN; j++) for (let i = 1; i < MN; i++) { // the ground stays level right up to the edge of a road: the least of the neighbours counts
      const k = j * P0 + i, m = Math.min(soft[k], soft[k - 1], soft[k + 1], soft[k - P0], soft[k + P0]), w = Math.min(1, (m + soft[k - 1] + soft[k + 1] + soft[k - P0] + soft[k + P0]) / 5) * (m > 0 ? 1 : 0), x = i * STEP - SIZE / 2, z = j * STEP - SIZE / 2;
      hs[k] = -w * (0.62 * vn(x / 23, z / 23) ** 1.6 + 0.3 * vn(x / 8.5 + 40, z / 8.5) ** 2 + 0.06 * vn(x / 3.1, z / 3.1 + 9));
    }
    for (let k = 0; k < hs.length; k++) pos.setY(k, hs[k]); pos.needsUpdate = true;
    for (let j = 1; j < MN; j++) for (let i = 1; i < MN; i++) { const k = j * P0 + i, dx = (hs[k - 1] - hs[k + 1]) / (2 * STEP), dz = (hs[k - P0] - hs[k + P0]) / (2 * STEP), l = 1 / Math.hypot(dx, 1, dz); nrm.setXYZ(k, dx * l, l, dz * l); } nrm.needsUpdate = true;
  }
  const inner = new THREE.PlaneGeometry(SIZE, SIZE, MN, MN).rotateX(-Math.PI / 2), pos = inner.attributes.position, nrm = inner.attributes.normal, FAR = 3000, E = SIZE / 2;
  const outer = new THREE.BufferGeometry(), op = []; for (const [x0, z0, x1, z1] of [[-FAR, -FAR, FAR, -E], [-FAR, E, FAR, FAR], [-FAR, -E, -E, E], [E, -E, FAR, E]]) op.push(x0, 0, z1, x1, 0, z1, x1, 0, z0, x0, 0, z1, x1, 0, z0, x0, 0, z0);
  outer.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); outer.setAttribute('normal', new THREE.Float32BufferAttribute(op.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); outer.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(op.length / 3 * 2), 2));
  const mesh = new THREE.Group(); mesh.name = 'ground'; for (const g of [inner, outer]) { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'ground'; mesh.add(m); }
  Object.assign(G, { landSteps, land: (rects) => run(landSteps(rects)), heightAt });
  return { G, mesh, tracks, uniforms: U, done() { ta.needsUpdate = tb.needsUpdate = to.needsUpdate = true; } };
}
