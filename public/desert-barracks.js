// desert-barracks.js - the barracks of the desert skin (skin.js): one long base that shows what comes out of it.
//   middle      infantry barracks: adobe walls, crenels, arched gates, sandbags
//   next to it  vehicle halls: open bays with a camouflage net and a parked tank
//   both ends   helicopter pads on the roof with a parked helicopter (the rotor turns), a corner tower each
//   everywhere  small flags in the team colour on the roofs, a big one on a mast in the middle (they wave, see fx.flag)
// k = kit of models3d.js, w deep (x, towards the field = +) and d long (y), h height in kit units, A = team colour,
// fx = { flag, rotor, blink } registers the moving parts, which models3d.js creates after baking the static parts.
const DK = '#3b2f24', AD = '#cdb086', AD2 = '#bf9f74', AD3 = '#d9c096', KH = '#8b8563', KH2 = '#7a7552', NET = '#a79d74', CO = '#b3a88e', OLV = '#6f6c4a', POLE = '#4a4a44';

// packed earth under everything, a track to the field and a thin team stripe on the ground at the front
function ground(k, w, d, gap, A) {
  k.box(0, 0, w + 40, d + 40, 0, 2, '#b89a6c');
  k.box(w / 2 + 8 + gap / 2, 0, gap + 20, 34, 0, 2.4, '#a98c60');
  k.box(w / 2 + 22, 0, 3, d + 40, 2, 0.8, A);
}

// a parked tank, nose towards +x: hull, tracks, turret, gun, a team-colour stripe
function tank(k, x, y, z, A) {
  k.box(x, y - 14, 60, 8, z, 9, '#4a4636'); k.box(x, y + 14, 60, 8, z, 9, '#4a4636'); // tracks
  k.box(x, y, 56, 24, z + 3, 8, OLV);
  k.box(x - 4, y, 26, 20, z + 11, 8, '#7a7752');
  k.box(x + 22, y, 42, 3, z + 15, 3, '#3a3a34'); // gun
  k.box(x + 6, y, 4, 8, z + 11, 2, A);
}

// a parked helicopter on a pad, nose towards +x; its rotor is a moving part
function heli(k, fx, x, y, z) {
  k.box(x, y, 44, 14, z + 4, 12, '#5d6046'); // body
  k.box(x + 20, y, 14, 12, z + 7, 8, '#2a3a40'); // cockpit glass
  k.box(x - 34, y, 40, 5, z + 10, 5, '#5d6046'); // tail boom
  k.box(x - 54, y, 4, 2, z + 10, 14, '#5d6046'); // tail fin
  k.box(x, y - 8, 40, 2, z, 3, '#33352a'); k.box(x, y + 8, 40, 2, z, 3, '#33352a'); // skids
  k.cyl(x, y, 2, z + 16, 6, '#33352a'); // rotor mast
  fx.rotor(x, y, z + 22, 62, 22);
  fx.rotor(x - 54, y + 3, z + 16, 10, 30, 'tail');
}

