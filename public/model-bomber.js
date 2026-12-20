// model-bomber.js - the heavy bomber, modelled on the Boeing B-17 Flying Fortress: slender faceted fuselage with a glazed nose and its gunner,
// flight deck greenhouse, top turret, ball turret under the belly, waist windows, tail gunner in a glass cone, straight tapered wings with
// four radial engines (two per wing, each with a three-blade propeller that spins), tall fin and tailplane, bomb bay with two doors.
// Built with parts() (faceted hulls, hard edges), see docs/packages/welt-stilsprache.md. Units are field units (x forward, y sideways, z height).
// The airframe is built in four rigid sections (front fuselage, tail, left wing, right wing) so that the wreck can break the machine apart
// (buildWreck in models3d.js): every section is a holder turning about its own pivot.
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const Z = 26; // flying height of the centre line (the same as the helicopter, so the climb over houses in render3d.js fits)
const GLASS = '#2d5a70'; // lighter than the helicopter's glass: the nose is large and would read as a black hole
const SPAN = 40, PR = 5.6; // half span, propeller radius
const ENG = [{ y: 10, fx: 9.8 }, { y: 22.5, fx: 7.8 }]; // engine positions along one wing: y, x of the cowl front
const BAY_X = 8, BAY_W = 1.75; // half length of the bomb bay, half width (= width of one door)
const SPLIT = -16; // the break between the front fuselage and the tail

// wing geometry along the span: leading and trailing edge, centre height and thickness (linear between the stations)
const WSTA = [[2.4, 8.0, -7.0, -1.9, 3.0], [20, 4.8, -5.2, -1.7, 1.9], [37, 1.4, -3.6, -1.1, 0.8], [SPAN, 1.0, -3.4, -1.0, 0.5]];
const wingAt = (y) => {
  let i = 0; while (i < WSTA.length - 2 && y > WSTA[i + 1][0]) i++;
  const a = WSTA[i], b = WSTA[i + 1], f = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
  return { le: a[1] + (b[1] - a[1]) * f, te: a[2] + (b[2] - a[2]) * f, zc: a[3] + (b[3] - a[3]) * f, th: a[4] + (b[4] - a[4]) * f };
};

