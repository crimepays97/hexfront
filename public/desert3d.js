// desert3d.js - the second look of the game ("desert war"): a staked-out field on open sand instead of the hologram table.
// Only the surroundings and the ground change; the unit models and how they move stay as they are (render3d.js decides what is shown).
//   mkbgDesert(k)               sand texture of the ground (blotches, wind ripples, pebbles, tyre tracks)
//   paintGroundDesert(ctx,bg,ME,k)  zone tints, tape line, chalk centre line, target zones, packed earth under the bases
//   buildDesert(k)              { field, env }: berm and barbed wire fence around the field (field), wide sand plain with rocks and dunes (env)
//   skyTexture()                the gradient behind everything
// k carries the numbers and helpers of render3d.js (sizes, outline, loft, zoneTint, current colours), so nothing is defined twice.
import * as THREE from 'three';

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
  c.lineCap = 'round';
  for (let p = 0; p < 55; p++) { // dune ripples: groups of parallel wavy lines, the lee side darker
    const cx = rnd() * k.GW, cy = rnd() * k.GH, ang = R(-0.35, 0.35) + (rnd() < 0.5 ? 0 : 1.1), len = R(500, 1500), rows = Math.floor(R(5, 14)), gap = R(55, 90);
    c.save(); c.translate(cx, cy); c.rotate(ang);
    for (let r = 0; r < rows; r++) {
      const y0 = (r - rows / 2) * gap, ph = rnd() * 6, amp = R(8, 26);
      for (const [dy, col, w] of [[0, 'rgba(246,236,208,.20)', R(12, 20)], [16, 'rgba(110,86,54,.15)', R(12, 18)]]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath();
        for (let x = -len / 2; x <= len / 2; x += 60) { const y = y0 + dy + Math.sin(x / 190 + ph) * amp; x === -len / 2 ? c.moveTo(x, y) : c.lineTo(x, y); }
        c.stroke();
      }
    }
    c.restore();
  }
  for (let p = 0; p < 16; p++) { // cracked dry ground: a random walk that splits
    const cx = rnd() * k.GW, cy = rnd() * k.GH;
    c.strokeStyle = 'rgba(96,74,46,.22)'; c.lineWidth = 9;
    for (let i = 0; i < 26; i++) {
      let x = cx + R(-300, 300), y = cy + R(-200, 200), a = R(0, 6.3);
      c.beginPath(); c.moveTo(x, y);
      for (let j = 0; j < 7; j++) { a += R(-0.7, 0.7); x += Math.cos(a) * R(25, 55); y += Math.sin(a) * R(25, 55); c.lineTo(x, y); }
      c.stroke();
    }
  }
  for (let i = 0; i < 2600; i++) { // pebbles with a small shadow
    const x = rnd() * k.GW, y = rnd() * k.GH, r = R(7, 17), sh = rnd() < 0.5;
    c.fillStyle = 'rgba(70,54,34,.28)'; c.beginPath(); c.ellipse(x + r * 0.5, y + r * 0.5, r, r * 0.7, 0, 0, 7); c.fill();
    c.fillStyle = sh ? 'rgba(150,132,104,.7)' : 'rgba(188,168,132,.7)'; c.beginPath(); c.ellipse(x, y, r, r * 0.75, 0, 0, 7); c.fill();
  }
  for (let i = 0; i < 380; i++) { // dry tufts
    const x = rnd() * k.GW, y = rnd() * k.GH;
    c.strokeStyle = rnd() < 0.5 ? 'rgba(112,102,58,.75)' : 'rgba(146,126,74,.75)'; c.lineWidth = 8;
    for (let j = 0; j < 6; j++) { const a = -1.57 + R(-0.8, 0.8), l = R(22, 48); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  }
  c.strokeStyle = 'rgba(88,66,40,.14)'; c.lineWidth = 22; // two pairs of tyre tracks along the field
  for (const fy of [0.3, 0.72]) for (const off of [-34, 34]) {
    c.beginPath();
    for (let x = 0; x <= k.GW; x += 160) { const y = fy * k.H - k.OY + off + Math.sin(x / 700 + fy * 9) * 38; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
  }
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
  ctx.fillStyle = 'rgba(96,76,50,.28)'; ctx.beginPath(); ctx.rect(-1600, -1600, W + 3200, H + 3200); ctx.rect(0, 0, W, H); ctx.fill('evenodd'); // trampled, darker ground outside the field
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

function sandTile() { // sand texture of the wide plain, repeated: grain, soft patches and a few ripples, edges drawn shifted so the tiles meet
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), rnd = seeded(5), R = (a, b) => a + rnd() * (b - a);
  g.fillStyle = '#c9b087'; g.fillRect(0, 0, 512, 512);
  const wrap = (fn) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) fn(dx, dy); };
  for (let i = 0; i < 150; i++) { const x = rnd() * 512, y = rnd() * 512, r = R(30, 110), col = rnd() < 0.5 ? 'rgba(238,224,190,.10)' : 'rgba(138,112,76,.10)';
    wrap((dx, dy) => { g.fillStyle = col; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }); }
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = rnd() * 512, y = rnd() * 512, len = R(60, 170), ph = rnd() * 6;
    wrap((dx, dy) => { for (const [oy, col] of [[0, 'rgba(246,236,208,.20)'], [3, 'rgba(110,86,54,.16)']]) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
      for (let t = 0; t <= len; t += 10) { const yy = y + dy + oy + Math.sin(t / 22 + ph) * 3; t ? g.lineTo(x + dx + t, yy) : g.moveTo(x + dx + t, yy); } g.stroke(); } }); }
  for (let i = 0; i < 2400; i++) { const x = rnd() * 512, y = rnd() * 512; g.fillStyle = rnd() < 0.5 ? 'rgba(250,240,214,.30)' : 'rgba(96,76,48,.30)'; g.fillRect(x, y, 1.4, 1.4); } // grain
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** Everything around the field. field: berm, barbed wire fence (fixed to the field); env: the sand plain with rocks and dunes. */
export function buildDesert(k) {
  const { outline, loft, HX, HZ } = k;
  const field = new THREE.Group(), env = new THREE.Group(), rnd = seeded(404);
  const sand = new THREE.MeshLambertMaterial({ color: 0xc9a468 });
  const dirt = new THREE.MeshLambertMaterial({ color: 0xa28b62 });
  const PY = -0.14; // height of the plain under the field
  // the plain: a huge disc below the field, fading into the haze
  const tile = sandTile(); tile.repeat.set(70, 70);
  const plain = new THREE.Mesh(new THREE.CircleGeometry(1100, 64), new THREE.MeshLambertMaterial({ map: tile }));
  plain.rotation.x = -Math.PI / 2; plain.position.y = PY; plain.receiveShadow = true; env.add(plain);
  // low earth bank around the field (the berm)
  const berm = new THREE.Mesh(loft(outline(1, 14), [{ y: PY, s: 1.02 }, { y: 0.03, s: 1.006 }, { y: 0.07, s: 1.0 }], 0.01, 11), dirt);
  berm.castShadow = true; berm.receiveShadow = true; field.add(berm);
  // barbed wire fence: low posts every ~1.2 units, three strands, barbs in pairs along the strands
  const curve = new THREE.CatmullRomCurve3(outline(1.025, 10).map(([x, z]) => new THREE.Vector3(x, 0.05, z)), true);
  const N = 230, POST = 0.55, STR = [0.2, 0.36, 0.52], len = curve.getLength();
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
  field.add(posts, ...wires, barbs);
  // rocks around the field, dunes further out
  const rockGeo = new THREE.IcosahedronGeometry(1, 0), rockMat = new THREE.MeshLambertMaterial({ color: 0x8a7a64, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 90);
  const inField = (x, z) => Math.abs(x) < HX * 1.1 && Math.abs(z) < HZ * 1.25;
  for (let i = 0, n = 0; n < 90 && i < 2000; i++) {
    const a = rnd() * 6.283, r = 40 + rnd() * rnd() * 420, x = Math.cos(a) * r * 1.6, z = Math.sin(a) * r;
    if (inField(x, z)) continue;
    const s = 0.8 + rnd() * rnd() * 5;
    q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); m4.compose(v.set(x, -0.3 + s * 0.15, z), q, sc.set(s * 1.3, s * 0.7, s)); sc.set(1, 1, 1);
    rocks.setMatrixAt(n, m4); rocks.setColorAt(n, new THREE.Color().setHSL(0.09 + rnd() * 0.03, 0.16 + rnd() * 0.1, 0.3 + rnd() * 0.16)); n++;
  }
  rocks.castShadow = true; env.add(rocks);
  const duneMat = new THREE.MeshLambertMaterial({ color: 0xd0bb92 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + rnd() * 0.3, r = 180 + rnd() * 500;
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), duneMat);
    d.scale.set(60 + rnd() * 110, 8 + rnd() * 14, 40 + rnd() * 70); d.position.set(Math.cos(a) * r * 1.5, PY, Math.sin(a) * r); d.rotation.y = rnd() * 3;
    env.add(d);
  }
  field.visible = env.visible = false;
  return { field, env };
}