/** build(k, w, d, h, A, gap, fx) */
export function desertBarracks(k, w, d, h, A, gap, fx) {
  ground(k, w, d, gap, A);
  const n = 13, P = d / n, hb = h * 0.62, top = 2 + hb;
  const ys = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * P);
  const part = (i) => (i <= 1 || i >= 11 ? 'heli' : i <= 4 || i >= 8 ? 'veh' : 'inf');
  ys.forEach((y, i) => {
    const t = part(i), L = P - 6; // each segment is a little shorter than its slot: a joint between them
    if (t === 'inf') { // ---- infantry barracks (adobe)
      k.box(0, y, w, L, 2, hb, AD);
      k.box(0, y, w + 5, L + 4, top, 5, AD2);
      for (let c = -L / 2 + 14; c <= L / 2 - 14; c += 44) for (const s of [-1, 1]) k.box(s * (w / 2 + 1), y + c, 5, 22, top + 5, 9, AD3); // crenels
      k.box(w / 2, y, 1.5, 34, 2, hb * 0.66, DK); // gate
      k.box(w / 2 + 0.3, y, 1.2, 26, 2 + hb * 0.66, 4, AD2);
      k.box(w / 2 + 0.6, y, 2.5, 40, 2 + hb * 0.66 + 4, 3, A); // team lintel
      for (const s of [-1, 1]) { k.box(w / 2 + 0.4, y + s * 70, 1.2, 16, 22, 20, '#2a2620'); k.box(w / 2 + 0.6, y + s * 70, 1.4, 20, 18, 4, AD2); } // windows with a sill
      k.box(w / 2 + 9, y, 9, 56, 2, 7, '#b9a679'); k.box(w / 2 + 9, y, 9.5, 56, 9, 3, '#a8956a'); // sandbags before the gate
      if (i === 6) { // the middle one: an upper storey and the big flag
        k.box(-22, y, w * 0.5, 150, top + 5, 38, AD3);
        k.box(-22 + w * 0.25, y, 1.2, 30, top + 19, 14, '#2a2620');
        k.box(-22, y, w * 0.5 + 6, 154, top + 43, 4, AD2);
        k.cyl(w / 2 - 6, y, 2.6, 2, hb + 160, POLE);
        fx.flag(w / 2 - 6, y, hb + 150, 78, 44, -Math.PI / 2, 1.3);
        k.cyl(w / 2 - 6, y, 5, hb + 158, 5, '#c9a548');
      }
    } else if (t === 'veh') { // ---- vehicle hall: roof on pillars over an open bay, a net outside, a tank inside
      k.box(-w * 0.36, y, w * 0.28, L, 2, hb, KH); // back wall block
      for (const s of [-1, 1]) k.box(0, y + s * (L / 2 - 6), w, 12, 2, hb, KH); // side walls
      k.box(0, y, w, L, 2 + hb * 0.78, hb * 0.22, KH2); // roof slab
      k.box(-8, y, w * 0.74, L - 24, top, 8, KH); k.box(-14, y, w * 0.5, L - 44, top + 8, 7, KH2); // stepped tarp roof
      k.box(w / 2 + 14, y, 50, L - 24, 2 + hb * 0.7, 2, NET); // camouflage net awning
      for (const s of [-1, 1]) k.cyl(w / 2 + 36, y + s * (L / 2 - 20), 2, 2, hb * 0.7, '#4a4430');
      tank(k, 14, y, 2, A);
      k.box(-6, y, 46, 46, top + 15, 0.8, A); // team marking on the roof
      for (const s of [-1, 1]) k.cyl(w / 2 + 12, y + s * (L / 2 - 14), 5, 2, 10, i % 2 ? '#8a5a3a' : '#4d5a3a'); // barrels
    } else { // ---- helicopter pad on the roof
      k.box(0, y, w, L, 2, hb, AD); k.box(0, y, w + 5, L + 4, top, 5, AD2);
      const pz = top + 5;
      k.box(0, y, w * 0.9, L - 12, pz, 2, '#9a9282'); // pad
      for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box(sx * (w * 0.45 - 6), y + sy * (L / 2 - 14), 8, 8, pz + 2, 1, A); // corner markers
      k.box(-4, y, 6, 36, pz + 2, 0.8, '#efe8d6'); k.box(-4, y - 18, 6, 6, pz + 2, 0.8, '#efe8d6'); k.box(-4, y + 18, 6, 6, pz + 2, 0.8, '#efe8d6'); // an H painted on the pad (in simple bars)
      heli(k, fx, 8, y, pz + 2);
      k.box(w / 2, y, 1.5, 26, 2, hb * 0.5, DK); k.box(w / 2 + 0.6, y, 2.5, 32, 2 + hb * 0.5, 3, A);
    }
    // a small flag on every roof edge, alternately at the left and the right end of the segment
    const fy = y + (i % 2 ? -1 : 1) * (L / 2 - 14);
    k.cyl(w / 2 - 6, fy, 1.4, top + (t === 'veh' ? 6 : 5), 40, POLE);
    fx.flag(w / 2 - 6, fy, top + (t === 'veh' ? 6 : 5) + 34, 36, 21, -Math.PI / 2, i * 0.9);
  });
  for (const s of [-1, 1]) { // corner towers with a flag and a beacon
    const ty = s * (d / 2 - 8);
    k.cyl(0, ty, 46, 0, h * 1.5, AD); k.cyl(0, ty, 52, h * 1.5, 6, AD2);
    for (let c = 0; c < 8; c++) { const a = (c / 8) * Math.PI * 2; k.box(Math.cos(a) * 49, ty + Math.sin(a) * 49, 9, 9, h * 1.5 + 6, 9, AD3); }
    k.cyl(0, ty, 1.8, h * 1.5 + 6, 46, POLE);
    fx.flag(0, ty, h * 1.5 + 44, 50, 30, -Math.PI / 2, s + 2);
    fx.blink(0, ty, h * 1.5 + 54, '#ff4a2a', s);
  }
}
