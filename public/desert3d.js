// desert3d.js - the second look of the game ("desert war"): a staked-out field on open sand instead of the hologram table.
// Only the surroundings and the ground change; the unit models and how they move stay as they are (render3d.js decides what is shown).
//   mkbgDesert(k)               sand texture of the ground (blotches, wind ripples, pebbles, tyre tracks)
//   paintGroundDesert(ctx,bg,ME,k)  zone tints, tape line, chalk centre line, target zones, packed earth under the bases
//   buildDesert(k)              { field, env }: berm, stakes and tape around the field (field), wide sand plain with rocks and dunes (env)
//   skyTexture()                the gradient behind everything
// k carries the numbers and helpers of render3d.js (sizes, outline, loft, zoneTint, current colours), so nothing is defined twice.
import * as THREE from 'three';

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const DESERT = {
  fog: 0xe6c993, // the haze at the edge of the plain: also the colour the plain fades into
  sun: 0xffd9a0, sky: 0xffe2b0, ground: 0xb8854a,
};

/** Sand texture of the field: soft blotches, wind ripples, pebbles, two faint tyre tracks along the field. */
export function mkbgDesert(k) {
  const B = document.createElement('canvas'); B.width = k.TW; B.height = k.TH;
  const c = B.getContext('2d'), rnd = seeded(31);
  c.scale(k.TS, k.TS);
  c.fillStyle = '#cfa96e'; c.fillRect(0, 0, k.GW, k.GH);
  for (let i = 0; i < 1100; i++) { // soft blotches of lighter and darker sand
    const x = rnd() * k.GW, y = rnd() * k.GH, r = 50 + rnd() * 240;
    c.fillStyle = rnd() < 0.5 ? `rgba(236,205,150,${0.05 + rnd() * 0.08})` : `rgba(150,108,58,${0.05 + rnd() * 0.08})`;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.lineCap = 'round';
  for (let i = 0; i < 900; i++) { // wind ripples: short flat arcs, light on top, dark underneath
    const x = rnd() * k.GW, y = rnd() * k.GH, len = 60 + rnd() * 200, bend = (rnd() - 0.5) * 40;
    c.lineWidth = 3 + rnd() * 3;
    c.strokeStyle = 'rgba(245,225,176,.16)'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len / 2, y + bend, x + len, y); c.stroke();
    c.strokeStyle = 'rgba(120,84,40,.12)'; c.beginPath(); c.moveTo(x, y + 7); c.quadraticCurveTo(x + len / 2, y + 7 + bend, x + len, y + 7); c.stroke();
  }
  for (let i = 0; i < 3500; i++) { // pebbles
    const x = rnd() * k.GW, y = rnd() * k.GH, r = 2 + rnd() * 4;
    c.fillStyle = rnd() < 0.5 ? 'rgba(90,62,32,.30)' : 'rgba(250,236,200,.28)';
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.strokeStyle = 'rgba(90,62,32,.13)'; c.lineWidth = 11; // two pairs of tyre tracks running along the field
  for (const fy of [0.3, 0.72]) for (const off of [-26, 26]) {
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
  ctx.fillStyle = 'rgba(100,66,30,.30)'; ctx.beginPath(); ctx.rect(-1600, -1600, W + 3200, H + 3200); ctx.rect(0, 0, W, H); ctx.fill('evenodd'); // trampled, darker ground outside the field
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

function sandTile() { // small seamless-ish sand texture for the wide plain, repeated
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), rnd = seeded(5);
  g.fillStyle = '#cba667'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 14 + rnd() * 60;
    for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { // drawn shifted by one tile so the edges meet
      g.fillStyle = rnd() < 0.5 ? 'rgba(238,208,154,.10)' : 'rgba(140,100,52,.10)';
      g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** Everything around the field. field: berm, stakes, tape (fixed to the field); env: the sand plain with rocks and dunes. */
export function buildDesert(k) {
  const { outline, loft, HX, HZ } = k;
  const field = new THREE.Group(), env = new THREE.Group(), rnd = seeded(404);
  const sand = new THREE.MeshLambertMaterial({ color: 0xc9a468 });
  const dirt = new THREE.MeshLambertMaterial({ color: 0x9a7444 });
  // the plain: a huge disc below the field, fading into the haze
  const tile = sandTile(); tile.repeat.set(70, 70);
  const plain = new THREE.Mesh(new THREE.CircleGeometry(1100, 64), new THREE.MeshLambertMaterial({ map: tile }));
  plain.rotation.x = -Math.PI / 2; plain.position.y = -0.5; plain.receiveShadow = true; env.add(plain);
  // low earth wall around the field (the berm), a thin dark foot line where it meets the plain
  const berm = new THREE.Mesh(loft(outline(1, 14), [{ y: -0.5, s: 1.035 }, { y: 0.08, s: 1.008 }, { y: 0.24, s: 1.0 }], 0.012, 11), dirt);
  berm.castShadow = true; berm.receiveShadow = true; field.add(berm);
  // stakes with a red-white tape and a lower rope
  const pts = new THREE.CatmullRomCurve3(outline(1.02, 10).map(([x, z]) => new THREE.Vector3(x, 0.2, z)), true);
  const N = 120, stakeH = 1.7;
  const stakes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, stakeH, 0.16), new THREE.MeshLambertMaterial({ color: 0x6f4d2a }), N);
  stakes.castShadow = true;
  const tapes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.24, 0.03), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const tapeLow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 0.05), new THREE.MeshLambertMaterial({ color: 0x3a2a18 }), N);
  const P = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < N; i++) P.push(pts.getPointAt(i / N));
  const red = new THREE.Color(0xd23a2a), white = new THREE.Color(0xf4efe2);
  for (let i = 0; i < N; i++) {
    const a = P[i], b = P[(i + 1) % N];
    q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.12, rnd() * 6.28, (rnd() - 0.5) * 0.12));
    m4.compose(v.set(a.x, a.y + stakeH / 2 - 0.2, a.z), q, sc); stakes.setMatrixAt(i, m4);
    const len = a.distanceTo(b), ang = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (const [mesh, y, col] of [[tapes, 1.2, i % 2 ? red : white], [tapeLow, 0.62, null]]) {
      q.setFromEuler(new THREE.Euler(0, ang, 0));
      m4.compose(v.set((a.x + b.x) / 2, a.y + y, (a.z + b.z) / 2), q, sc.set(len, 1, 1)); mesh.setMatrixAt(i, m4); sc.set(1, 1, 1);
      if (col) mesh.setColorAt(i, col);
    }
  }
  field.add(stakes, tapes, tapeLow);
  // rocks around the field, dunes further out
  const rockGeo = new THREE.IcosahedronGeometry(1, 0), rockMat = new THREE.MeshLambertMaterial({ color: 0x8c6a42, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 90);
  const inField = (x, z) => Math.abs(x) < HX * 1.1 && Math.abs(z) < HZ * 1.25;
  for (let i = 0, n = 0; n < 90 && i < 2000; i++) {
    const a = rnd() * 6.283, r = 40 + rnd() * rnd() * 420, x = Math.cos(a) * r * 1.6, z = Math.sin(a) * r;
    if (inField(x, z)) continue;
    const s = 0.8 + rnd() * rnd() * 5;
    q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); m4.compose(v.set(x, -0.3 + s * 0.15, z), q, sc.set(s * 1.3, s * 0.7, s)); sc.set(1, 1, 1);
    rocks.setMatrixAt(n, m4); rocks.setColorAt(n, new THREE.Color().setHSL(0.08 + rnd() * 0.03, 0.3, 0.3 + rnd() * 0.16)); n++;
  }
  rocks.castShadow = true; env.add(rocks);
  const duneMat = new THREE.MeshLambertMaterial({ color: 0xd2ae70 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + rnd() * 0.3, r = 180 + rnd() * 500;
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), duneMat);
    d.scale.set(60 + rnd() * 110, 8 + rnd() * 14, 40 + rnd() * 70); d.position.set(Math.cos(a) * r * 1.5, -0.5, Math.sin(a) * r); d.rotation.y = rnd() * 3;
    env.add(d);
  }
  field.visible = env.visible = false;
  return { field, env };
}
