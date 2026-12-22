// model-kampfpanzer.js - the battle tank of Terra Firma, after the German KF51 Panther (rebuilt 22.12.2026 for Bene): low hull with add-on armour on the
// glacis, thick skirt modules over seven wheels a side, a flat turret whose cheeks run to an arrowhead, stowage bins with lids along its sides, a slim
// long gun with thermal sleeve and muzzle reference, remote weapon station, panoramic sight, warning sensors on the corners, a net basket at the back.
// Sand-coloured, the team shows as small marks only (Ben 21.12.2026). Same size as before (82 x 54 on the field, BODY in sim.js).
// Units are field units: x forward, y sideways, z height. Interface: { tg, bg, ec, es, pose, piv, ej }: tg = turret, bg = the barrel that slides back,
// piv = trunnions [x, height] in the turret group, ej = where the empty case drops out (tank-recoil.js, tank-shells.js).
import { PERF } from './perf.js';
import * as THREE from 'three';
import { solid, wheelSet, trackSet, sand, PAL } from './model-parts.js';
import { both, dice, face } from './model-detail.js';
import { commander, poseCommander } from './model-tank.js';

const BODY = '#b09a6d', BODY_L = '#c4b081', BODY_D = '#94815a', MOD = '#a48f63', MOD_D = '#8a7853', PATCH = '#7f704c', SEAM = '#75664a', BOLT = '#736546', DUST = '#c8b68c';
const DARK = '#2e2c27', BLACK = '#17181a', STEEL = '#55595a', IRON = '#6d6a60', EDGE = '#a59c80', RUB = '#1f2021', RUB_L = '#34332f', SOOT = '#221f1b', RUST = '#6a4a33', GLASS = '#1d3a46', AMBERG = '#8a5a26', LAMP = '#ece2bd', RED = '#8a2c22', NET = '#6d6a4d';
const DECK = 9.3, ROOF = 14.8, GZ = 12.1, OX = -1.5, TY = 12.2;

