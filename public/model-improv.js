// The look of a vehicle that a pioneer of the Freedom Fighters has stood up again (docs/packages/freiheitskaempfer.md): welded, bolted and lashed together
// from whatever was lying around. Nothing is guessed from the box of the vehicle: rays are shot at the real hull, every part sits on the surface that was hit,
// turned to its normal, and is hung on the moving part that was hit (a turret takes its patches along when it turns).
// Mismatched plates with rivets, weld seams with glowing spots, welded braces, spare tyres, sandbags, jerry cans, a barrel, slat armour, a searchlight,
// chains and rope, a crooked exhaust with a bent tip, an aerial with a rag, hand-painted tally marks, soot. The same unit (same id) always gets the same junk.
import * as THREE from 'three';

const PRIMER = ['#6b4a2a', '#7a7f83', '#556b3a', '#8a3b2a', '#3f5f7a', '#9a8a5a', '#35302c', '#a06a2c', '#b0a58a', '#5d3a2a'];
const mats = new Map(), geos = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); let m = mats.get(k); if (!m) { m = o.glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c, flatShading: true }); mats.set(k, m); } return m; };
const geo = (k, f) => { let g = geos.get(k); if (!g) { g = f(); geos.set(k, g); } return g; };
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1)), CYL = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 10)), TOR = () => geo('tor', () => new THREE.TorusGeometry(1, 0.28, 5, 12));
const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

