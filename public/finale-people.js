// finale-people.js - what the people of the closing scenes share (laboratory: finale-lab.js, gaming room: finale-gamer.js): head with face and hair, hands with fingers, an arm that follows its hand. In metres.
import * as THREE from 'three';
import { ease, lerp, mesh, ball, cyl, box, elbow, V } from './finale-kit.js';

/** std, glow: the materials of the scene (matFactory of finale-kit.js, or plain ones). */
export function makePeople(std, glow) {
  const add = (g, m, x, y, z, p) => mesh(g, m, x, y, z, p), black = std({ color: 0x0d1013, roughness: 0.35 });
  /** A head of unit size, narrower at jaw and chin. */
  const shape = (x, y, z) => { const d = Math.max(0, -y), c = Math.max(0, z) * d; return [x * (0.078 - 0.026 * d ** 1.5), y * 0.118, z * (0.097 - 0.02 * d) + c * 0.012]; };
  function skull() { const g = new THREE.SphereGeometry(1, 36, 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g; }
  /** Hair: a shell over the skull. low(a): how far down it goes (angle from the crown) in the direction a (0 = face, PI = back of the head), top: where it begins (a bald crown), thick. */
  function hair(low, thick, top = () => 0) { const P = [], I = [], na = 72, nt = 16; for (let i = 0; i <= na; i++) { const a = i / na * Math.PI * 2 - Math.PI, l = low(Math.abs(a)), t0 = top(Math.abs(a)); for (let j = 0; j <= nt; j++) { const v = j / nt, t = lerp(t0, l, v), e = Math.min(1, (1 - v) * 5) * Math.min(1, t0 ? v * 6 : 1), k = 1 + thick * (0.25 + 0.75 * e) * (1 + 0.16 * Math.sin(a * 23 + t * 5) + 0.1 * Math.sin(a * 51)); const [x, y, z] = shape(Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)); P.push(x * k, y * k + 0.002, z * k); if (i < na && j < nt) { const q = i * (nt + 1) + j; I.push(q, q + 1, q + nt + 1, q + 1, q + nt + 2, q + nt + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  const lens = std({ color: 0xcfe9f5, roughness: 0.05, transparent: true, opacity: 0.1 }), shine = glow({ color: 0xffffff });
  function hand(m, side) { // fingers along +z, back of the hand up
    const h = new THREE.Group(); add(ball(0.04, 3), m, 0, 0, 0.03, h).scale.set(0.95, 0.42, 1.15); const fs = []; for (let i = 0; i < 4; i++) { const f = new THREE.Group(), f2 = new THREE.Group(), l = [0.04, 0.046, 0.043, 0.034][i]; f.position.set((i - 1.5) * 0.0185 * -side, 0, 0.066); h.add(f); const r = 0.0092, a = add(new THREE.CapsuleGeometry(r, l * 0.8, 3, 8), m, 0, 0, l * 0.5, f); a.rotation.x = Math.PI / 2; f2.position.z = l; f.add(f2); const b = add(new THREE.CapsuleGeometry(r * 0.9, l * 0.65, 3, 8), m, 0, 0, l * 0.42, f2); b.rotation.x = Math.PI / 2; fs.push([f, f2]); }
    const t = new THREE.Group(); t.position.set(side * -0.032 * -1, -0.004, 0.012); t.rotation.y = side * 0.75; h.add(t); const c = add(new THREE.CapsuleGeometry(0.011, 0.045, 3, 8), m, 0, 0, 0.032, t); c.rotation.x = Math.PI / 2; return { h, fs, t };
  }
  const lath = (l, a0 = 0, a1 = Math.PI * 2, n = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(l.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30), n, a0, a1);
  /** Neck, head and face on the upper body T. o: { skin, hair, style, low (hairline of its own, see hair), beard (true or how thick), glasses, iris, lip } */
  function head(o, T, skin, hairM, shirt) {
    add(cyl(0.05, 0.058, 0.12, 18), skin, 0, 0.625, 0.0, T); const cr = add(new THREE.TorusGeometry(0.064, 0.013, 8, 24), shirt, 0, 0.592, 0.002, T); cr.rotation.x = Math.PI / 2 + 0.15;
    const H = new THREE.Group(); H.position.set(0, 0.67, 0.0); T.add(H); const F = new THREE.Group(); F.position.set(0, 0.1, 0.018); H.add(F); add(skull(), skin, 0, 0, 0, F); // the head turns about the top of the neck
    { const n = add(new THREE.ConeGeometry(0.0155, 0.042, 10), skin, 0, -0.008, 0.099, F); n.rotation.x = -0.28; n.scale.z = 0.85; add(ball(0.0115, 2), skin, 0, -0.026, 0.104, F).scale.set(1.25, 0.8, 0.9); for (const s of [-1, 1]) { const e = add(ball(0.024, 3), skin, s * 0.077, -0.005, -0.004, F); e.scale.set(0.35, 1.15, 0.75); } }
    const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.031, 0.017, 0.0815); e.rotation.y = s * 0.24; F.add(e); add(ball(0.0145, 3), std({ color: 0xf7f7f2, roughness: 0.2 }), 0, 0, 0, e).scale.set(1.1, 0.72, 0.55); const p = new THREE.Group(); e.add(p); add(ball(0.0072, 2), std({ color: o.iris ?? 0x4a3420, roughness: 0.2 }), 0, 0, 0.0048, p).scale.z = 0.55; add(ball(0.004, 2), black, 0, 0, 0.0082, p).scale.z = 0.4; add(ball(0.0014, 1), shine, 0.002, 0.003, 0.0098, p); const b = add(new THREE.CapsuleGeometry(0.0036, 0.024, 3, 8), hairM, s * 0.001, 0.021, 0.008, e); b.rotation.z = Math.PI / 2 - s * 0.12; return { e, p, b }; });
    const lip = add(new THREE.CapsuleGeometry(0.0046, 0.026, 4, 10), std({ color: o.lip ?? 0xa85f52, roughness: 0.6 }), 0, -0.056, 0.0815, F); lip.rotation.z = Math.PI / 2;
    const S = o.style, side = (a, f, m, b) => (a < 1.2 ? lerp(f, m, ease((a - 0.5) / 0.7)) : lerp(m, b, ease((a - 1.5) / 0.6)));
    if (o.low) add(hair(o.low, o.thick ?? 0.12), hairM, 0, 0, 0, F); else if (S === 'bald') add(hair((a) => side(a, 1.45, 1.75, 2.15), 0.07, (a) => side(a, 1.44, 1.2, 1.15)), hairM, 0, 0, 0, F); else add(hair((a) => side(a, S === 'short' ? 0.92 : 0.98, S === 'bob' ? 1.9 : 1.55, S === 'bob' ? 2.35 : 2.2), S === 'short' ? 0.13 : 0.16), hairM, 0, 0, 0, F);
    if (S === 'bun') { add(ball(0.045, 3), hairM, 0, 0.06, -0.12, F).scale.set(1, 0.95, 0.8); add(new THREE.TorusGeometry(0.03, 0.007, 6, 18), std({ color: 0x2f7fd0 }), 0, 0.05, -0.098, F); }
    if (S === 'bob') { const c = lath([[0.09, -0.115], [0.1, -0.07], [0.098, 0.0], [0.088, 0.05]], 1.05, Math.PI * 2 - 2.1, 48); add(c, hairM, 0, 0, -0.006, F).scale.z = 1.08; }
    if (o.beard) { const b = skull(), q = b.attributes.position, idx = b.index.array, I = []; for (let i = 0; i < idx.length; i += 3) { let k = 1; for (let j = 0; j < 3; j++) { const v = idx[i + j], y = q.getY(v), z = q.getZ(v); if (y > -0.028 - Math.max(0, z - 0.05) * 0.35 || z < -0.02) k = 0; } if (k) I.push(idx[i], idx[i + 1], idx[i + 2]); } b.setIndex(I); add(b, hairM, 0, 0, 0, F).scale.set(...(o.beard === true ? [1.07, 1.05, 1.06] : [1 + o.beard, 1 + o.beard * 0.7, 1 + o.beard])); add(new THREE.CapsuleGeometry(0.006, 0.034, 3, 8), hairM, 0, -0.044, 0.091, F).rotation.z = Math.PI / 2; lip.position.z += 0.007; }
    if (o.glasses) { const m = std({ color: o.glasses, roughness: 0.3, metalness: 0.3 }); for (const s of [-1, 1]) { const r = add(new THREE.TorusGeometry(0.0225, 0.0021, 8, 28), m, s * 0.031, 0.014, 0.1, F); r.rotation.y = s * 0.15; add(new THREE.CircleGeometry(0.022, 24), lens, s * 0.031, 0.014, 0.1, F).rotation.y = s * 0.15; const a = add(box(0.002, 0.004, 0.1), m, s * 0.066, 0.016, 0.052, F); a.rotation.y = s * -0.24; } add(box(0.018, 0.003, 0.003), m, 0, 0.018, 0.103, F); }
    return { H, F, eyes, lip };
  }
  const a = V(0, 0, 0), e = V(0, 0, 0), d = V(0, 0, 0), up = V(0, 0, 0), X = V(0, 0, 0), Z = V(0, 0, 0), mt = new THREE.Matrix4(), pole = V(0, 0, 0);
  /** The hand of arm i of p at b (in the space of the upper body), fingers along dir, back of the hand towards back; grip 0..1 bends the fingers. p: { arms: [{ s, N: hand, up, lo, el, cu }], w } */
  function limb(p, i, b, dir, back, grip) {
    const A = p.arms[i], s = A.s; a.set(s * 0.172 * p.w, 0.475, 0); pole.set(s * 0.75, -1, -0.35); elbow(a, b, 0.29, 0.265, pole, e); A.up(a, e); A.lo(e, b); A.el.position.copy(e); d.subVectors(b, e).normalize(); A.cu(X.copy(b).addScaledVector(d, -0.03), Z.copy(b).addScaledVector(d, 0.006));
    Z.copy(dir).normalize(); X.crossVectors(back, Z).normalize(); up.crossVectors(Z, X); A.N.h.position.copy(b); A.N.h.quaternion.setFromRotationMatrix(mt.makeBasis(X, up, Z)); for (const [f, g] of A.N.fs) { f.rotation.x = grip * 1.1; g.rotation.x = grip * 1.35; } A.N.t.rotation.x = grip * 0.5;
  }
  return { skull, hair, hand, lath, head, limb };
}