export function buildTank({ g, mat, S, sh }) {
  const WEAR = [BODY_L, BODY_D, MOD_D];
  // ---------- hull ----------
  solid(g, mat, S, 0, 'kol-hull', sh, (h) => {
    const rnd = dice(51);
    h.profile([[-21.6, 7.8], [-20.4, 2.6], [17.4, 2.4], [22.4, 5.0], [22.2, 5.9], [12.6, DECK], [-21.2, DECK]], -9.4, 9.4, BODY);
    h.profile([[-20.2, 2.55], [17.4, 2.35], [21.9, 4.7], [21.6, 4.9], [-20.6, 4.2]], -9.5, 9.5, MOD_D); // the tub is darker, dust sticks to it
    // glacis: six add-on plates with their bolts, weld seams between them, the driver sits on the right behind three periscopes
    const F = face(h, [22.3, -9.4, 5.95], [22.3, 9.4, 5.95], [12.6, -9.4, DECK], [0, 0, 0]);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const a = 0.35 + i * 6.1, b = 0.35 + k * 5, w = 5.8, hh = 4.7; if (k && i === 2) continue; F.plate(a, a + w, b, b + hh, 0, 0.62, (i + k) % 2 ? MOD : BODY_L, 0.28); F.bolts(a + 0.7, b + 0.7, a + w - 0.7, b + 0.7, 4, BOLT, 0.34, 0.6, 0.16); F.bolts(a + 0.7, b + hh - 0.7, a + w - 0.7, b + hh - 0.7, 4, BOLT, 0.34, 0.6, 0.16); }
    F.wear(rnd, [BODY, BODY_D, DUST], 0.8, 12, 0.8, 9.4, 7, 0.61, 1.5); F.wear(rnd, [BODY, DUST], 12.8, 18, 0.8, 4.8, 2, 0.61, 1.2);
    F.plate(8.6, 10.2, 1.6, 3.2, 0.61, 0.68, sh.C); // recognition mark
    F.rod(1, 5.05, 0.6, 12.4, 5.05, 0.6, 0.26, STEEL); for (const a of [2.2, 6.4, 10.6]) F.plate(a, a + 0.5, 4.6, 5.5, 0.5, 1.05, DARK); // rod of the gun brush in its clips
    h.bev(13.1, 4.6, 5.6, 6.6, DECK - 0.35, 0.7, MOD_D, 0.25); h.disc(11.9, 4.6, DECK + 0.3, 0.6, 2.4, BODY_L, 12); h.disc(11.9, 4.6, DECK + 0.9, 0.2, 1.8, BODY_D, 12); h.box(11.9, 4.6, 0.4, 2, DECK + 1.1, 0.25, DARK); for (const [x, y, a] of [[15.2, 4.6, 0], [14.6, 7.2, 0.6], [14.6, 2, -0.6]]) h.at(x, y, a, DECK - 0.1, () => { h.bev(0, 0, 1, 1.9, 0, 1.05, BODY_D, 0.15); h.box(0.45, 0, 0.2, 1.4, 0.3, 0.55, GLASS); });
    // lower nose: thick plate, two shackles, spare links, number
    const N = face(h, [17.6, -9.4, 2.4], [17.6, 9.4, 2.4], [22.4, -9.4, 5], [0, 0, 9]); N.plate(2, 16.8, 0.7, 4.9, 0, 0.45, BODY_D, 0.2); N.bolts(2.8, 1.2, 16, 1.2, 8, DARK, 0.36, 0.44, 0.15); N.bolts(2.8, 4.4, 16, 4.4, 8, DARK, 0.36, 0.44, 0.15);
    for (const s of both) { h.bev(21.8, s * 6.2, 2, 1.1, 3.4, 1.9, STEEL, 0.2); h.tube([22.9, s * 5.5, 4.2], [22.9, s * 6.9, 4.2], 0.34, 0.34, IRON, 6); h.hull([[22.6, s * 5.7, 4.4], [22.6, s * 6.7, 4.4], [23.7, s * 5.8, 3.4], [23.7, s * 6.6, 3.4], [23.4, s * 5.8, 2.8], [23.4, s * 6.6, 2.8]], IRON); }
    for (const s of both) {
      // ---- fender: deck plate with ribs, mudguard, lamps in their cage ----
      h.box(-2.3, s * 12.2, 38.6, 5.7, DECK - 0.9, 0.55, BODY_D); h.box(-2.3, s * 14.95, 38.6, 0.3, DECK - 1.5, 1.1, BODY);
      h.hull([[17, s * 9.4, DECK - 0.35], [17, s * 15.1, DECK - 0.35], [17, s * 9.4, DECK - 0.9], [17, s * 15.1, DECK - 0.9], [23.6, s * 9.4, 7.9], [23.6, s * 15.1, 7.9], [23.6, s * 9.4, 7.4], [23.6, s * 15.1, 7.4]], BODY_L);
      h.hull([[23.5, s * 9.5, 7.85], [23.5, s * 15, 7.85], [23.3, s * 9.5, 7.4], [23.3, s * 15, 7.4], [25.2, s * 9.8, 5.2], [25.2, s * 14.7, 5.2], [24.9, s * 9.8, 5.1], [24.9, s * 14.7, 5.1]], RUB);
      for (const y of [10.4, 12.2, 14]) h.hull([[17.2, s * y, DECK - 0.1], [17.2, s * (y + 0.35), DECK - 0.1], [23.4, s * y, 8.2], [23.4, s * (y + 0.35), 8.2], [17.2, s * y, DECK - 0.6], [23.4, s * y, 7.8]], BODY_D);
      h.hull([[-21.4, s * 9.4, DECK - 0.35], [-21.4, s * 15.1, DECK - 0.35], [-21.4, s * 9.4, DECK - 0.9], [-21.4, s * 15.1, DECK - 0.9], [-24, s * 9.4, 7.6], [-24, s * 15.1, 7.6], [-23.8, s * 9.4, 7.2], [-23.8, s * 15.1, 7.2]], BODY_L); h.box(-24, s * 12.3, 0.35, 5.2, 4.4, 3.1, RUB); for (const y of [10.6, 13.8]) h.box(-24.25, s * y, 0.2, 0.5, 6.6, 0.5, STEEL);
      h.bev(19.2, s * 11.6, 2.4, 3.2, 8.5, 1.9, MOD_D, 0.3); for (const y of [10.8, 12.3]) { h.tube([20.3, s * y, 9.5], [20.6, s * y, 9.5], 0.62, 0.62, DARK, 10); h.tube([20.6, s * y, 9.5], [20.7, s * y, 9.5], 0.48, 0.48, y < 11 ? LAMP : AMBERG, 10); } h.tube([21.1, s * 10, 8.6], [21.1, s * 13.2, 8.6], 0.14, 0.14, DARK, 4); h.tube([21.1, s * 10, 10.3], [21.1, s * 13.2, 10.3], 0.14, 0.14, DARK, 4); for (const y of [10, 11.6, 13.2]) h.tube([21.1, s * y, 8.3], [21.1, s * y, 10.4], 0.14, 0.14, DARK, 4); // cage of the lamps
      h.tube([20.6, s * 14.4, 8.4], [20.4, s * 14.6, 13.2], 0.13, 0.1, DARK, 4); h.disc(20.4, s * 14.6, 13.2, 0.5, 0.3, sh.C, 6); // width marker
      // ---- skirts: three thick modules in front, three thinner plates behind; hinges, handles, rubber fringe, dirt at the foot ----
      for (let i = 0; i < 6; i++) {
        const heavy = i < 3, w = heavy ? 7 : 6.1, x1 = heavy ? 21.4 - i * 7.3 : -0.6 - (i - 3) * 6.4, x0 = x1 - w, zb = 4.7, y = 14.9;
        const K = face(h, [x0, s * y, zb], [x1, s * y, zb], [x0, s * y, DECK - 0.3], [x0, 0, 7]), H = K.h, col = i % 2 ? MOD : BODY, cut = i === 0 ? 1.9 : 0;
        K.poly([[0, 0], [w - cut, 0], [w, cut], [w, H], [0, H]], 0, 0.42, col);
        if (heavy) { K.poly([[0.35, 0.8], [w - cut - 0.1, 0.8], [w - 0.35, cut + 0.7], [w - 0.35, H - 1], [0.35, H - 1]], 0.4, 1.05, i === 1 ? BODY_L : MOD); K.bolts(0.9, 1.4, w - cut - 0.6, 1.4, 4, BOLT, 0.34, 1.03, 0.16); K.bolts(0.9, H - 1.6, w - 0.9, H - 1.6, 4, BOLT, 0.34, 1.03, 0.16); }
        else { K.plate(0.5, w - 0.5, 1, 1.25, 0.4, 0.6, SEAM); K.plate(0.5, w - 0.5, 2.9, 3.15, 0.4, 0.6, SEAM); K.bolts(0.7, 2.1, w - 0.7, 2.1, 4, BOLT, 0.34, 0.4, 0.16); }
        const c = heavy ? 1.04 : 0.41; K.wear(rnd, [BODY_D, DUST, i % 2 ? BODY : MOD_D], 0.6, w - cut - 0.6, 0.9, H - 1.1, 3, c, 1.2);
        K.plate(0.05, w - cut - 0.05, 0, 0.7, 0.4, 0.5, DUST); K.plate(0.2, w - cut - 0.2, -0.75, 0.05, 0.05, 0.3, RUB_L); // dust, and the rubber fringe below it
        for (const a of [1.1, w - 1.9]) { K.plate(a, a + 0.8, H - 0.6, H + 0.35, 0.35, 0.75, STEEL); } K.rod(w / 2 - 0.8, H - 0.65, 0.75, w / 2 + 0.8, H - 0.65, 0.75, 0.13, DARK, 4);
        if (i === 1 || i === 4) K.plate(w / 2 - 1.1, w / 2 + 1.1, 2.1, 3, c, c + 0.08, sh.C); // the side it fights for
        if (i === 3 && s > 0) { K.plate(1.4, 3.2, 1.6, 2.7, 0.5, 0.62, RUST); }
      }
      // on the fender: tow cable in clamps, tools, a fire extinguisher, a long box
      h.tube([-20.4, s * 10.4, DECK + 0.05], [-2, s * 10.4, DECK + 0.05], 0.36, 0.36, STEEL, 6); for (const x of [-19.4, -13.4, -7.4, -2.6]) h.box(x, s * 10.4, 0.6, 1.2, DECK - 0.4, 0.9, DARK); h.hull([[-21.6, s * 9.8, DECK - 0.2], [-21.6, s * 11, DECK - 0.2], [-20, s * 10.1, DECK - 0.2], [-20, s * 10.7, DECK - 0.2], [-21.6, s * 9.8, DECK + 0.4], [-21.6, s * 11, DECK + 0.4], [-20, s * 10.1, DECK + 0.4], [-20, s * 10.7, DECK + 0.4]], IRON);
      h.bev(-17, s * 13, 7, 2.8, DECK - 0.4, 1.7, s < 0 ? MOD : BODY, 0.2); h.box(-17, s * 13, 7.2, 3, DECK + 1.3, 0.2, BODY_D); for (const x of [-19, -15]) { h.box(x, s * 14.5, 0.7, 0.25, DECK + 0.4, 1.1, STEEL); }
    }
    h.tube([1, -13.4, DECK + 0.05], [11, -13.4, DECK + 0.05], 0.3, 0.3, PAL.WOOD, 6); h.hull([[11, -12.6, DECK - 0.3], [11, -14.2, DECK - 0.3], [13.8, -12.7, DECK - 0.3], [13.8, -14.1, DECK - 0.3], [11.4, -13.4, DECK + 0.4], [13.6, -13.4, DECK + 0.1]], IRON); // shovel
    h.tube([2, 13.4, DECK + 0.05], [12, 13.4, DECK + 0.05], 0.3, 0.3, STEEL, 6); h.box(12.2, 13.4, 1, 2, DECK - 0.3, 0.9, IRON); h.tube([-5.8, 13.6, DECK + 0.2], [-3.2, 13.6, DECK + 0.2], 0.5, 0.5, RED, 8); h.tube([-3.2, 13.6, DECK + 0.2], [-2.6, 13.6, DECK + 0.2], 0.2, 0.2, BLACK, 6); for (const x of [-5.2, -4]) h.box(x, 13.6, 0.25, 1.2, DECK - 0.35, 1.1, DARK); // hammer, extinguisher
    // ---- deck round the turret, engine deck with two fans and louvres ----
    for (const x of [-4, 7.4]) h.box(x, 0, 0.25, 18.4, DECK - 0.02, 0.12, SEAM); h.disc(OX, 0, DECK - 0.05, 0.65, 7.2, DARK, 18);
    h.bev(-15.2, 0, 11.6, 18, DECK - 0.1, 0.45, BODY_D, 0.15);
    for (const s of both) {
      h.disc(-13.4, s * 4.7, DECK + 0.3, 0.45, 3.3, MOD, 16); h.disc(-13.4, s * 4.7, DECK + 0.75, 0.08, 2.85, BLACK, 16); for (let k = 0; k < 7; k++) h.at(-13.4, s * 4.7, (k * 2 * Math.PI) / 7, DECK + 0.72, () => h.hull([[0.5, -0.3, 0], [2.7, -0.7, 0], [0.5, 0.3, 0.1], [2.7, 0.4, 0.2], [1.6, 0, 0.22]], STEEL)); h.disc(-13.4, s * 4.7, DECK + 0.75, 0.3, 0.7, BODY_L, 8); for (const d of [-1.8, 0, 1.8]) h.box(-13.4 + d, s * 4.7, 0.18, 5.9, DECK + 1, 0.15, DARK);
      for (let i = 0; i < 4; i++) h.hull([[-18 - i * 0.95, s * 0.9, DECK + 0.3], [-17.3 - i * 0.95, s * 0.9, DECK + 0.3], [-17.9 - i * 0.95, s * 0.9, DECK + 0.95], [-18 - i * 0.95, s * 8.2, DECK + 0.3], [-17.3 - i * 0.95, s * 8.2, DECK + 0.3], [-17.9 - i * 0.95, s * 8.2, DECK + 0.95]], i % 2 ? DARK : MOD_D);
      h.disc(-9.8, s * 8, DECK - 0.05, 0.5, 0.9, STEEL, 8); h.box(-9.8, s * 8, 1.2, 0.3, DECK + 0.45, 0.2, DARK); for (const x of [-20.6, -9]) h.box(x, s * 1.2, 0.8, 0.35, DECK + 0.2, 0.7, IRON); // fuel cap, lifting eyes
    }
    h.bev(-13.4, 0, 6.6, 2, DECK + 0.3, 0.6, MOD, 0.15);
    // ---- stern ----
    const R = face(h, [-21.6, -9.2, 7.8], [-21.6, 9.2, 7.8], [-20.4, -9.2, 2.6], [0, 0, 6]);
    h.box(-21.7, 0, 0.8, 18.4, 6.4, 2.6, BODY); for (const s of both) { h.bev(-22.3, s * 5.2, 0.9, 6, 6.5, 2.2, MOD_D, 0.2); for (let k = 0; k < 4; k++) h.hull([[-22.9, s * 2.6, 6.7 + k * 0.5], [-22.9, s * 7.8, 6.7 + k * 0.5], [-22.5, s * 2.6, 6.95 + k * 0.5], [-22.5, s * 7.8, 6.95 + k * 0.5], [-22.5, s * 2.6, 6.65 + k * 0.5], [-22.5, s * 7.8, 6.65 + k * 0.5]], SOOT); // exhaust louvres
      h.box(-22.3, s * 8.7, 0.5, 0.9, 6.9, 1.4, RED); h.box(-22.5, s * 8.7, 0.2, 0.6, 7, 0.4, AMBERG); h.bev(-21.6, s * 6.8, 1.6, 1.1, 3.4, 1.7, STEEL, 0.2); h.tube([-22.6, s * 6.1, 4.2], [-22.6, s * 7.5, 4.2], 0.32, 0.32, IRON, 6); }
    R.plate(7.2, 11.2, 1, 4.6, 0, 0.5, BODY_D, 0.15); R.bolts(7.8, 1.5, 10.6, 1.5, 3, DARK, 0.34, 0.5); h.tube([-21.6, 0, 4.6], [-22.8, 0, 4.6], 0.75, 0.75, IRON, 8); h.box(-22.3, 0, 0.5, 2.6, 6.8, 1.6, BODY_L); // coupling, infantry telephone box
    for (const s of both) for (const x of [-15.5, -10.6, -5.7, -0.8, 4.1, 9, 13.9]) { h.tube([x + 2.2, s * 9.4, 5.4], [x, s * 10.2, 3.7], 0.6, 0.5, IRON, 6); } // swing arms
  });

  // ---------- running gear (instanced, one draw call each) ----------
  const ZW = 3.6, path = [[-17.5, 7.5], [18.5, 7.5]], rad = Math.PI / 180;
  for (const a of [60, 30, 0, -30, -60, -90]) path.push([20.9 + 3.3 * Math.cos(a * rad), ZW + 3.3 * Math.sin(a * rad)]);
  for (const a of [-90, -120, -150, -180, -210, -240]) path.push([-20.5 + 3.3 * Math.cos(a * rad), ZW + 3.3 * Math.sin(a * rad)]);
  const tracks = trackSet(g, mat, S, path, [-TY, TY], 1.75, (p) => {
    for (const s of both) { p.hull([[-0.66, s * 0.3, -0.2], [0.66, s * 0.3, -0.2], [-0.66, s * 1.85, -0.2], [0.66, s * 1.85, -0.2], [-0.5, s * 0.4, 0.42], [0.5, s * 0.4, 0.42], [-0.5, s * 1.75, 0.42], [0.5, s * 1.75, 0.42]], RUB_L); p.box(0, s * 2.05, 1.5, 0.3, -0.3, 0.5, IRON); }
    p.box(0, 0, 0.8, 3.9, -0.3, 0.25, STEEL); p.hull([[-0.4, -0.22, -0.2], [0.4, -0.22, -0.2], [-0.4, 0.22, -0.2], [0.4, 0.22, -0.2], [0, 0, -1.1]], IRON);
  }, 0, 'kol-link');
  const at = (x, z, r) => both.map((s) => ({ x, y: s * TY, z, r })), ax = (p, a, b, r, col, n = 14, r1 = r) => p.tube([0, a, 0], [0, b, 0], r, r1, col, n);
  const roadSet = wheelSet(g, mat, S, [-15.5, -10.6, -5.7, -0.8, 4.1, 9, 13.9].flatMap((x) => at(x, ZW - 0.25, 2.75)), (p) => { for (const s of both) {
    ax(p, s * 0.45, s * 1.75, 2.75, RUB, 16); ax(p, s * 0.4, s * 1.8, 2.15, MOD, 14); ax(p, s * 1.7, s * 1.9, 1.75, MOD_D, 14); ax(p, s * 1.7, s * 2.3, 0.85, IRON, 10, 0.65); ax(p, s * 2.25, s * 2.4, 0.4, DARK, 6);
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; p.tube([Math.cos(a) * 1.35, s * 1.85, Math.sin(a) * 1.35], [Math.cos(a) * 1.35, s * 2.05, Math.sin(a) * 1.35], 0.2, 0.2, EDGE, 5); }
  } }, 0, 'kol-road');
  const spoke = (r, teeth) => (p) => { for (const s of both) {
    ax(p, s * 0.6, s * 1.5, r - 0.5, MOD_D, 14); ax(p, s * 1.45, s * 1.65, r - 1.2, SOOT, 12); ax(p, s * 1.4, s * 2.2, 0.9, IRON, 10, 0.7);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; p.tube([Math.cos(a) * 0.6, s * 1.7, Math.sin(a) * 0.6], [Math.cos(a) * (r - 0.8), s * 1.7, Math.sin(a) * (r - 0.8)], 0.3, 0.24, MOD, 5); }
    for (let k = 0; k < teeth; k++) { const a = (k * 2 * Math.PI) / teeth; p.tube([Math.cos(a) * (r - 0.7), s * 1.1, Math.sin(a) * (r - 0.7)], [Math.cos(a) * (r + 0.35), s * 1.1, Math.sin(a) * (r + 0.35)], 0.34, 0.18, IRON, 4); }
  } };
  const sprSet = wheelSet(g, mat, S, at(-20.5, ZW, 3), spoke(2.9, 11), 0, 'kol-sprocket'), idlSet = wheelSet(g, mat, S, at(20.9, ZW, 3), spoke(2.9, 0), 0, 'kol-idler');
  const rolSet = wheelSet(g, mat, S, [-13, -4.2, 4.2, 12].flatMap((x) => at(x, 6.5, 0.85)), (p) => { ax(p, -1.4, 1.4, 0.85, RUB, 8); ax(p, -1.6, 1.6, 0.4, IRON, 6); }, 0, 'kol-roller');

  // ---------- turret ----------
  const tg = new THREE.Group(); tg.position.set(OX * S, 0, 0); g.add(tg);
  solid(tg, mat, S, OX, 'kol-turret', sh, (t) => {
    const rnd = dice(130);
    t.disc(OX, 0, DECK + 0.45, 0.6, 6.8, STEEL, 18);
    t.hull([-1, 1].flatMap((s) => [[-13, s * 6.6, 9.9], [-13.6, s * 6.8, 12.2], [-12.8, s * 5.6, ROOF - 0.35], [-10.6, s * 5.8, ROOF], [4, s * 5.8, ROOF], [11, s * 3.4, ROOF - 0.7], [11.4, s * 3.6, 10.2], [4, s * 7, 9.9]]), BODY);
    for (const s of both) {
      // the cheek: an arrowhead from the gun back to the shoulder, on it three plates of add-on armour that follow its faces
      const nose = [14, s * 2.7, 12], low = [12.4, s * 2.7, 10.2], up = [11.4, s * 2.7, ROOF - 0.5], b0 = [1.4, s * 9.5, 10], b1 = [1.4, s * 9.9, 11.7], b2 = [1.4, s * 7.4, ROOF - 0.1];
      t.hull([nose, low, up, b0, b1, b2, [1.4, s * 3, 10], [1.4, s * 3, ROOF - 0.1], [9, s * 2.7, ROOF - 0.15]], MOD);
      const U = face(t, nose, b1, up, [0, 0, 11]), L = Math.hypot(b1[0] - nose[0], b1[1] - nose[1]); // the upper face of the wedge
      for (let i = 0; i < 3; i++) { const a = 0.9 + i * 4.55, e = a + 4.25, v = (q) => 0.32 + (0.5 * q) / L, top = (q) => 2.35 + 0.72 * (q / L); U.poly([[a, v(a)], [e, v(e)], [e, top(e)], [a, top(a)]], 0, 0.42, i % 2 ? BODY_L : BODY); U.bolts(a + 0.5, v(a) + 0.4, e - 0.5, v(e) + 0.4, 3, BOLT, 0.3, 0.4, 0.14); U.bolts(a + 0.5, top(a) - 0.45, e - 0.5, top(e) - 0.45, 3, BOLT, 0.3, 0.4, 0.14); }
      U.wear(rnd, [BODY_D, DUST, MOD_D], 1.2, 14, 0.8, 2.4, 4, 0.41, 0.9);
      const D = face(t, low, b0, nose, [0, 0, 13]); D.bolts(1.4, 0.9, 13, 0.6, 7, BOLT, 0.3, 0, 0.14);
      t.box(-0.2, s * 9.75, 0.1, 0.1, 11, 0.1, SEAM);
      // stowage bins behind it: lids, hinges, latches, straps
      for (let i = 0; i < 3; i++) {
        const x1 = 1 - i * 4.75, x0 = x1 - 4.45, col = [BODY, MOD, BODY_L][i];
        t.hull([x0, x1].flatMap((x) => [[x, s * 6.4, 10], [x, s * 9.2, 10], [x, s * 9.6, 11.2], [x, s * 9.3, 12.7], [x, s * 7.2, ROOF - 0.35], [x, s * 5.6, ROOF - 0.35]]), col);
        const B = face(t, [x0, s * 9.6, 11.2], [x1, s * 9.6, 11.2], [x0, s * 9.3, 12.7], [0, 0, 12]), W = B.w; B.plate(0.2, W - 0.2, 0.15, B.h - 0.1, 0, 0.14, i === 1 ? BODY_D : MOD_D, 0.08); for (const a of [0.9, W - 1.5]) B.plate(a, a + 0.6, -0.2, 0.5, 0.05, 0.3, STEEL); if (i === 1) B.plate(1.4, W - 1.4, 0.35, 1.15, 0.13, 0.2, sh.C);
        const V = face(t, [x0, s * 9.3, 12.7], [x1, s * 9.3, 12.7], [x0, s * 7.2, ROOF - 0.35], [0, 0, 11]); V.plate(0.25, W - 0.25, 0.2, V.h - 0.2, 0, 0.16, i === 1 ? BODY_L : BODY_D, 0.1); V.bolts(0.7, V.h - 0.5, W - 0.7, V.h - 0.5, 3, BOLT, 0.28, 0.15, 0.12); V.rod(W / 2 - 0.7, 0.55, 0.4, W / 2 + 0.7, 0.55, 0.4, 0.12, DARK, 4); V.wear(rnd, WEAR, 0.4, W - 0.4, 0.3, V.h - 0.3, 1, 0.15, 0.8);
      }
      // smoke dischargers in two blocks, warning sensors on the corners, lifting eye
      t.at(-13.6, s * 7.6, s * 1.1, 11, () => { t.bev(0, 0, 2.4, 2.9, 0, 2.3, MOD_D, 0.2); for (const [y, z] of [[-0.75, 0.6], [0.75, 0.6], [-0.75, 1.6], [0.75, 1.6]]) { t.tube([1.1, y, z], [1.9, y, z + 0.25], 0.46, 0.46, DARK, 8); t.tube([1.9, y, z + 0.25], [1.98, y, z + 0.28], 0.34, 0.34, y > 0 && z > 1 ? BLACK : BODY_L, 8); } });
      for (const [x, y, a] of [[8.6, 4.4, 0.55], [-11.4, 5.2, 2.5]]) t.at(x, s * y, s * a, ROOF - (x > 0 ? 0.55 : 0.1), () => { t.bev(0, 0, 1.4, 1.5, 0, 1, BODY_D, 0.15); t.box(0.65, 0, 0.16, 1, 0.25, 0.5, GLASS); });
      for (const x of [-9.6, 4.8]) { t.tube([x, s * 5.3, ROOF - 0.1], [x, s * 5.3, ROOF + 0.55], 0.16, 0.16, IRON, 4); t.tube([x + 0.8, s * 5.3, ROOF - 0.1], [x + 0.8, s * 5.3, ROOF + 0.55], 0.16, 0.16, IRON, 4); t.box(x + 0.4, s * 5.3, 1.1, 0.32, ROOF + 0.5, 0.28, IRON); }
    }
    // ---- mantlet: box with rounded edges, seal, coaxial gun, gunner's sight in a slot of the left cheek ----
    t.hull([-1, 1].flatMap((s) => [[10.6, s * 2.5, 10.1], [10.6, s * 2.5, 14.3], [14.2, s * 2.2, 10.4], [13.4, s * 2.2, 14], [15.2, s * 1.7, 11], [14.9, s * 1.7, 13.3]]), BODY_D); t.box(12.4, 0, 0.35, 5.1, 10.05, 4.3, RUB); for (const s of both) { t.box(14.3, s * 1.9, 0.5, 0.3, 11, 2, BOLT); } t.tube([14.4, -1.55, 12.9], [15.5, -1.55, 12.9], 0.3, 0.3, BLACK, 7);
    // ---- roof ----
    t.box(-3.4, 0, 14.6, 11, ROOF - 0.05, 0.12, BODY_L); t.hull([[4, -5.6, ROOF + 0.05], [4, 5.6, ROOF + 0.05], [4, -5.6, ROOF - 0.1], [4, 5.6, ROOF - 0.1], [10.8, -3.2, ROOF - 0.6], [10.8, 3.2, ROOF - 0.6], [10.8, -3.2, ROOF - 0.8], [10.8, 3.2, ROOF - 0.8]], MOD);
    for (const x of [-10.4, -3.2]) t.box(x, 0, 0.2, 10.8, ROOF + 0.05, 0.08, SEAM); for (const s of both) for (let x = -10; x < 3.8; x += 1.5) t.box(x, s * 5.2, 0.32, 0.32, ROOF + 0.05, 0.16, BOLT);
    { const Q = face(t, [-10, -5, ROOF + 0.08], [3.6, -5, ROOF + 0.08], [-10, 5, ROOF + 0.08], [0, 0, 0]); Q.wear(rnd, [BODY, BODY_D, MOD], 0.4, 13, 0.4, 9.6, 7, 0, 1.7); }
    // commander: ring of vision blocks, the lid stands open behind him
    t.disc(1, 3, ROOF, 0.55, 2.95, BODY_D, 14, 2.75); t.disc(1, 3, ROOF + 0.55, 0.18, 2.6, DARK, 14); t.disc(1, 3, ROOF + 0.72, 0.04, 2.15, BLACK, 12); for (let i = 0; i < 6; i++) { const a = -1.75 + i * 0.7; t.at(1, 3, a, ROOF + 0.1, () => { t.bev(2.95, 0, 0.8, 1.4, 0, 0.95, BODY_D, 0.12); t.box(3.32, 0, 0.12, 1.05, 0.3, 0.5, GLASS); }); }
    t.hull([[-1.7, 1.1, ROOF + 0.6], [-1.7, 4.9, ROOF + 0.6], [-2.1, 1.1, ROOF + 0.6], [-2.1, 4.9, ROOF + 0.6], [-2.8, 1.5, ROOF + 4.2], [-2.8, 4.5, ROOF + 4.2], [-3.2, 1.5, ROOF + 4.1], [-3.2, 4.5, ROOF + 4.1]], BODY_L); t.box(-2.05, 3, 0.3, 1.4, ROOF + 2.4, 0.3, DARK);
    // loader's hatch, two blow-off plates over the ammunition
    t.disc(-6.4, 3.2, ROOF, 0.45, 2.3, BODY_D, 12); t.disc(-6.4, 3.2, ROOF + 0.45, 0.28, 2, BODY_L, 12); t.box(-6.4, 3.2, 0.35, 1.9, ROOF + 0.73, 0.2, DARK); t.box(-8.7, 3.2, 0.8, 2, ROOF + 0.05, 0.6, STEEL);
    for (const y of [-2.6, 2.6]) { t.bev(-11.6, y, 2.1, 4.6, ROOF - 0.35, 0.5, MOD, 0.12); }
    // panoramic sight on its drum
    t.disc(2.4, -3.2, ROOF, 0.6, 1.7, DARK, 12); t.disc(2.4, -3.2, ROOF + 0.6, 0.5, 1.35, BODY_D, 12); t.bev(2.5, -3.2, 2.3, 2.3, ROOF + 1.1, 2.1, MOD, 0.3); t.box(3.67, -3.6, 0.12, 0.95, ROOF + 1.6, 1.1, AMBERG); t.box(3.67, -2.55, 0.12, 0.55, ROOF + 1.8, 0.6, GLASS); t.box(3.6, -3.2, 0.5, 2.2, ROOF + 2.95, 0.2, BODY_L);
    // gunner's sight in front of it, under a brow
    t.bev(6.4, -3, 2.4, 1.9, ROOF - 0.5, 1.4, BODY_D, 0.2); t.box(7.62, -3, 0.12, 1.3, ROOF - 0.2, 0.75, AMBERG); t.box(7.5, -3, 0.9, 1.9, ROOF + 0.75, 0.18, BODY);
    // remote weapon station: ring, fork, gun with belt box, its own camera
    t.disc(-6.2, -2.8, ROOF, 0.7, 1.9, DARK, 12); t.bev(-6.2, -2.8, 2, 2.2, ROOF + 0.7, 0.9, BODY_D, 0.2); for (const s of both) t.box(-6, -2.8 + s * 1, 1.5, 0.35, ROOF + 1.5, 1.7, MOD); t.bev(-5.8, -2.8, 4, 1.1, ROOF + 2.1, 1, DARK, 0.15); t.tube([-3.9, -2.8, ROOF + 2.6], [0.4, -2.8, ROOF + 2.6], 0.3, 0.3, STEEL, 7); t.tube([-3.8, -2.8, ROOF + 2.6], [-2.2, -2.8, ROOF + 2.6], 0.42, 0.42, BLACK, 7); t.tube([0.2, -2.8, ROOF + 2.6], [0.9, -2.8, ROOF + 2.6], 0.42, 0.42, BLACK, 7);
    t.bev(-6.3, -4.55, 2.2, 1.3, ROOF + 1.7, 1.7, PAL.OLIVE_D, 0.15); t.hull([[-5.8, -3.9, ROOF + 3.3], [-5, -3.9, ROOF + 3.3], [-5.8, -3.2, ROOF + 2.9], [-5, -3.2, ROOF + 2.9], [-5.8, -3.9, ROOF + 3], [-5, -3.2, ROOF + 2.6]], PAL.BRASS); t.bev(-5.4, -1.25, 1.7, 1, ROOF + 2, 1.2, BODY_L, 0.15); t.box(-4.5, -1.25, 0.12, 0.65, ROOF + 2.3, 0.6, AMBERG);
    t.box(-9.1, 0, 1.6, 3.4, ROOF + 0.06, 0.12, sh.C); t.box(6.9, 1.2, 2.6, 1.7, ROOF - 0.32, 0.12, sh.C); // recognition panels for the pilots above
    // masts: two antennas with their springs, wind sensor
    for (const [x, y, z] of [[-12, 5, 28], [-12, -5, 25.6]]) { t.disc(x, y, ROOF - 0.4, 0.9, 0.7, DARK, 7); t.disc(x, y, ROOF + 0.5, 0.9, 0.36, STEEL, 6); t.tube([x, y, ROOF + 1.2], [x - 0.9, y, z], 0.17, 0.08, BLACK, 4); } t.tube([-10, 0.4, ROOF], [-10, 0.4, ROOF + 2.7], 0.16, 0.12, STEEL, 5); t.bev(-10, 0.4, 0.6, 0.6, ROOF + 2.6, 0.7, DARK, 0.12);
    // ---- net basket at the back with everything four people need ----
    t.box(-16, 0, 4.4, 11.6, 10.1, 0.25, STEEL); for (const y of [-5.7, -2.85, 0, 2.85, 5.7]) t.box(-18.2, y, 0.24, 0.24, 10.1, 3.5, STEEL); for (const z of [11.2, 12.3, 13.4]) { t.box(-18.2, 0, 0.24, 11.6, z, 0.2, STEEL); for (const s of both) t.box(-16, s * 5.75, 4.4, 0.24, z, 0.2, STEEL); }
    t.tube([-16.2, -5.3, 11.5], [-16.2, -0.6, 11.5], 1.25, 1.25, PAL.CANVAS, 10); for (const y of [-4.4, -1.8]) t.tube([-16.2, y, 11.5], [-16.2, y + 0.35, 11.5], 1.36, 1.36, DARK, 10); t.crate(-16.1, 1.7, 10.35, 0, 3, 3.4, 2.3, PAL.OLIVE, PAL.OLIVE_D); for (const y of [4.1, 5.1]) { t.bev(-16.2, y, 2.4, 0.85, 10.35, 2.9, y > 4.5 ? PAL.OLIVE_D : PAL.OLIVE, 0.15); }
    t.tube([-16.4, -5.4, 13.6], [-16.4, 5.2, 13.6], 0.85, 0.85, NET, 8); t.hull([[-15.2, -3.4, 13.4], [-15, -0.4, 13.4], [-17.2, -3, 13.6], [-17, -0.8, 13.6], [-16, -2.4, 14.8], [-16, -1.2, 14.7]], sand('#5b6146', 0.3)); // rolled net, a rucksack on it
  });
  const cmd = commander(tg, mat, S, sh, OX, 1, 3.0, ROOF + 0.7);
  cmd.scale.setScalar(0.8); cmd.userData.crew = true; // a man of the right size for this hatch; a wreck has no crew (buildWreck)

  // ---------- the gun ----------
  const bg = new THREE.Group(); tg.add(bg);
  solid(bg, mat, S, OX, 'kol-gun', sh, (b) => {
    const ring = (x0, x1, r0, r1, col, n = 12) => b.tube([x0, 0, GZ], [x1, 0, GZ], r0, r1, col, n);
    ring(13, 16.4, 1.55, 1.4, RUB); for (const x of [15, 15.6, 16.2]) ring(x, x + 0.25, 1.62, 1.62, RUB_L); // folded boot
    ring(16.4, 26.6, 1.05, 1, MOD); ring(26.6, 27.4, 1, 1.32, MOD_D); ring(27.4, 30.6, 1.32, 1.32, BODY_L); ring(30.6, 31.4, 1.32, 0.95, MOD_D); ring(31.4, 38.2, 0.92, 0.86, MOD); // sleeve, fume extractor, sleeve
    for (const x of [17.6, 20.4, 23.2, 25.8, 33.2, 35.6]) { ring(x, x + 0.3, 1.13, 1.13, SEAM); b.box(x + 0.15, 0, 0.45, 0.4, GZ + 1, 0.28, DARK); } ring(21.4, 22.6, 1.09, 1.09, sh.C); // straps with their buckles
    ring(38, 39.5, 1, 1, STEEL); ring(39.48, 39.56, 0.62, 0.62, BLACK, 10); ring(38.4, 38.7, 1.1, 1.1, DARK); b.box(38, 0, 0.9, 0.55, GZ + 0.8, 0.55, DARK); // muzzle, mirror of the reference sight
    b.hull([[28, -0.5, GZ + 1.25], [30, -0.4, GZ + 1.25], [28.4, 0.5, GZ + 1.25], [29.8, 0.4, GZ + 1.25], [29, 0, GZ + 1.36]], MOD_D);
  });

  /** Per frame (after poseUnit): wheels and links follow the distance travelled, the road wheels bounce a little, the commander looks about. */
  const pose = (u = {}, tt = 0, m = {}) => {
    const dist = m.dist || 0, mv = Math.min(1, (m.mv || 0) / 8);
    if (!PERF.on) { tracks.run(dist); sprSet.roll(dist); idlSet.roll(dist); rolSet.roll(dist); roadSet.roll(dist, (i) => mv * 0.2 * (0.5 + 0.5 * Math.sin(dist * 0.12 + i * 2.1))); }
    poseCommander(cmd, S, u, tt, 0.7);
  };
  return { tg, bg, ec: 1, es: 0, pose, piv: [15.5 * S, GZ * S], ej: [-16.5 * S, 13.6 * S] };
}
