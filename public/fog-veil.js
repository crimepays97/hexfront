// fog-veil.js - how the fog of war looks (Bene 31.12.2026: "er sieht echt noch nicht schön aus"): a bank of mist instead of a flat dark sheet. Display only, what is hidden is decided by fog.js.
// Under it lies a light veil over everything; the fog itself lies LOW on the ground in the thin sheets of LOW, which the depth of the picture cuts off: roofs, towers and tree tops stand out of it (Bene 01.01.2027: too dark before, the houses must stick out).
// The ground stays readable. Where the fog begins stands a bank of mist, lit by the sun from the side it stands on; further in only thin drifts pass over the ground.
// The mist drifts in LAYERS sheets at different heights, each looked up where the line of sight meets it: the bank has depth when the camera moves. One sheet over the whole picture: every point asks for the ground under it.
import * as THREE from 'three';

/** Its colours by day in shadow and in the sun; a world may name its own (LOOKS in render3d.js: mist, mistLit). The time of day dims both. */
export const MIST = 0x3a3d47, MIST_LIT = 0xb3a48f;
export const LAYERS = 2;
/** The heights of the sheets in field units (34 = 1 m) and how much each covers. Low enough that no shred hangs over ground that is in full view. */
const HIGH = [90, 260], THICK = [0.3, 0.16];
/** The low sheets of the fog, from the ground up (field units; a storey is 67, a soldier 40): the roof of a house with one storey just looks out. LOW_ON: how much each one covers. LOW_FAST: how many in the performance mode. */
export const LOW = [14, 30, 46, 62];
export const LOW_FAST = 2;
const LOW_ON = 0.3;
/** The share of the old dark veil that is left over everything, roofs too. */
const UNDER = 0.5;
const SIZE = 256;
let clouds = null;
/** The shapes of the mist, once for all: a tile without seams. r: large soft billows, g: finer ones, b: thin wisps, a: slow large patches. */
export function mistTexture() {
  if (clouds) return clouds;
  const noise = (cells, seed) => { // value noise that repeats after `cells`
    const g = new Float32Array(cells * cells); let s = seed; for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; }
    return (u, v) => { const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), at = (m, n) => g[((n % cells) + cells) % cells * cells + ((m % cells) + cells) % cells]; return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q; };
  };
  const fbm = (cells, oct, seed) => { const f = Array.from({ length: oct }, (_, o) => noise(cells << o, seed + o * 97)); return (u, v) => { let s = 0, w = 0.5, t = 0; for (const n of f) { s += n(u, v) * w; t += w; w *= 0.5; } return s / t; }; };
  const big = fbm(4, 5, 11), fine = fbm(9, 4, 523), wisp = fbm(6, 4, 77), slow = fbm(2, 3, 901), d = new Uint8Array(SIZE * SIZE * 4), wide = (x) => Math.max(0, Math.min(255, Math.round((0.5 + (x - 0.5) * 1.9) * 255)));
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) { const u = i / SIZE, v = j / SIZE, k = (j * SIZE + i) * 4; d[k] = wide(big(u, v)); d[k + 1] = wide(fine(u, v)); d[k + 2] = Math.round((1 - Math.min(1, Math.abs(wisp(u, v) - 0.5) * 7)) * 255); d[k + 3] = wide(slow(u, v)); }
  clouds = new THREE.DataTexture(d, SIZE, SIZE); clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping; clouds.magFilter = THREE.LinearFilter; clouds.minFilter = THREE.LinearMipmapLinearFilter; clouds.generateMipmaps = true; clouds.anisotropy = 8; /* seen at a flat angle: no smears */ clouds.needsUpdate = true;
  return clouds;
}

