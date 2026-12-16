// model-fortlv.js - what the research "Befestigungen Stufe 2 / 3" adds to the looks of an emplacement (mor, mg, pak), on the ground and on a roof.
// Level 1 is the plain model. Level 2: concrete blocks (ground) or steel corner plates (roof), a steel gun shield, team stripes.
// Level 3: taller blocks, a bigger shield, a camouflage canopy on four posts (not for the howitzer, its barrel needs the sky) and an antenna mast with a team light.
// Looks only. Units are model units: x forward, y sideways, z height.
import { parts, PAL } from './model-parts.js';

const GZ = 0.5;
const SPEC = { mg: { sx: 4.6, sw: 9, sz: 5.2, sh: 7, R: 13 }, pak: { sx: 4, sw: 12, sz: 4.5, sh: 9, R: 13 }, mor: { sx: 5.5, sw: 14, sz: 4, sh: 10, R: 21 } };

/** base: the group of everything that stands still, tg: the group that turns to the target. */
export function addFortLevel({ lv, kind, compact, base, tg, mat, S, sh }) {
  const k = SPEC[kind], R = compact ? 8.5 : k.R, CON = lv >= 3 ? '#8f8e87' : '#74736c', CON_D = lv >= 3 ? '#6e6d67' : '#5a5953';
  const b = parts(S);
  if (compact) { // steel corner plates round the plate of the roof version
    for (const [x, y] of [[7.4, 6.4], [7.4, -6.4], [-7.4, 6.4], [-7.4, -6.4]]) b.box(x, y, 3.2, 3.2, GZ, lv >= 3 ? 5 : 3.4, PAL.STEEL);
    b.box(0, 7.4, 13, 1, GZ, lv >= 3 ? 3.4 : 2.2, CON); b.box(0, -7.4, 13, 1, GZ, lv >= 3 ? 3.4 : 2.2, CON);
  } else { // a fan of concrete blocks in front, two rows high at level 3
    for (let i = -3; i <= 3; i++) {
      const an = (i / 3) * 1.15, x = Math.cos(an) * (R + 1.5), y = Math.sin(an) * (R + 1.5);
      b.at(x, y, an, GZ, (q) => { q.box(0, 0, 3.2, 6.6, 0, 3.8, CON); q.box(0, 0, 3.4, 6.8, 3.8, 0.5, CON_D); if (lv >= 3) q.box(0, 0, 3.2, 6.6, 4.3, 3.6, CON); q.box(1.7, 0, 0.1, 5.4, 1.6, 0.9, sh.C); });
    }
  }
  b.box(-R * 0.55, R * 0.7, 3.6, 3.6, GZ, 0.5, sh.C); // team marker on the ground
  if (lv >= 3) {
    b.tube([-R * 0.6, -R * 0.7, GZ], [-R * 0.6, -R * 0.7, 24], 0.38, 0.28, PAL.STEEL, 6); // antenna mast
    b.disc(-R * 0.6, -R * 0.7, 24, 0.9, 0.9, sh.C, 6);
    if (kind !== 'mor') { // canopy on four posts, camouflage in the team's dark shade
      const px = R * 0.62, py = R * 0.7, z = compact ? 17 : 18;
      for (const [x, y] of [[px, py], [px, -py], [-px, py], [-px, -py]]) b.tube([x, y, GZ], [x, y, z], 0.45, 0.4, PAL.STEEL, 6);
      b.box(0, 0, px * 2 + 3, py * 2 + 3, z, 0.8, sh.D);
      b.box(0, 0, px * 2 + 3.4, 0.9, z + 0.8, 0.3, sh.C);
    }
  }
  b.flush(base, mat);
  // the shield that turns with the gun
  const t = parts(S), big = lv >= 3 ? 1.25 : 1;
  t.box(k.sx, 0, 1.1, k.sw * big, k.sz, k.sh * big, PAL.STEEL);
  t.box(k.sx + 0.65, 0, 0.3, k.sw * 0.8 * big, k.sz + k.sh * big * 0.62, 0.9, sh.C);
  t.box(k.sx + 0.3, 0, 0.6, k.sw * big + 0.8, k.sz + k.sh * big, 0.5, PAL.GUN);
  t.flush(tg, mat);
}