/** Adds the improvised parts to a vehicle group (built at scale 1 and not yet placed: its matrix is the identity). */
export function improvise(group, seed) {
  group.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(group), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  if (!(sz.x > 0)) return;
  const meshes = []; group.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const r = rng((seed | 0) * 2654435761 + 7), rr = (a, b) => a + (b - a) * r(), pick = (a) => a[Math.floor(r() * a.length)];
  const h = sz.y, ray = new THREE.Raycaster(), UP = new THREE.Vector3(0, 1, 0);
  const part = (g, m, sx, sy, sz2) => { const o = new THREE.Mesh(g, m); o.scale.set(sx, sy, sz2); o.castShadow = true; return o; };
  const box = (col, sx, sy, sz2, x = 0, y = 0, z = 0, o = {}) => { const m = part(BOX(), mat(col, o), sx, sy, sz2); m.position.set(x, y, z); return m; };
  const cyl = (col, rad, len, axis = 'y') => { const m = part(CYL(), mat(col), rad, len, rad); if (axis === 'x') m.rotation.z = Math.PI / 2; if (axis === 'z') m.rotation.x = Math.PI / 2; return m; };
  /** One hit on the hull: from a random point of the box, straight in. Returns { p, n, host } (world, outwards) or null. */
  const hit1 = (face) => {
    const o = new THREE.Vector3(), d = new THREE.Vector3();
    if (face === 'side') { const s = r() < 0.5 ? 1 : -1; o.set(c.x + rr(-0.4, 0.4) * sz.x, bb.min.y + rr(0.15, 0.85) * h, c.z + s * sz.z); d.set(0, 0, -s); }
    else if (face === 'top') { o.set(c.x + rr(-0.4, 0.4) * sz.x, bb.max.y + h, c.z + rr(-0.35, 0.35) * sz.z); d.set(0, -1, 0); }
    else { const s = face === 'rear' ? -1 : 1; o.set(c.x + s * sz.x, bb.min.y + rr(0.15, 0.8) * h, c.z + rr(-0.35, 0.35) * sz.z); d.set(-s, 0, 0); }
    ray.set(o, d); const hs = ray.intersectObjects(meshes, false); if (!hs.length) return null;
    const x = hs[0], n = x.face.normal.clone().transformDirection(x.object.matrixWorld).normalize();
    if (x.object.parent?.userData.noJunk) return null; // a turning rotor (the DIY helicopter) gets no junk
    return { p: x.point.clone(), n, host: x.object.parent || group };
  };
  /** A hit whose surface is flat to an axis (so that a part lies flush): up to 6 tries. */
  const hit = (face) => { for (let i = 0; i < 6; i++) { const x = hit1(face); if (x && Math.max(Math.abs(x.n.x), Math.abs(x.n.y), Math.abs(x.n.z)) > 0.93) return x; } return null; };
  /** Puts `obj` (built with +z out of the surface, x along, y up) on a hit; stand: how far it stands off the hull; roll: turn about the normal. */
  const put = (hh, obj, stand = 0, roll = 0) => {
    const n = hh.n, x = new THREE.Vector3().crossVectors(UP, n); if (x.lengthSq() < 0.02) x.set(1, 0, 0); x.normalize();
    const y = new THREE.Vector3().crossVectors(n, x), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
    const host = hh.host, pw = new THREE.Quaternion(); host.getWorldQuaternion(pw);
    obj.position.copy(host.worldToLocal(hh.p.clone().addScaledVector(n, stand))); obj.quaternion.copy(pw.invert().multiply(q)); host.add(obj);
  };
  const plane = sz.z > 2.2 * sz.y; // an aeroplane (the bomber): far wider than high, so the parts are sized to half its height, and no tyres, sandbags or slat armour on it
  const F = (v) => v * (plane ? h * 0.5 : h);
  // ---- parts, built with the front of the part along +z ----
  const panel = () => {
    const g = new THREE.Group(), w = F(rr(0.14, 0.32)), ht = F(rr(0.1, 0.2)), col = pick(PRIMER);
    g.add(box('#1b1a18', w * 1.06, ht * 1.08, F(0.022), 0, 0, F(-0.004))); // dark edge: the weld seam round it
    g.add(box(col, w, ht, F(0.03), 0, 0, F(0.01)));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(box('#2a2926', F(0.016), F(0.016), F(0.014), sx * (w / 2 - F(0.03)), sy * (ht / 2 - F(0.03)), F(0.03))); // rivets
    if (r() < 0.55) { const b = rr(0.5, 1) * w; for (const s of [-1, 1]) { const m = box('#51321f', b * 1.08, F(0.014), F(0.012), 0, 0, F(0.034)); m.rotation.z = s * Math.atan2(ht, w); g.add(m); } } // welded cross brace
    if (r() < 0.5) { for (let i = 0; i < 4; i++) g.add(box('#ff9b3d', F(0.014), F(0.014), F(0.012), -w / 2 + (w * (i + 0.5)) / 4, ht / 2 + F(0.012), F(0.016), { glow: 1 })); } // fresh weld spots
    if (r() < 0.3) { g.add(box('#101010', w * 0.5, ht * 0.4, F(0.002), w * 0.15, -ht * 0.1, F(0.027))); } // soot
    return g;
  };
  const tallies = () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(box('#e8e2d0', F(0.012), F(0.1), F(0.006), (i - 1.5) * F(0.03), 0, 0)); const s = box('#e8e2d0', F(0.14), F(0.012), F(0.006), 0, 0, 0); s.rotation.z = 0.5; g.add(s); return g; }; // five-bar tally: kills
  const tyre = () => { const g = new THREE.Group(), R = F(rr(0.15, 0.19)); const t = part(TOR(), mat('#1a1a1a'), R, R, R * 2.2); g.add(t); const hub = cyl('#8a8d90', R * 0.5, F(0.04), 'z'); hub.position.z = F(0.02); g.add(hub); g.add(box('#2a2a2a', R * 0.7, R * 0.12, F(0.02), 0, 0, F(0.05))); return g; };
  const sandbags = () => { const g = new THREE.Group(), n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const b = part(BOX(), mat(pick(['#a89a6c', '#9a8d62', '#b3a578'])), F(0.15), F(0.075), F(0.09)); b.position.set((i - (n - 1) / 2) * F(0.14), F(0.04) + (i % 2) * F(0.01), 0); b.rotation.set(0, rr(-0.2, 0.2), 0); g.add(b); } return g; };
  const jerry = () => { const g = new THREE.Group(), col = pick(['#5b6b3a', '#7a2a22', '#6a5a2a']); g.add(box(col, F(0.1), F(0.13), F(0.05), 0, 0, F(0.025))); g.add(box('#222', F(0.025), F(0.025), F(0.03), F(0.03), F(0.075), F(0.04))); g.add(box('#222', F(0.07), F(0.012), F(0.012), 0, F(0.07), F(0.05))); return g; };
  const barrel = () => { const g = new THREE.Group(), R = F(0.085), L = F(0.22), b = cyl(pick(['#2f5f7a', '#7a3a22', '#4a4d50']), R, L, 'y'); b.position.z = R; g.add(b); for (const y of [-0.3, 0.3]) { const ring = cyl('#1c1c1c', R * 1.06, F(0.014), 'y'); ring.position.set(0, y * L, R); g.add(ring); } for (const x of [-1, 1]) { const rope = box('#8a7a52', F(0.012), F(0.012), R * 2.2, x * R * 0.55, 0, R); g.add(rope); } return g; };
  const slats = () => { const g = new THREE.Group(), w = F(rr(0.22, 0.32)), ht = F(rr(0.16, 0.24)); g.add(box('#2a2926', w, F(0.018), F(0.03), 0, ht / 2, 0)); g.add(box('#2a2926', w, F(0.018), F(0.03), 0, -ht / 2, 0)); const n = 7; for (let i = 0; i < n; i++) g.add(box(i % 3 ? '#5a4a36' : '#6b5a3a', F(0.016), ht, F(0.02), -w / 2 + (w * (i + 0.5)) / n, 0, 0)); return g; };
  const light = () => { const g = new THREE.Group(); const b = cyl('#3a3b3c', F(0.05), F(0.08), 'z'); b.position.z = F(0.06); g.add(b); const l = cyl('#ffe7a0', F(0.04), F(0.01), 'z'); l.position.z = F(0.105); l.material = mat('#ffe7a0', { glow: 1 }); g.add(l); g.add(box('#2a2926', F(0.03), F(0.03), F(0.04), 0, -F(0.04), F(0.02))); return g; };
  const chain = () => { const g = new THREE.Group(), n = 6; for (let i = 0; i < n; i++) { const link = part(TOR(), mat('#3a3a3c'), F(0.018), F(0.018), F(0.03)); link.position.set(F(Math.sin(i * 0.8) * 0.01), -i * F(0.03), F(0.01)); link.rotation.y = i % 2 ? 1.4 : 0; g.add(link); } return g; };
  const coil = () => { const g = new THREE.Group(), t = part(TOR(), mat('#8a7a52'), F(0.07), F(0.07), F(0.18)); t.position.z = F(0.03); g.add(t); g.add(box('#8a7a52', F(0.1), F(0.012), F(0.012), 0, -F(0.07), F(0.05))); return g; };
  const planks = () => { const g = new THREE.Group(), n = 3 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const p = box(pick(['#8a6a3a', '#7a5a30', '#9a7a48']), F(rr(0.3, 0.5)), F(0.02), F(0.07), rr(-0.04, 0.04) * h, F(0.018) * i, (i - n / 2) * F(0.075)); p.rotation.y = rr(-0.25, 0.25); g.add(p); } for (const x of [-0.12, 0.12]) g.add(box('#7a5a30', F(0.012), F(0.012 + 0.02 * n), F(0.2), x * h, F(0.02) * n / 2, 0)); return g; };
  // ---- placing ----
  const nPanels = (plane ? 26 : 14) + Math.floor(r() * 6);
  for (let i = 0; i < nPanels; i++) { const hh = hit(r() < 0.6 ? 'side' : r() < 0.7 ? 'top' : r() < 0.5 ? 'rear' : 'front'); if (hh) put(hh, panel(), F(0.004), hh.n.y > 0.8 ? rr(0, 6.28) : rr(-0.18, 0.18)); }
  if (!plane) {
    for (let i = 0; i < 3; i++) { const hh = hit('side'); if (hh && Math.abs(hh.n.y) < 0.5) put(hh, tyre(), F(0.05), rr(0, 6.28)); }
    { const hh = hit('rear'); if (hh) put(hh, tyre(), F(0.05), rr(0, 6.28)); }
    for (let i = 0; i < 2; i++) { const hh = hit('top'); if (hh && hh.n.y > 0.6) put(hh, sandbags(), 0, rr(-0.5, 0.5)); }
  }
  for (let i = 0; i < 3; i++) { const hh = hit(r() < 0.5 ? 'rear' : 'side'); if (hh && Math.abs(hh.n.y) < 0.6) put(hh, jerry(), F(0.012), rr(-0.15, 0.15)); }
  if (!plane) { const hh = hit('top'); if (hh && hh.n.y > 0.6) put(hh, barrel(), 0, rr(0, 6.28)); }
  { const hh = hit('top'); if (hh && hh.n.y > 0.6) put(hh, planks(), F(0.01), rr(0, 6.28)); }
  if (!plane) for (let i = 0; i < 2; i++) { const hh = hit(i ? 'rear' : 'side'); if (hh && Math.abs(hh.n.y) < 0.5) put(hh, slats(), F(0.035), 0); }
  { const hh = hit('top'); if (hh && hh.n.y > 0.6) put(hh, light(), 0, rr(0, 6.28)); }
  for (let i = 0; i < 2; i++) { const hh = hit('side'); if (hh && Math.abs(hh.n.y) < 0.5) put(hh, chain(), F(0.02), 0); }
  { const hh = hit('side'); if (hh && Math.abs(hh.n.y) < 0.5) put(hh, coil(), F(0.02), 0); }
  { const hh = hit('side'); if (hh && Math.abs(hh.n.y) < 0.5) put(hh, tallies(), F(0.01), 0); }
  // a crooked exhaust with a bent tip and an aerial with a rag, both on the top
  { const hh = hit('top'); if (hh && hh.n.y > 0.6) { const g = new THREE.Group(), a = cyl('#4a4d50', F(0.035), F(0.34), 'y'); a.position.set(0, F(0.17), 0); a.rotation.z = 0.16; g.add(a); const t = cyl('#4a4d50', F(0.04), F(0.1), 'x'); t.position.set(F(0.09), F(0.34), 0); g.add(t); const cap = box('#1a1a1a', F(0.07), F(0.02), F(0.07), 0, F(0.355), 0); g.add(cap); const g2 = new THREE.Group(); g2.add(g); const ex = new THREE.Group(); ex.add(g2); ex.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(ex); put(hh, w, 0, 0); } }
  { const hh = hit('top'); if (hh && hh.n.y > 0.6) { const g = new THREE.Group(), a = cyl('#222', F(0.008), F(0.7), 'y'); a.position.y = F(0.35); a.rotation.z = -0.12; g.add(a); g.add(box('#b3402e', F(0.1), F(0.07), F(0.006), F(0.06), F(0.66), 0)); g.add(box('#e8e2d0', F(0.06), F(0.05), F(0.006), F(0.14), F(0.64), 0)); const ex = new THREE.Group(); ex.add(g); ex.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(ex); put(hh, w, 0, 0); } }
}