/** Builds the bomber into group g. Returns { props } (four propeller groups, turned every frame), { bay } (two door groups), { sec } (rigid sections for the wreck) and pose(u, t, m). */
export function buildBomber({ g, mat, S, sh }) {
  const B = '#6a7058', A = sh.C, D = '#4b5040', /* military paint (Ben 21.12.2026): olive body, the team colour only in the details (A) */ K = PAL.BLACK, M = PAL.STEEL, G = PAL.GUN;

  // an octagonal cross-section at x (half width hw, bottom zb, top zt): flat belly, widest at mid height, narrower roof
  const sec = (x, hw, zb, zt) => {
    const h = zt - zb;
    return [[x, -hw * 0.6, zb], [x, hw * 0.6, zb], [x, -hw, zb + 0.28 * h], [x, hw, zb + 0.28 * h], [x, -hw, zb + 0.66 * h], [x, hw, zb + 0.66 * h], [x, -hw * 0.66, zt], [x, hw * 0.66, zt]];
  };
  const loft = (P, st, cols) => { for (let i = 0; i < st.length - 1; i++) P.hull([...sec(...st[i]), ...sec(...st[i + 1])], Array.isArray(cols) ? cols[i] : cols); };
  const FUS = [[27, 0.5, -1.6, 1.4], [24.5, 1.5, -2.6, 2.8], [21, 2.3, -3.1, 3.8], [16, 2.8, -3.5, 4.4], [4, 3.0, -3.6, 4.2], [-8, 2.8, -3.4, 3.7], [SPLIT, 2.2, -2.8, 3.1], [-24, 1.5, -2.0, 2.6], [-32, 0.5, -0.8, 1.5]];
  const iSplit = FUS.findIndex((s) => s[0] === SPLIT);

  // a rigid section: its meshes sit in `inner`, the holder turns about the pivot (three.js position of the pivot, field x, y, z above the centre line)
  const section = (px, py, pz) => {
    const holder = new THREE.Group(), inner = new THREE.Group(), hp = new THREE.Vector3(px * S, (Z + pz) * S, py * S);
    holder.position.copy(hp); inner.position.copy(hp).multiplyScalar(-1);
    holder.add(inner); g.add(holder);
    return { holder, inner, hp };
  };
  const front = section(SPLIT, 0, 0), tail = section(SPLIT, 0, 0), wing = { 1: section(2.4, 2.4, 0), '-1': section(2.4, -2.4, 0) };

  // ---------- front fuselage ----------
  const F = parts(S);
  F.at(0, 0, 0, Z, () => {
    loft(F, FUS.slice(0, iSplit + 1), [GLASS, GLASS, B, B, B, B]);
    for (let i = 0; i < 2; i++) { // nose glazing: frame ribs in the dark shade
      for (const [x, hw, zb, zt] of [FUS[i + 1]]) for (const k of [-1, 0, 1]) F.tube([x, k * hw * 0.8, zb + 0.28 * (zt - zb) + 0.2], [x, k * hw * 0.55, zt + 0.05], 0.14, 0.14, D, 5);
    }
    F.tube([27, 0, 0.1], [29.6, 0, 0.3], 0.32, 0.3, K, 6); F.tube([29.4, 0, 0.3], [29.9, 0, 0.3], 0.5, 0.5, G, 6); // the bow gun
    for (const s of [-1, 1]) F.tube([23.6, s * 1.5, 0.5], [26.4, s * 1.2, 0.6], 0.26, 0.24, K, 6); // cheek guns
    F.bev(21.4, 0, 2.6, 2.4, -4.5, 1.7, D, 0.3); for (const s of [-1, 1]) F.tube([21.8, s * 0.5, -3.9], [25.6, s * 0.5, -3.7], 0.26, 0.24, K, 6); // chin turret
    // belly strip and side panels
    F.hull([[22, -1.5, -3.5], [22, 1.5, -3.5], [-14, -1.6, -3.45], [-14, 1.6, -3.45], [22, -1.3, -3.18], [22, 1.3, -3.18], [-14, -1.4, -3.15], [-14, 1.4, -3.15]], D);
    for (const s of [-1, 1]) {
      F.box(-9, s * 2.84, 4.6, 0.3, -0.2, 3.0, A); // team coloured marking on the fuselage side
      F.box(-3.6, s * 2.97, 3.2, 0.3, 0.3, 1.2, D); F.box(-12.4, s * 2.6, 3.0, 0.3, 0.2, 1.3, D); // waist gun windows
      F.tube([-3.6, s * 3.12, 0.9], [-5.6, s * 3.12, 0.6], 0.2, 0.2, K, 5);
    }
    // flight deck greenhouse with frames, top turret, radio room hatch
    F.hull([[14, -1.5, 4.1], [14, 1.5, 4.1], [5.5, -1.7, 4.1], [5.5, 1.7, 4.1], [12.2, -0.9, 6.0], [12.2, 0.9, 6.0], [7.5, -1.0, 6.0], [7.5, 1.0, 6.0]], GLASS);
    for (const s of [-1, 1]) { F.tube([14, s * 1.5, 4.1], [12.2, s * 0.9, 6.0], 0.16, 0.16, D, 5); F.tube([9.8, s * 1.6, 4.1], [9.8, s * 0.95, 6.0], 0.16, 0.16, D, 5); F.tube([5.5, s * 1.7, 4.1], [7.5, s * 1.0, 6.0], 0.16, 0.16, D, 5); }
    F.tube([12.2, 0, 6.02], [7.5, 0, 6.02], 0.2, 0.2, A, 5);
    F.bev(1.2, 0, 3.8, 3.4, 4.1, 0.7, D, 0.25); F.disc(1.2, 0, 4.7, 1.5, 1.5, GLASS, 8, 1.0); // top turret
    for (const s of [-1, 1]) F.tube([2.3, s * 0.55, 5.8], [6.4, s * 0.55, 6.1], 0.28, 0.25, K, 6);
    F.hull([[-5.5, -1.1, 3.7], [-5.5, 1.1, 3.7], [-8.5, -1.1, 3.55], [-8.5, 1.1, 3.55], [-5.9, -0.8, 4.6], [-5.9, 0.8, 4.6], [-8.1, -0.8, 4.5], [-8.1, 0.8, 4.5]], GLASS);
    // ball turret under the belly behind the bay
    F.disc(-12.6, 0, -6.2, 2.9, 2.3, D, 10, 2.3); F.disc(-12.6, 0, -6.45, 0.6, 1.4, GLASS, 8, 2.0);
    for (const s of [-1, 1]) F.tube([-12.1, s * 0.6, -5.6], [-10.4, s * 0.6, -8.6], 0.26, 0.22, K, 6);
    // bomb bay: walls, the bombs on their racks, doors are separate (below)
    for (const s of [-1, 1]) F.box(0, s * (BAY_W + 0.02), BAY_X * 2, 0.16, -4.3, 0.85, D);
    for (const bx of [-5.4, -1.4, 2.6]) for (const by of [-0.85, 0.85]) {
      F.tube([bx, by, -3.9], [bx + 2.9, by, -3.9], 0.42, 0.42, PAL.OLIVE_D, 6); F.tube([bx + 2.9, by, -3.9], [bx + 3.5, by, -3.9], 0.42, 0.1, M, 6);
      F.box(bx + 0.2, by, 0.5, 0.9, -4.25, 0.7, M);
    }
  });
  F.flush(front.inner, mat);

  // ---------- tail section ----------
  const T = parts(S);
  T.at(0, 0, 0, Z, () => {
    loft(T, FUS.slice(iSplit), B);
    T.profile([[-14, 3.6], [-24.5, 18.5], [-29.6, 19.2], [-31.6, 1.8]], -0.45, 0.45, B); // fin
    T.profile([[-25.8, 15.8], [-24.5, 18.5], [-29.6, 19.2], [-30.4, 15.8]], -0.52, 0.52, A); // tip cap in the team colour
    T.profile([[-29.6, 8.8], [-31.6, 1.8], [-33.2, 1.8], [-31.6, 8.8]], -0.55, 0.55, D); // rudder gap
    for (const s of [-1, 1]) {
      T.hull([[-23.5, s * 1.6, 0.4], [-31.5, s * 1.6, 0.4], [-27.3, s * 14, 1.1], [-31.2, s * 14, 1.1], [-23.5, s * 1.6, 1.4], [-31.5, s * 1.6, 1.4], [-27.3, s * 14, 1.45], [-31.2, s * 14, 1.45]], B); // tailplane
      T.box(-29.6, s * 13.2, 2.2, 1.7, 0.7, 0.9, A); // tailplane tip
    }
    T.hull([[-32, -0.5, -0.8], [-32, 0.5, -0.8], [-32, -0.5, 1.5], [-32, 0.5, 1.5], [-35.2, -0.25, 0], [-35.2, 0.25, 0], [-35.2, -0.2, 0.9], [-35.2, 0.2, 0.9]], GLASS); // the tail gunner's cone
    for (const s of [-1, 1]) T.tube([-34.4, s * 0.38, 0.4], [-37.8, s * 0.38, 0.4], 0.24, 0.2, K, 6);
  });
  T.flush(tail.inner, mat);

  // ---------- the two wings, each with two engines and propellers ----------
  const props = [], bay = [];
  const prop = (holder, hp, x, y, cz, i) => { // a three-blade propeller with spinner, hub at (x, y, cz above the centre line)
    const pg = new THREE.Group(); pg.position.set(x * S - hp.x, (Z + cz) * S - hp.y, y * S - hp.z); holder.add(pg);
    const p = parts(S);
    p.tube([-0.3, 0, 0], [2.0, 0, 0], 1.05, 0.15, M, 8); p.tube([-1.0, 0, 0], [-0.3, 0, 0], 0.8, 1.05, G, 8);
    const chord = (r) => 1.9 - 0.8 * (r - 0.9) / (PR - 0.9);
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + i * 0.7, ca = Math.cos(a), sa = Math.sin(a);
      const blade = (r0, r1, col) => {
        const pts = [];
        for (const r of [r0, r1]) for (const c of [-1, 1]) for (const dx of [-0.16, 0.16]) { const w = (chord(r) / 2) * c; pts.push([dx + 0.32 * c, r * sa + w * ca, r * ca - w * sa]); }
        p.hull(pts, col);
      };
      blade(0.8, PR - 1.2, K); blade(PR - 1.2, PR, A);
    }
    p.flush(pg, mat);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }));
    disc.rotation.y = Math.PI / 2; disc.scale.setScalar(PR * S); pg.add(disc);
    props.push(pg);
  };
  [1, -1].forEach((s, wi) => {
    const sc = wing[s], W = parts(S);
    W.at(0, 0, 0, Z, () => {
      const w = (x, y, z) => [x, s * y, z];
      for (let i = 0; i < WSTA.length - 1; i++) { // wing in three pieces, the outermost tip in the team colour
        const y0 = WSTA[i][0], y1 = WSTA[i + 1][0], a = wingAt(y0), b = wingAt(y1);
        W.hull([w(a.le, y0, a.zc - a.th / 2), w(a.le, y0, a.zc + a.th / 2), w(a.te, y0, a.zc - a.th / 2), w(a.te, y0, a.zc + a.th / 2), w(b.le, y1, b.zc - b.th / 2), w(b.le, y1, b.zc + b.th / 2), w(b.te, y1, b.zc - b.th / 2), w(b.te, y1, b.zc + b.th / 2)], i === WSTA.length - 2 ? A : B);
      }
      { const y0 = 33, y1 = 37, a = wingAt(y0), b = wingAt(y1); W.hull([w(a.le, y0, a.zc - a.th / 2), w(a.le, y0, a.zc + a.th / 2), w(a.te, y0, a.zc - a.th / 2), w(a.te, y0, a.zc + a.th / 2), w(b.le, y1, b.zc - b.th / 2), w(b.le, y1, b.zc + b.th / 2), w(b.te, y1, b.zc - b.th / 2), w(b.te, y1, b.zc + b.th / 2)], D); } // flap and aileron gap
      { const y0 = 5, y1 = 19, a = wingAt(y0), b = wingAt(y1); W.hull([w(a.te + 0.6, y0, a.zc + a.th / 2 + 0.02), w(a.te + 3.6, y0, a.zc + a.th / 2 - 0.15), w(b.te + 0.6, y1, b.zc + b.th / 2 + 0.02), w(b.te + 3.2, y1, b.zc + b.th / 2 - 0.1), w(a.te + 0.6, y0, a.zc + a.th / 2 + 0.2), w(a.te + 3.6, y0, a.zc + a.th / 2 + 0.05), w(b.te + 0.6, y1, b.zc + b.th / 2 + 0.2), w(b.te + 3.2, y1, b.zc + b.th / 2 + 0.05)], D); } // flap panel on the upper face
      ENG.forEach((e) => {
        const wa = wingAt(e.y), cz = wa.zc - 0.1, y = s * e.y;
        W.tube([-8, y, cz], [e.fx - 3.4, y, cz], 1.1, 2.2, B, 8); // nacelle
        W.tube([e.fx - 3.4, y, cz], [e.fx - 0.7, y, cz], 2.3, 2.45, M, 8); // cowling
        W.tube([e.fx - 2.2, y, cz], [e.fx - 1.9, y, cz], 2.55, 2.55, A, 8); // team coloured band
        W.tube([e.fx - 0.7, y, cz], [e.fx, y, cz], 2.2, 2.0, K, 8); // dark intake ring
        W.box(-4.2, y + s * 0.2, 6.5, 0.5, cz - 2.55, 0.6, D); // exhaust collector underneath
        W.tube([-5, y + s * 1.9, cz - 0.9], [-8.4, y + s * 2.2, cz - 1.1], 0.4, 0.3, K, 6); // exhaust stack
      });
    });
    W.flush(sc.inner, mat);
    ENG.forEach((e, ei) => { const wa = wingAt(e.y); prop(sc.holder, sc.hp, e.fx, s * e.y, wa.zc - 0.1, wi * 2 + ei); });
  });

  // ---------- bomb bay doors: hinged on the outer edges, swing outwards and down ----------
  for (const s of [-1, 1]) {
    const dg = new THREE.Group(); dg.position.set(0 - front.hp.x, (Z - 4.3) * S - front.hp.y, s * BAY_W * S - front.hp.z); front.holder.add(dg);
    const d = parts(S);
    d.bev(0, -s * (BAY_W / 2), BAY_X * 2, BAY_W, -0.2, 0.2, D, 0.06);
    d.box(0, -s * (BAY_W - 0.1), BAY_X * 2 - 1, 0.2, -0.22, 0.25, A);
    d.flush(dg, mat); bay.push(dg);
  }
  const doors = [{ g: bay[0], s: -1 }, { g: bay[1], s: 1 }];

  // called every frame after poseUnit: propellers turn, doors open while the bombs fall (u.rc is 1 at the drop and falls to 0)
  let open = 0, last = 0;
  const pose = (u = {}, t = 0) => {
    const dt = last ? Math.min(0.1, Math.max(0, (t - last) / 1000)) : 0; last = t;
    for (let i = 0; i < props.length; i++) props[i].rotation.x = -(t * (0.046 + 0.0012 * i) + i * 1.9);
    const want = (u.rc || 0) > 0.05 ? 1 : 0;
    open += (want - open) * (1 - Math.exp(-dt * (want ? 9 : 4)));
    if (Math.abs(want - open) < 0.004) open = want;
    for (const d of doors) d.g.rotation.x = -d.s * open * 1.15; // about the forward axis: the free edge swings outwards and down
  };
  pose();
  return { props, bay, sec: { front, tail, wing }, pose };
}