/** The two grids the picture glides between: r the newest of fog.js, g what was shown when it came. So a border flows instead of jumping seven times a second. */
export function fogGlide() {
  let tex = null, src = null, at = 0, span = 200;
  const mixAt = (now) => Math.min(1, (now - at) / span);
  return {
    /** Takes the grid of fog.js; returns { tex, k } (k: how far from the old grid to the new one). */
    take(g, now) {
      const n = g.cols * g.rows;
      if (!tex || tex.image.width !== g.cols || tex.image.height !== g.rows) { tex?.dispose(); tex = new THREE.DataTexture(new Uint8Array(n * 2), g.cols, g.rows, THREE.RGFormat, THREE.UnsignedByteType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; src = null; }
      if (src !== g) {
        const d = tex.image.data, a = src ? mixAt(now) : 1; for (let i = 0, k = 0; i < n; i++, k += 2) { d[k + 1] = src ? d[k + 1] + (d[k] - d[k + 1]) * a : g.data[i]; d[k] = g.data[i]; }
        if (src) span = Math.max(120, Math.min(500, now - at)); src = g; at = now; tex.needsUpdate = true;
      }
      return { tex, k: mixAt(now) };
    },
    /** The fog was off: the next grid is shown at once. */
    drop() { src = null; },
  };
}

/** What both shaders of the fog share. holes: most clearings without a grid; ws: world units per field unit; w, h: the field; pad, depth: the edge of the table and the depth of the bases. */
const head = ({ holes, ws, w, h, pad }) => `uniform vec3 uAir; uniform vec2 uGain; uniform float uT; uniform float uAlpha; uniform vec3 uH[${holes}]; uniform int uN; uniform float uSide; uniform vec4 uIsl; uniform float uRC; uniform vec2 uShape; uniform float uSweep; uniform vec3 uCol; uniform vec3 uMist; uniform vec3 uLit; uniform vec2 uSun; uniform float uRich; uniform float uD; uniform vec4 uGR; uniform vec2 uGS; uniform float uGK; uniform sampler2D uGrid; uniform sampler2D uNoise; uniform mat4 uInv; uniform vec3 uEye; uniform float uOn;
      varying vec2 vN;
      const vec2 MID = vec2(${(w / 2).toFixed(1)}, ${(h / 2).toFixed(1)});
      float grid(vec2 gt){ vec2 g = texture2D(uGrid, gt).rg; return mix(g.g, g.r, uGK); }
      float seen(vec2 p, float soft, float rag){ // 0: in full view, 1: under the fog
        if (uGR.z > uGR.x && p.x >= uGR.x && p.x <= uGR.z) { vec2 s = uGR.zw - uGR.xy, gt = (p - uGR.xy) / s, a = max(2.2 / uGS, vec2(soft * 0.12) / s);
          return 0.28 * grid(gt) + 0.18 * (grid(gt + a) + grid(gt - a) + grid(gt + vec2(a.x, -a.y)) + grid(gt - vec2(a.x, -a.y))); }
        float v = 1.0; for (int i = 0; i < ${holes}; i++) { if (i >= uN) break; vec3 q = uH[i]; v = min(v, smoothstep(q.z * 0.5, max(q.z, 1.0), distance(p, q.xy) * (1.0 + rag * 0.22))); } return v;
      }
      float table(vec2 p, float soft, float rag){ // the enemy half, running out softly past the edge of the table and over the middle
        vec2 c = (uIsl.xy + uIsl.zw) * 0.5, hs = (uIsl.zw - uIsl.xy) * 0.5 - vec2(uRC), q = abs(p - c) - hs; float dI = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRC;
        float v = 1.0 - smoothstep(-soft * 0.42, soft * 0.62, dI + rag);
        if (uShape.x > 0.0) { float dx = p.x - MID.x; v *= 1.0 - smoothstep(-soft * 0.42, soft * 0.62, abs(p.y - MID.y) - max(uShape.x, sqrt(max(0.0, uShape.y * uShape.y - dx * dx))) - ${pad.toFixed(1)} + rag); }
        return v * smoothstep(-soft * 0.5, soft * 0.65, (p.x - MID.x) * uSide + uD + rag);
      }
      vec2 onSheet(vec3 ray, float high){ float t = (0.2 + high * ${ws.toFixed(5)} - uEye.y) / ray.y; return (uEye + ray * t).xz / ${ws.toFixed(5)} + MID; }
`;
/** The shader of the veil over the whole picture. */
export const fogFrag = (o) => { const { ws, w, depth } = o; return head(o) + `
      // the thickness of the mist at a point: large billows bent by slow patches, finer ones on them. big: their size, it grows with the height of the eye
      vec2 bend(vec2 p, float n, float big){ vec4 s = texture2D(uNoise, p / (15000.0 * big) + vec2(uT * 0.0016, n * 0.37)); return p + (s.ar - 0.5) * 1500.0 * big; }
      float billow(vec2 p, float n, float big){ return texture2D(uNoise, p / ((7000.0 - n * 1200.0) * big) + vec2(-uT * (0.0024 + n * 0.0011) / big, uT * 0.0008 / big + n * 0.31)).r * 0.78 + texture2D(uNoise, p / (2700.0 * big) + vec2(-uT * (0.007 + n * 0.002) / big, n * 0.53)).g * 0.22; }
      float mist(vec2 p, float n, vec3 z){ float a = billow(bend(p, n, z.x), n, z.x); return z.z <= 0.0 ? a : mix(a, billow(bend(p, n, z.y), n, z.y), z.z); }
      void main(){
        vec4 far = uInv * vec4(vN, 0.5, 1.0); vec3 ray = far.xyz / far.w - uEye;
        if (!((0.2 - uEye.y) / ray.y > 0.0)) discard;
        vec2 vF = onSheet(ray, 0.0);
        float soft = clamp(uEye.y * ${(0.24 / ws).toFixed(1)}, 1200.0, 4200.0); // how wide a border runs out, in field units: wider from higher up, so it looks as soft at every zoom
        vec4 slow = texture2D(uNoise, vF / 5200.0 + vec2(uT * 0.004, uT * 0.001));
        float rag = (slow.a * 0.6 + slow.g * 0.4 - 0.5) * soft * 0.55; // no border of the veil is a straight line
        float half0 = table(vF, soft, rag);
        if (half0 < 0.004 && uSweep <= 0.0) discard;
        float base = smoothstep(0.04, 0.96, clamp(seen(vF, soft, rag / soft) + (slow.r - 0.5) * 0.2 * uRich, 0.0, 1.0));
        float into = (vF.x - MID.x) * uSide + uD + rag, front = uSweep * (${(w / 2 + depth + 200).toFixed(1)} + uD), gone = uSweep > 0.0 ? smoothstep(front - 260.0, front, into) : 1.0;
        float up = log2(clamp(uEye.y * ${(1 / ws / 4500).toFixed(6)}, 1.0, 7.9)); vec3 zoom = vec3(exp2(floor(up)), exp2(floor(up) + 1.0), smoothstep(0.25, 0.75, fract(up))); // two sizes of billows, one fading into the other while the camera rises
        vec3 sum = vec3(0.0); float open = 1.0; // from the highest sheet down: what is still to be seen through those above
        if (uRich > 0.0) for (int i = ${LAYERS - 1}; i >= 0; i--) {
          float n = float(i), high = i == 0 ? ${HIGH[0].toFixed(1)} : ${HIGH[1].toFixed(1)}, thick = i == 0 ? ${THICK[0].toFixed(2)} : ${THICK[1].toFixed(2)};
          vec2 p = onSheet(ray, high); float c = min(seen(p, soft, rag / soft), base + 0.25); if (c < 0.02) continue;
          float b = mist(p, n, zoom), lee = mist(p + uSun * 420.0 * mix(zoom.x, zoom.y, zoom.z), n, zoom);
          float rim = smoothstep(0.03, 0.4, c) * (1.0 - smoothstep(0.55, 1.0, c)); // where the fog begins stands a bank of mist, further in only thin drifts lie over the ground
          float d = smoothstep(0.22, 0.86, b + rim * 0.5) * smoothstep(0.02, 0.4, c) * (0.42 + 0.58 * rim);
          float light = clamp(0.34 + (b - lee) * 2.1 + (b - 0.5) * 0.5 + rim * 0.22, 0.0, 1.0);
          float a = d * thick; sum += open * a * mix(uMist, uLit, light); open *= 1.0 - a;
        }
        float under = uAlpha * ${UNDER} * (0.93 + 0.07 * slow.r) * base; sum += open * under * uCol * (0.8 + 0.4 * slow.a); open *= 1.0 - under;
        float alpha = 1.0 - open; vec3 col = sum / max(alpha, 0.001) * uAir * uAir; alpha *= half0 * gone;
        float scan = uSweep > 0.0 ? smoothstep(front - 260.0, front - 10.0, into) * smoothstep(-(front + 40.0), -(front - 10.0), -into) * half0 : 0.0;
        col = mix(col, vec3(1.0, 0.7, 0.2), scan); alpha = max(alpha, scan * 0.8 * step(0.0, into));
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * uGain.x, alpha * uGain.y);
      }`; };
/** The low sheets: the same full picture once per height, each point as deep in the picture as the sheet lies there. What stands higher hides it. aH: the height, uFwd: from the field into the picture. */
export const lowVert = 'attribute float aH; varying vec2 vN; varying float vH; void main(){ vN = position.xy; vH = aH; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const lowFrag = (o) => { const { ws, w, depth } = o; return head(o) + `
      uniform mat4 uFwd; varying float vH;
      void main(){
        vec4 far = uInv * vec4(vN, 0.5, 1.0); vec3 ray = far.xyz / far.w - uEye;
        if (!((0.2 - uEye.y) / ray.y > 0.0)) discard;
        vec2 vF = onSheet(ray, 0.0);
        float soft = clamp(uEye.y * ${(0.24 / ws).toFixed(1)}, 1200.0, 4200.0), rag = 0.0;
        if (uRich > 0.0) { vec4 slow = texture2D(uNoise, vF / 5200.0 + vec2(uT * 0.004, uT * 0.001)); rag = (slow.a * 0.6 + slow.g * 0.4 - 0.5) * soft * 0.55; }
        float half0 = table(vF, soft, rag); if (half0 < 0.01) discard;
        float c = smoothstep(0.1, 0.96, seen(vF, soft, rag / soft)); if (c < 0.01) discard;
        float into = (vF.x - MID.x) * uSide + uD + rag, front = uSweep * (${(w / 2 + depth + 200).toFixed(1)} + uD), gone = uSweep > 0.0 ? smoothstep(front - 260.0, front, into) : 1.0;
        float high = vH, b = 0.5, light = 0.5;
        if (uRich > 0.0) {
          float up = log2(clamp(uEye.y * ${(1 / ws / 3000).toFixed(6)}, 1.0, 7.9)), za = exp2(floor(up)), k = smoothstep(0.25, 0.75, fract(up)); vec2 q = onSheet(ray, vH), go = vec2(-uT * 0.006, uT * 0.002 + vH * 0.013);
          vec4 n1 = texture2D(uNoise, q / (2600.0 * za) + go / za), n2 = texture2D(uNoise, q / (5200.0 * za) + go / za * 0.5); b = mix(n1.r, n2.r, k);
          vec2 s = uSun * 0.05; light = clamp(0.5 + (b - mix(texture2D(uNoise, q / (2600.0 * za) + go / za + s).r, texture2D(uNoise, q / (5200.0 * za) + go / za * 0.5 + s).r, k)) * 1.6, 0.0, 1.0);
          high += (texture2D(uNoise, q / 900.0 + go).g - 0.5) * 22.0; // its top is uneven: no straight waterline on a wall
        }
        float t = (0.2 + high * ${ws.toFixed(5)} - uEye.y) / ray.y; vec4 at = uFwd * vec4(uEye + ray * t, 1.0); gl_FragDepth = clamp(at.z / at.w * 0.5 + 0.5, 0.0, 1.0);
        float a = ${LOW_ON} * uOn * mix(1.0, 0.15 + 1.7 * b, uRich) * c * half0 * gone; if (a < 0.004) discard;
        gl_FragColor = vec4(mix(uMist, uLit, 0.15 + 0.75 * light) * uAir * uAir * uGain.x, a * uGain.y);
      }`; };
