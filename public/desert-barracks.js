// desert-barracks.js - three looks of the barracks for the desert skin (skin.js). The grey-blue hologram slab does not belong in the sand:
// here the barracks is built from sand, adobe, tarp and concrete colours; only small team-colour parts say whose it is.
//   1 Adobe fortress   - mud-brick walls with crenels, arched gates, corner towers, banners
//   2 Field camp       - tarp hangars with camouflage nets, Hesco barriers, watch towers
//   3 Dug-in bunker    - low concrete bunker in a sand berm, camouflage strips on the roof, masts
// The choice is stored under wf_barracks; key B cycles it (game.js), window.__barracks(n) sets it. Models only: no rules depend on it.
export const KEY = 'wf_barracks';
let cur = 1;
const listeners = new Set();
try { const v = Number(localStorage.getItem(KEY)); if (v >= 1 && v <= 3) cur = v; } catch (e) { /* no storage: default look */ }
export const barracksLook = () => cur;
export const onBarracks = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export function setBarracks(n) {
  n = ((Math.round(n) - 1 + 3) % 3) + 1;
  cur = n;
  try { localStorage.setItem(KEY, String(n)); } catch (e) { /* the choice is not kept */ }
  for (const fn of listeners) fn(n);
  return n;
}
if (typeof window !== 'undefined') window.__barracks = setBarracks;

const DK = '#3b2f24';

// packed earth under everything, a track to the field and a thin team stripe on the ground at the front
function ground(k, w, d, gap, A, earth = '#b89a6c') {
  k.box(0, 0, w + 40, d + 40, 0, 2, earth);
  k.box(w / 2 + 8 + gap / 2, 0, gap + 20, 34, 0, 2.4, '#a98c60');
  k.box(w / 2 + 22, 0, 3, d + 40, 2, 0.8, A);
}

/** build(k, w, d, h, A, gap, look): w deep (x, towards the field = +), d long (y), h height in kit units. */
export function desertBarracks(k, w, d, h, A, gap, look = cur) {
  ground(k, w, d, gap, A, look === 3 ? '#c4a875' : '#b89a6c');
  const n = 13, P = d / n; // thirteen bays along the front
  const ys = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * P);
  if (look === 1) { // ---- adobe fortress
    const AD = '#cdb086', AD2 = '#bf9f74', AD3 = '#d9c096', top = 2 + h * 0.6;
    k.box(0, 0, w, d, 2, h * 0.6, AD);
    k.box(0, 0, w + 5, d + 5, top, 5, AD2);
    for (let y = -d / 2 + 30; y <= d / 2 - 30; y += 44) for (const s of [-1, 1]) k.box(s * (w / 2 + 1), y, 5, 22, top + 5, 9, AD3); // crenels
    ys.forEach((y, i) => {
      if (i % 3 === 1) { k.box(-22, y, w * 0.5, 150, top + 5, 36, AD3); k.box(-22 + w * 0.25, y, 1.2, 30, top + 19, 12, DK); } // upper storey blocks
      k.box(w / 2, y, 1.5, 34, 2, h * 0.42, DK); // gates
      k.box(w / 2 + 0.3, y, 1.2, 26, 2 + h * 0.42, 4, AD2); // arch top
      k.box(w / 2 + 0.6, y, 2.5, 40, 2 + h * 0.42 + 4, 3, A); // team lintel
      if (i < n - 1) k.box(w / 2 + 1.5, y + P / 2, 0.8, 16, top - 36, 32, A); // banner between the gates
    });
    for (const s of [-1, 1]) { // corner towers
      k.cyl(0, s * (d / 2 - 6), 46, 0, h * 1.55, AD);
      k.cyl(0, s * (d / 2 - 6), 52, h * 1.55, 6, AD2);
      k.box(0, s * (d / 2 - 6), 3, 30, h * 1.55 + 6, 34, A);
    }
  } else if (look === 2) { // ---- field camp
    const KH = '#8b8563', KH2 = '#7a7552', NET = '#a79d74', HB = '#b9a679';
    k.box(w / 2 + 34, 0, 16, d + 20, 2, 16, HB); // Hesco barrier along the front
    k.box(w / 2 + 34, 0, 16.5, d + 20, 2 + 10, 3, '#8f7f58');
    ys.forEach((y, i) => {
      k.box(0, y, w * 0.92, P - 24, 2, h * 0.38, KH); // stepped tarp roof
      k.box(-6, y, w * 0.74, P - 34, 2 + h * 0.38, h * 0.2, KH2);
      k.box(-10, y, w * 0.5, P - 44, 2 + h * 0.58, h * 0.12, KH);
      k.box(w * 0.46, y, 1.4, P * 0.55, 2, h * 0.3, DK); // open bay
      k.box(w / 2 + 14, y, 50, P - 30, 2 + h * 0.46, 2, NET); // camouflage net awning
      for (const s of [-1, 1]) k.cyl(w / 2 + 36, y + s * (P / 2 - 26), 2, 2, h * 0.46, '#4a4430');
      k.box(-6, y, 50, 50, 2 + h * 0.7, 0.8, A); // team marking on the roof
      if (i % 4 === 2) { // watch tower
        for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box(w / 2 + 52 + a * 8, y + b * 8, 4, 4, 2, 52, '#5a5034');
        k.box(w / 2 + 52, y, 30, 30, 54, 16, KH2);
        k.box(w / 2 + 52, y, 34, 34, 70, 3, KH);
        k.box(w / 2 + 52, y, 2, 22, 73, 14, A);
      }
    });
  } else { // ---- dug-in bunker
    const SD = '#c6aa7a', SD2 = '#bfa171', CO = '#b3a88e';
    k.box(w / 2 + 8, 0, 16, d + 24, 0, 10, SD2); // sand berm, stepped
    k.box(w / 2 + 22, 0, 14, d + 30, 0, 5, SD);
    k.box(-8, 0, w * 0.75, d, 2, h * 0.5, CO);
    k.box(-8, 0, w * 0.8, d + 4, 2 + h * 0.5, 4, '#a89d84');
    const roof = 2 + h * 0.5 + 4;
    ys.forEach((y, i) => {
      k.box(-8, y, w * 0.7, P * 0.45, roof, 1.2, i % 2 ? '#9d9068' : '#8a8160', i % 2 ? 0.12 : -0.12); // camouflage strips
      k.box(w * 0.375 - 8 + 6, y, 36, 46, 2, h * 0.36, DK); // entrance sunk into the berm
      k.box(w * 0.375 - 8 + 24, y, 3, 50, 2 + h * 0.36, 4, A); // team lintel
      for (const s of [-1, 1]) k.box(w * 0.375 - 8 + 24, y + s * 28, 20, 5, 2, 30, CO); // blast walls
      if (i % 4 === 0) { k.cyl(-30, y, 1.6, roof, 70, '#4a4a44'); k.box(-30, y, 1.2, 22, roof + 60, 1.2, '#4a4a44'); k.box(-30, y, 8, 8, roof + 68, 4, A); }
      k.box(-40, y + P * 0.28, 12, 12, roof, 8, '#8f866f'); // vent
    });
  }
}
