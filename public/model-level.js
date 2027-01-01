// model-level.js - what a soldier (and the Guerrillero's horse) looks like on level II and III (Bene 26.12.2026: "es soll sich wirklich belohnend
// anfühlen"). A man of level II wears another camouflage, a mask over his mouth, a wider plate carrier, shoulder and knee armour; on level III he is
// the elite of his faction: dark uniform, full armour with plates on arms and legs, his own headgear and a better weapon.
// The parts of model-tf.js are drawn as they are, only dyed (b.dress), and the armour of this file goes over them with the same fine builder.
// Coordinates as there: x forward, y sideways (+ = right), z up. Team colour stays on the shoulders. Colours and pieces chosen by the AI.
import { pattern, roleOf, helmet, headset, face, radio, rail, bar, slab, Y, h3, BLACK, DARK, GUN, STEEL, GLASS, SKIN, SKIN_D, SKIN_L } from './model-tf.js';

const BONE = '#d9d3c2', GOLD = '#dfb347', GLOW_G = '#8dffb4', GLOW_R = '#ff4a26', GLOW_A = '#ffc04a';
/** One look per faction and level: cloth and trousers, armour (gear) and its dark side, boots, gloves, mask, metal trim, glowing lenses. */
const LOOK = {
  aegis: {
    2: { cloth: pattern('tiger', '#66734a', '#3f4c33', '#838a60', '#20261b'), gear: '#4b543b', gearD: '#333a2a', boot: '#3c3527', glove: '#2c3126', mask: '#2f3629', trim: '#7d8560', lens: '#d08a2c' },
    3: { cloth: pattern('blotch', '#434c54', '#2b3238', '#5e6a73', '#181c1f'), gear: '#46515a', gearD: '#23292e', boot: '#141517', glove: '#121315', mask: '#17191c', trim: '#a9b6bf', lens: GLOW_G },
  },
  krasny: {
    2: { cloth: pattern('digi', '#8b969b', '#5b676e', '#b3bcbf', '#313a40'), gear: '#434c52', gearD: '#2b3136', boot: '#202224', glove: '#1d1f21', mask: '#262a2d', trim: '#8a9499', lens: '#c23b22' },
    3: { cloth: pattern('blotch', '#38302e', '#211c1b', '#7a2820', '#121010'), gear: '#62676c', gearD: '#2a2d30', boot: '#121111', glove: '#111010', mask: '#171616', trim: '#c8281c', lens: GLOW_R },
  },
  cartel: {
    2: { cloth: pattern('blotch', '#4b4e54', '#33363b', '#61656c', '#1f2124'), pants: pattern('blotch', '#8d7f60', '#75684c', '#a3967a', '#574c37'), gear: '#25272b', gearD: '#151619', boot: '#3b2d1f', glove: '#17181a', mask: '#1b1c1f', trim: '#8e9095', lens: '#0c0d0f' },
    3: { cloth: pattern('blotch', '#2c2e34', '#1c1d21', '#3b3d45', '#111215'), pants: pattern('blotch', '#26272c', '#1b1c20', '#32343a', '#101114'), gear: '#26282d', gearD: '#131417', boot: '#0f0f11', glove: '#0e0e10', mask: BONE, trim: GOLD, lens: '#ffcf5a' },
  },
  freedom: {
    2: { cloth: pattern('tiger', '#8a7c4a', '#545a30', '#a5965e', '#2a2817'), gear: '#5b4a30', gearD: '#3a2f1e', boot: '#33271a', glove: '#33291c', mask: pattern('check', '#c9bb94', '#2c2a25', '#6f6650', '#1a1916'), trim: '#a58a4c', lens: '#b4762a' },
    3: { cloth: pattern('blotch', '#4a3f2e', '#2f291e', '#7a3022', '#1a1610'), gear: '#77705f', gearD: '#38342b', boot: '#17130f', glove: '#17130f', mask: pattern('check', '#9c2a22', '#17130f', '#5a1713', '#0f0c0a'), trim: '#d39a3f', lens: GLOW_A },
  },
};
const FACTION = { ak: 'aegis', gl: 'aegis', snp: 'aegis', jav: 'aegis', crew: 'aegis', uzi: 'cartel', smu: 'cartel', erp: 'cartel', sic: 'cartel', fco: 'cartel', bos: 'cartel', flame: 'krasny', rpg: 'krasny', snk: 'krasny', eli: 'krasny', ama: 'krasny', rek: 'krasny',
  rsn: 'freedom', gue: 'freedom', gur: 'freedom', grb: 'freedom', mol: 'freedom', rkt: 'freedom', pil: 'freedom', prs: 'aegis', oba: 'krasny', com: 'freedom' };
export const levelFaction = (role) => FACTION[role] || FACTION[role.replace(/\d+$/, '')] || 'aegis';

/** The dye of a role: his own cloth, armour, boots -> those of the level. Skin is never dyed (a bare chest stays one). */
const DYES = new Map();
function dye(role, lv) {
  const key = role + lv; let m = DYES.get(key); if (m) return m;
  const R = roleOf(role), L = LOOK[levelFaction(role)][lv], skin = new Set([SKIN, SKIN_D, SKIN_L, R.skin]);
  m = new Map();
  const put = (from, to) => { if (from && !skin.has(from)) m.set(from, to); };
  put(R.glove, L.glove); put(R.boot, L.boot); put(R.gearD, L.gearD); put(R.gear, L.gear); put(R.belt, L.gearD);
  put(R.helm, L.cloth); put(R.pants, L.pants || L.cloth); put(R.cloth, L.cloth);
  if (R.sole && R.civil) put(R.sole, '#0c0c0d');
  DYES.set(key, m); return m;
}

// ---------------------------------------------------------------- body armour ----
const sides = [-1, 1];
/** A plate with a raised middle: rows [half width, z], from x0 to the face x1. */
const plate = (b, rows, x0, x1, c, ridge = 0.14) => b.hull(rows.flatMap(([w, z]) => sides.flatMap((s) => [[x0, s * w, z], [x1 - ridge * Math.sign(x1), s * (w - 0.12), z], [x1, s * w * 0.55, z]])), c, 22);

function armourChest(b, L, lv, R, mode, sh) {
  const top = lv > 2;
  // the wide carrier: front and back plate, broad straps, side plates
  plate(b, [[1.6, 10.75], [2.0, 11.4], [2.05, 13.0], [1.45, 14.1]], 1.0, 2.2, L.gear);
  plate(b, [[1.7, 10.75], [2.05, 11.4], [2.1, 13.1], [1.5, 14.2]], -1.0, -2.05, L.gear);
  for (const s of sides) {
    b.strap([[1.85, s * 1.1, 13.6], [1.42, s * 1.28, 14.55], [0.35, s * 1.32, 14.95], [-0.7, s * 1.28, 14.82], [-1.7, s * 1.1, 14.0]], top ? 0.95 : 0.8, 0.3, L.gear);
    b.hull([10.85, 12.7].flatMap((z) => [[1.35, s * 1.7, z], [1.2, s * 2.3, z], [-1.0, s * 2.36, z], [-1.4, s * 1.7, z]]), L.gearD, 25);
    b.box(0.1, s * 2.42, 11.0, 1.7, 0.34, 1.5, L.gear, 0.14); // side plate
  }
  // upper breast plate, above the pouches
  if (top) {
    plate(b, [[1.45, 12.55], [1.95, 12.9], [1.85, 13.75], [1.2, 14.3]], 1.6, 2.62, L.gear, 0.2);
    b.strap([[2.0, -1.95, 12.9], [2.62, -1.0, 12.74], [2.7, 0, 12.7], [2.62, 1.0, 12.74], [2.0, 1.95, 12.9]], 0.24, 0.12, L.trim, [0, 0, 1]);
    b.box(2.6, 1.15, 13.35, 0.1, 0.62, 0.36, sh.C, 0.03); // the patch of his side
    // collar guard, high at the back
    b.hull(sides.flatMap((s) => [[-0.9, s * 1.35, 14.5], [-1.35, s * 0.8, 14.5], [-0.95, s * 1.3, 15.65], [-1.4, s * 0.75, 15.85], [-0.75, s * 1.3, 14.5], [-0.8, s * 1.25, 15.6]]), L.gearD, 30);
    for (const s of sides) b.hull([[0.9, s * 1.25, 14.55], [-0.9, s * 1.5, 14.55], [0.8, s * 1.4, 15.1], [-0.9, s * 1.55, 15.5], [0.8, s * 1.15, 15.05], [-0.9, s * 1.25, 15.45]], L.gearD, 30);
  } else {
    plate(b, [[1.3, 12.7], [1.7, 13.0], [1.55, 13.9]], 1.6, 2.36, L.gearD, 0.1);
    b.box(2.36, 0.9, 13.15, 0.1, 0.7, 0.42, sh.C, 0.03);
  }
  // pouches by what he carries
  if (mode === 'throw') { // bottles in loops, all round the belt line
    for (const y of [-1.45, -0.75, -0.05, 0.65, 1.35]) { b.tube([[2.5, y, 10.7, 0.29], [2.5, y, 11.7, 0.29], [2.5, y, 12.0, 0.13], [2.5, y, 12.35, 0.12]], '#4f7a4c', 8); b.fine(() => b.box(2.5, y, 12.3, 0.14, 0.14, 0.34, '#d8cdb0', 0.03)); }
    b.box(2.3, 0, 10.95, 0.62, 3.5, 0.42, L.gearD, 0.1);
  } else if (mode === 'tube') {
    for (const s of sides) b.box(2.4, s * 0.95, 10.85, 0.66, 1.35, 1.5, L.gear, 0.2);
    b.fine(() => { for (const s of sides) b.box(2.76, s * 0.95, 11.9, 0.08, 1.2, 0.2, L.gearD, 0.03); });
  } else {
    for (const y of [-1.2, -0.4, 0.4, 1.2]) { b.box(2.42, y, 10.85, 0.58, 0.72, 1.45, L.gear, 0.12); b.box(2.4, y, 12.3, 0.32, 0.5, 0.3, BLACK, 0.06); b.fine(() => b.box(2.74, y, 11.4, 0.06, 0.2, 0.8, L.gearD, 0.02)); }
  }
  b.fine(() => {
    for (const z of [11.5, 12.1, 12.7, 13.3]) b.box(-2.1, 0, z, 0.1, 3.2, 0.16, L.gearD, 0.03);
    b.tube([[1.6, -1.5, 14.0, 0.07], [2.3, -1.6, 13.3, 0.07], [2.35, -1.7, 12.4, 0.07]], BLACK, 5);
    b.box(2.3, -1.65, 12.35, 0.34, 0.42, 0.8, DARK, 0.1); // hand microphone
  });
}

function armourPelvis(b, L, lv) {
  b.body(0, 0, [[9.3, 4.3, 2.9, -0.02], [10.05, 4.0, 2.72]], L.gearD, 0.7);
  for (const s of sides) b.box(0.1, s * 2.15, 8.75, 1.5, 0.5, 1.25, L.gear, 0.16);
  if (lv > 2) { // groin and hip plates
    b.hull([[1.25, -0.85, 9.4], [1.25, 0.85, 9.4], [1.55, -0.8, 9.4], [1.55, 0.8, 9.4], [1.45, -0.3, 7.7], [1.45, 0.3, 7.7], [1.2, -0.3, 7.7], [1.2, 0.3, 7.7]], L.gear, 25);
    b.box(1.5, 0, 9.42, 0.16, 0.8, 0.5, L.trim, 0.05);
  }
}

function armourThigh(b, L, lv, side) {
  const y = side * 1.08;
  if (lv > 2) {
    b.hull([[8.15, 0.8, 1.35], [7.3, 0.98, 1.62], [6.1, 0.92, 1.5], [5.35, 0.62, 1.3]].flatMap(([z, w, x]) => [[x - 0.5, y - w, z], [x - 0.5, y + w, z], [x, y - w * 0.5, z], [x, y + w * 0.5, z]]), L.gear, 25);
    b.strap([[0.95, y - 0.95, 6.0], [1.45, y, 5.86], [0.95, y + 0.95, 6.0]], 0.2, 0.12, L.trim, [0, 0, 1]);
  }
  b.fine(() => { for (const z of lv > 2 ? [5.9, 7.4] : [6.0]) b.strap([[1.05, y + 0.85, z], [0.1, y + 1.16, z], [-1.2, y, z], [0.1, y - 1.16, z], [1.05, y - 0.85, z]], 0.26, 0.09, BLACK, [0, 0, 1]); });
}

function armourShin(b, L, lv, side) {
  const y = side * 1.08;
  // a hard knee cap with its rim
  b.hull([[5.15, 0.45, 1.25], [4.9, 0.78, 1.42], [4.2, 0.82, 1.52], [3.75, 0.5, 1.35]].flatMap(([z, w, x]) => [[x - 0.6, y - w, z], [x - 0.6, y + w, z], [x, y - w * 0.55, z], [x, y + w * 0.55, z]]), L.gear, 28);
  if (lv > 2) {
    b.hull([[3.7, 0.78, 1.08], [3.0, 0.82, 1.14], [1.7, 0.62, 1.1]].flatMap(([z, w, x]) => [[x - 0.6, y - w, z], [x - 0.6, y + w, z], [x, y - w * 0.4, z], [x, y + w * 0.4, z]]), L.gear, 25); // greave
    b.box(1.52, y, 4.4, 0.1, 0.7, 0.22, L.trim, 0.04);
    b.fine(() => { for (const z of [2.0, 3.2]) b.strap([[0.7, y + 0.8, z], [-0.2, y + 0.95, z], [-1.12, y, z], [-0.2, y - 0.95, z], [0.7, y - 0.8, z]], 0.22, 0.08, BLACK, [0, 0, 1]); });
  }
}

function armourUpper(b, L, lv, side, sh) {
  const y0 = side * 2.45, oy = (d) => y0 + side * d;
  const lame = (z0, z1, out0, out1, hx, c) => b.hull([[z0, out0, hx], [(z0 + z1) / 2, (out0 + out1) / 2 + 0.1, hx + 0.04], [z1, out1, hx * 0.86]].flatMap(([z, o, x]) => [[x, oy(o * 0.72), z], [-x, oy(o * 0.72), z], [x * 0.55, oy(o), z], [-x * 0.55, oy(o), z], [x, oy(-0.2), z + 0.1], [-x, oy(-0.2), z + 0.1]]), c, 28);
  if (lv > 2) { // three overlapping plates, the lowest edge with a rim, his side's colour on the top one
    lame(12.2, 13.2, 1.28, 1.34, 1.08, L.gearD);
    lame(13.0, 14.1, 1.42, 1.48, 1.2, L.gear);
    lame(13.95, 15.2, 1.58, 0.75, 1.26, L.gear);
    b.strap([[1.2, oy(1.05), 13.98], [0.6, oy(1.62), 13.98], [-0.6, oy(1.62), 13.98], [-1.2, oy(1.05), 13.98]], 0.24, 0.14, L.trim, [0, 0, 1]);
    b.hull([[-0.5, oy(1.5), 14.2], [0.5, oy(1.5), 14.2], [-0.45, oy(1.2), 14.85], [0.45, oy(1.2), 14.85], [-0.5, oy(1.72), 14.2], [0.5, oy(1.72), 14.2], [-0.45, oy(1.36), 14.92], [0.45, oy(1.36), 14.92]], sh.C, 20);
  } else {
    lame(13.15, 14.9, 1.3, 0.85, 1.12, L.gear);
    b.hull([[-0.5, oy(1.2), 13.45], [0.5, oy(1.2), 13.45], [-0.45, oy(1.12), 14.35], [0.45, oy(1.12), 14.35], [-0.5, oy(1.42), 13.45], [0.5, oy(1.42), 13.45], [-0.45, oy(1.3), 14.35], [0.45, oy(1.3), 14.35]], sh.C, 20);
  }
}

function armourFore(b, L, lv, side) {
  const y = side * 2.45, oy = (d) => y + side * d;
  if (lv > 2) { // bracer
    b.hull([[10.1, 0.95, 0.62], [9.4, 0.98, 0.62], [8.6, 0.78, 0.5]].flatMap(([z, o, x]) => [[x, oy(o * 0.75), z], [-x, oy(o * 0.75), z], [x * 0.5, oy(o), z], [-x * 0.5, oy(o), z], [x, oy(0.2), z], [-x, oy(0.2), z]]), L.gear, 28);
    b.box(0, oy(0.98), 9.95, 0.7, 0.08, 0.12, L.trim, 0.02);
  }
  b.hull([[-0.98, y - 0.6, 10.3], [-0.98, y + 0.6, 10.3], [-1.05, y - 0.5, 11.35], [-1.05, y + 0.5, 11.35], [-0.6, y - 0.8, 10.2], [-0.6, y + 0.8, 10.2], [-0.6, y - 0.8, 11.45], [-0.6, y + 0.8, 11.45]], L.gearD, 30); // elbow
  if (lv > 2) b.fine(() => b.box(0, oy(0.56), 7.5, 0.9, 0.16, 0.5, L.gear, 0.06)); // knuckle plate
}

// ---------------------------------------------------------------- heads ----
/** A cloth mask from the throat up to the nose. */
const gaiter = (b, c, z1 = 15.98) => b.body(0.32, 0, [[14.6, 1.95, 2.15, 0.02], [15.0, 1.75, 2.0, 0.12], [15.4, 2.02, 2.36, 0.12], [z1, 2.2, 2.56, 0.02]], c, 0.9, 16);
/** The whole head under cloth, a slit open for the eyes. */
function balaclava(b, c) {
  gaiter(b, c, 16.06);
  b.body(0.26, 0, [[16.62, 2.24, 2.5], [17.2, 2.06, 2.36, -0.04], [17.62, 1.6, 1.9, -0.08], [17.86, 0.8, 0.95, -0.08]], c, 0.9, 16);
  b.body(-0.42, 0, [[15.6, 2.0, 1.3], [16.3, 2.22, 1.6], [16.9, 2.16, 1.6]], c, 0.9, 14); // round the back
}
/** A moulded half mask over nose, cheeks and chin, with vents. */
function halfMask(b, c, dark, lens) {
  b.hull([[14.95, 0.62, 1.15, 1.72], [15.3, 0.92, 1.0, 1.92], [15.8, 1.1, 0.72, 1.96], [16.12, 1.08, 0.75, 1.72]].flatMap(([z, w, back, x]) => [[back, -w, z], [back, w, z], [x, -w * 0.36, z], [x, w * 0.36, z]]), c, 26);
  for (const s of sides) { b.box(1.62, s * 0.62, 15.35, 0.4, 0.34, 0.34, dark, 0.1); b.fine(() => { for (const z of [15.2, 15.45]) b.box(1.96, s * 0.2, z, 0.06, 0.26, 0.09, dark, 0.01); }); }
  b.fine(() => { for (const s of sides) b.strap([[0.8, s * 1.12, 15.75], [0, s * 1.24, 16.0], [-0.9, s * 0.95, 16.2]], 0.2, 0.08, BLACK, [0, 0, 1]); });
}
/** Goggles over the eyes with one wide lens. */
function goggles(b, c, lens) {
  b.body(1.12, 0, [[16.0, 1.98, 0.95], [16.66, 2.04, 1.0]], c, 0.6);
  b.hull([[1.62, -0.82, 16.1], [1.62, 0.82, 16.1], [1.62, -0.85, 16.56], [1.62, 0.85, 16.56], [1.74, -0.5, 16.12], [1.74, 0.5, 16.12], [1.74, -0.55, 16.54], [1.74, 0.55, 16.54]], lens, 30);
  b.strap([[0.8, -1.22, 16.34], [-0.4, -1.42, 16.42], [-1.35, 0, 16.5], [-0.4, 1.42, 16.42], [0.8, 1.22, 16.34]], 0.3, 0.08, BLACK, [0, 0, 1]);
}
/** Four night vision tubes in front of the eyes, on an arm from the helmet. */
function quadNvg(b, lens) {
  b.box(1.98, 0, 16.75, 0.34, 0.5, 0.95, BLACK, 0.08); b.box(2.05, 0, 16.4, 0.55, 1.7, 0.3, DARK, 0.08);
  for (const [y, yaw] of [[-0.88, -0.32], [-0.33, 0], [0.33, 0], [0.88, 0.32]]) {
    b.tube([[1.75, y, 16.3, 0.24], [2.7, y + yaw * 0.7, 16.3, 0.27], [2.85, y + yaw * 0.8, 16.3, 0.31]], BLACK, 12, 40);
    b.tube([[2.85, y + yaw * 0.8, 16.3, 0.24], [2.9, y + yaw * 0.82, 16.3, 0.23]], lens, 12, 40);
  }
}
/** A deep hood with torn cloth hanging from it: the marksmen. */
function hood(b, L, leaves = true) {
  const m = b.lite ? 10 : 18, ring = (z, w, d, dx, open = 1.0) => Array.from({ length: m }, (_, i) => { const a = 0.62 * open + (i / (m - 1)) * (6.283185 - 1.24 * open); return [0.15 + dx + Math.cos(a) * d / 2, Math.sin(a) * w / 2, z]; });
  const R = [ring(14.5, 3.9, 3.6, -0.3), ring(15.4, 3.0, 3.2, -0.1), ring(16.4, 2.95, 3.4, 0), ring(17.3, 2.7, 3.3, 0, 0.8), ring(18.0, 2.0, 2.7, -0.1, 0.5), ring(18.35, 0.8, 1.2, -0.2, 0.3)];
  const inner = (r) => r.map(([x, y, z]) => [0.1 + (x - 0.1) * 0.9, y * 0.9, z]);
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i + 1 < m; i++) { const q = [R[k][i], R[k][i + 1], R[k + 1][i], R[k + 1][i + 1]]; b.hull([...q, ...inner(q)], L.cloth, 50); }
  b.tube([[1.45, -1.05, 15.4, 0.17], [1.72, -1.12, 16.4, 0.18], [1.75, -0.85, 17.35, 0.18], [1.55, 0, 17.95, 0.18], [1.75, 0.85, 17.35, 0.18], [1.72, 1.12, 16.4, 0.18], [1.45, 1.05, 15.4, 0.17]], L.gearD, 8);
  if (!leaves) return;
  const n = b.lite ? 14 : 60, C = L.cloth.camo;
  for (let i = 0; i < n; i++) { // strips of netting
    const a = 1.0 + h3(i, 1, 4) * 4.28, z = 14.6 + h3(i, 2, 6) * 3.4, r = (z > 17.3 ? 1.35 : 1.62) + 0.05, x = 0.1 + Math.cos(a) * r * 1.05, y = Math.sin(a) * r * 0.95, w = 0.13 + 0.12 * h3(i, 5, 5), nx = Math.cos(a), ny = Math.sin(a);
    b.leaf([x - ny * w, y + nx * w, z], [x + ny * w, y - nx * w, z], [x + nx * 0.42, y + ny * 0.42, z - 0.7 - 0.6 * h3(i, 7, 3)], C[i % 4]);
  }
}
/** The closed assault helmet of Krasny Vektor's elite: steel dome, face plate with a glowing slit, neck guard. */
function altyn(b, L, heavy) {
  b.body(0.12, 0, [[14.65, 3.0, 3.0, -0.1], [15.4, 2.75, 3.0], [16.4, 2.85, 3.15]], L.gearD, 0.9, 18); // neck guard
  b.body(0.1, 0, [[16.2, 2.95, 3.25], [16.9, 3.02, 3.36], [17.6, 2.7, 3.05], [18.15, 1.95, 2.25], [18.45, 0.9, 1.05]], L.gear, 0.95, 20);
  b.hull([[14.85, 0.75, 1.0, 1.95], [15.5, 1.12, 1.0, 2.2], [16.7, 1.24, 1.0, 2.24], [17.35, 1.0, 1.1, 1.86]].flatMap(([z, w, back, x]) => [[back, -w, z], [back, w, z], [x, -w * 0.5, z], [x, w * 0.5, z]]), L.gear, 24); // face plate
  b.hull([[2.12, -0.95, 16.08], [2.12, 0.95, 16.08], [2.12, -0.95, 16.5], [2.12, 0.95, 16.5], [2.3, -0.62, 16.1], [2.3, 0.62, 16.1], [2.3, -0.62, 16.48], [2.3, 0.62, 16.48], [1.7, -1.16, 16.1], [1.7, 1.16, 16.1], [1.7, -1.16, 16.48], [1.7, 1.16, 16.48]], '#0b0a0a', 25);
  for (const s of sides) b.box(2.28, s * 0.32, 16.2, 0.1, 0.46, 0.16, L.lens, 0.03); // the eyes glow behind the slit
  for (const s of sides) { b.tube([[1.2, s * 1.34, 16.95, 0.24], [1.2, s * 1.6, 16.95, 0.24]], L.gearD, 10, 40); b.fine(() => { for (const z of [15.15, 15.4, 15.65]) b.box(2.12, s * 0.32, z, 0.1, 0.3, 0.1, '#0b0a0a', 0.01); }); }
  b.strap([[1.86, 0, 16.9], [1.62, 0, 17.66], [1.0, 0, 18.26], [0.1, 0, 18.52], [-0.8, 0, 18.26], [-1.42, 0, 17.66], [-1.62, 0, 16.9]], 0.5, 0.16, L.trim, [0, 1, 0]); // the red stripe over the dome
  if (heavy) for (const s of sides) b.tube([[1.75, s * 0.85, 15.15, 0.36], [2.15, s * 1.2, 14.95, 0.4]], L.gearD, 12, 40);
}
/** A gas mask with two round lenses and a filter. */
function gasMask(b, L) {
  b.hull([[14.95, 0.55, 1.0, 1.7], [15.5, 0.95, 0.8, 1.95], [16.5, 1.08, 0.7, 1.72], [16.95, 0.9, 0.9, 1.5]].flatMap(([z, w, back, x]) => [[back, -w, z], [back, w, z], [x, -w * 0.45, z], [x, w * 0.45, z]]), L.gearD, 30);
  for (const s of sides) { b.tube([[1.5, s * 0.5, 16.3, 0.42], [1.86, s * 0.54, 16.3, 0.4]], BLACK, 14, 40); b.tube([[1.86, s * 0.54, 16.3, 0.31], [1.9, s * 0.545, 16.3, 0.3]], L.lens, 14, 40); }
  b.tube([[1.7, 0.2, 15.35, 0.4], [2.3, 0.45, 15.05, 0.44], [2.5, 0.52, 14.96, 0.44]], '#4b5254', 12, 40);
}
/** The skull of La Familia's elite, worn as a hard mask. */
function skullMask(b, L) {
  b.hull([[14.9, 0.5, 0.9, 1.72], [15.25, 0.78, 0.8, 1.88], [15.75, 0.98, 0.7, 1.78], [16.3, 1.16, 0.6, 1.72], [17.0, 1.08, 0.7, 1.66], [17.4, 0.75, 0.9, 1.35]].flatMap(([z, w, back, x]) => [[back, -w, z], [back, w, z], [x, -w * 0.5, z], [x, w * 0.5, z]]), BONE, 30);
  const DK = '#0c0b0b';
  for (const s of sides) {
    b.hull([[1.6, s * 0.16, 16.2], [1.6, s * 0.86, 16.05], [1.6, s * 0.92, 16.55], [1.6, s * 0.3, 16.62], [1.8, s * 0.2, 16.2], [1.72, s * 0.8, 16.1], [1.72, s * 0.84, 16.5], [1.8, s * 0.32, 16.56]], DK, 30); // sockets
    b.hull([[1.5, s * 0.6, 15.35], [1.5, s * 0.95, 15.8], [1.72, s * 0.62, 15.45], [1.66, s * 0.8, 15.72]], '#a89f8a', 30); // cheekbones in shadow
  }
  b.hull([[1.78, 0, 16.12], [1.78, -0.16, 15.78], [1.78, 0.16, 15.78], [1.92, 0, 16.0], [1.9, -0.1, 15.82], [1.9, 0.1, 15.82]], DK, 30); // nose
  b.box(1.86, 0, 15.33, 0.08, 0.92, 0.07, DK, 0.01);
  b.fine(() => { for (let i = -3; i <= 3; i++) b.box(1.86, i * 0.135, 15.17, 0.08, 0.035, 0.38, DK, 0.005); });
}
/** A cloth wrapped round head and face (the shemagh of the Rebels): folds over the crown, a tail at the back, only the eyes free. */
function shemagh(b, L, tail) {
  gaiter(b, L.mask, 16.0);
  b.body(0.05, 0, [[14.3, 3.1, 3.1], [14.75, 2.9, 3.0, 0.06], [15.15, 2.2, 2.6, 0.12]], L.mask, 0.9, 16); // round the neck
  b.body(0.2, 0, [[16.62, 2.42, 2.72], [17.2, 2.42, 2.72, -0.04], [17.55, 1.95, 2.25, -0.1], [17.8, 1.0, 1.2, -0.14]], L.mask, 0.92, 18);
  b.body(-0.5, 0, [[15.0, 2.5, 1.7], [16.2, 2.35, 1.7], [17.0, 2.35, 1.6]], L.mask, 0.9, 14);
  for (const [z, d] of [[16.75, 0.2], [17.15, -0.25]]) b.tube([[1.55, 0, z, 0.16], [0.9, 1.18, z + d, 0.17], [-0.6, 1.22, z + d, 0.17], [-1.3, 0, z + 0.1, 0.17], [-0.6, -1.22, z - d, 0.17], [0.9, -1.18, z - d, 0.17], [1.55, 0, z, 0.16]], L.mask, 7);
  if (tail) for (const [y, z] of [[-0.5, 12.6], [0.45, 13.2]]) b.hull([[-1.3, y - 0.42, 15.4], [-1.3, y + 0.42, 15.4], [-1.5, y, 15.5], [-2.0, y - 0.55, z], [-2.0, y + 0.55, z], [-2.12, y, z]], L.mask, 30);
}
function beret(b, c, badge) {
  b.body(0.12, 0, [[16.85, 2.52, 2.84], [17.15, 2.62, 2.94]], '#0d0c0b', 0.95, 18);
  b.body(-0.05, 0.12, [[17.1, 2.75, 3.05], [17.5, 3.3, 3.5, -0.08, 0.26], [17.9, 2.8, 3.0, -0.14, 0.44], [18.12, 1.3, 1.5, -0.14, 0.4]], c, 0.95, 18);
  const pt = Array.from({ length: 10 }, (_, i) => { const a = i * 0.6283 + 1.5708, r = i % 2 ? 0.15 : 0.34; return [Math.cos(a) * r, 17.4 + Math.sin(a) * r]; });
  for (let i = 0; i < 10; i++) { const [y0, z0] = pt[i], [y1, z1] = pt[(i + 1) % 10]; b.hull([[1.5, -0.55, 17.4], [1.5, y0 - 0.55, z0], [1.5, y1 - 0.55, z1], [1.62, -0.55, 17.4], [1.56, y0 - 0.55, z0], [1.56, y1 - 0.55, z1]], badge, 20); }
}

function headFor(b, fac, role, R, L, lv, mode, sh) { // returns true when the head is complete (the usual one is then not drawn)
  const mark = role === 'snp' || role === 'snk' || role === 'rsn';
  if (lv < 3) return false;
  const bald = { ...R, beard: false };
  if (fac === 'aegis') {
    face(b, bald, false); balaclava(b, L.mask); halfMask(b, L.gearD, BLACK);
    if (mark) { hood(b, L); b.tube([[1.5, -0.45, 16.32, 0.34], [2.5, -0.45, 16.32, 0.36]], BLACK, 12, 40); b.tube([[2.5, -0.45, 16.32, 0.27], [2.55, -0.45, 16.32, 0.26]], L.lens, 12, 40); b.box(1.62, 0.1, 16.6, 0.2, 1.5, 0.2, BLACK, 0.04); return true; }
    helmet(b, L.cloth, sh.C); headset(b, DARK, false); quadNvg(b, L.lens);
    for (const s of sides) b.hull([[0.95, s * 1.42, 15.6], [-0.5, s * 1.45, 15.55], [0.9, s * 1.5, 16.95], [-0.7, s * 1.56, 16.9], [0.9, s * 1.62, 16.6], [-0.6, s * 1.68, 16.6]], L.gear, 30); // ear guards
    return true;
  }
  if (fac === 'krasny') {
    if (mark) { face(b, bald, false); balaclava(b, L.mask); gasMask(b, L); hood(b, L); return true; }
    altyn(b, L, mode === 'hip'); return true;
  }
  if (fac === 'cartel') {
    face(b, bald, false); balaclava(b, '#0f1012'); skullMask(b, L);
    if (mode === 'rifle') { helmet(b, L.cloth, sh.C); headset(b, BLACK, false); b.strap([[1.86, -0.9, 17.0], [1.98, 0, 17.0], [1.86, 0.9, 17.0]], 0.14, 0.1, L.trim, [0, 0, 1]); } else { hood(b, L, false); b.tube([[1.6, -1.12, 15.4, 0.06], [1.92, -1.16, 16.4, 0.06], [1.95, -0.88, 17.38, 0.06], [1.75, 0, 18.05, 0.06], [1.95, 0.88, 17.38, 0.06], [1.92, 1.16, 16.4, 0.06], [1.6, 1.12, 15.4, 0.06]], L.trim, 6); }
    return true;
  }
  face(b, bald, false); shemagh(b, L, !mark);
  if (mark) { goggles(b, L.gearD, L.lens); hood(b, L); return true; }
  if (mode === 'tube' || mode === 'throw' || role === 'grb') goggles(b, L.gearD, L.lens);
  if (role !== 'mol') beret(b, '#17130f', L.trim); else b.box(-0.2, 0, 17.95, 1.6, 1.3, 0.2, L.gearD, 0.08);
  return true;
}
/** Level II: his own head, with a mask, and glasses or goggles where they fit. */
function headTwo(b, fac, role, R, L, mode) {
  if (role === 'flame') { for (const s of sides) b.tube([[1.55, s * 0.7, 15.1, 0.34], [2.05, s * 1.0, 14.95, 0.38]], L.gear, 12, 40); return; }
  if (fac === 'freedom') { // a checked cloth over mouth and shoulders
    gaiter(b, L.mask); b.body(0.05, 0, [[14.2, 3.2, 3.2], [14.7, 2.9, 3.0, 0.08], [15.15, 2.15, 2.5, 0.14]], L.mask, 0.9, 16);
    b.hull([[1.5, -0.8, 14.7], [1.5, 0.8, 14.7], [2.35, 0, 12.9], [2.5, -0.35, 13.7], [2.5, 0.35, 13.7], [1.6, 0, 15.0]], L.mask, 30); return;
  }
  gaiter(b, L.mask, 16.0);
  if (fac === 'cartel') { // a jaw of bone printed on the cloth
    b.hull([[1.55, -0.55, 15.15], [1.55, 0.55, 15.15], [1.5, -0.7, 15.62], [1.5, 0.7, 15.62], [1.74, -0.3, 15.12], [1.74, 0.3, 15.12], [1.72, -0.36, 15.62], [1.72, 0.36, 15.62]], BONE, 30);
    b.box(1.72, 0, 15.36, 0.06, 1.0, 0.06, '#0c0b0b', 0.01); b.fine(() => { for (let i = -3; i <= 3; i++) b.box(1.715, i * 0.14, 15.17, 0.07, 0.04, 0.42, '#0c0b0b', 0.005); });
  } else halfMask(b, L.gear, L.gearD);
}

// ---------------------------------------------------------------- weapons ----
/** The assault trooper's new rifle on level III (Bene 26.12.2026: "ein anderes assault rifle"): a long black bullpup, its magazine behind the grip,
 *  one smooth body with a carrying rail, a big scope with a second sight on it, a heavy vented barrel shroud and a muzzle brake. */
function rifleThree(b) {
  const BODY = '#24282c', SHELL = '#3a4147', EDGE = '#6b7680';
  slab(b, [[-3.6, 4.7], [-3.7, 7.3], [-2.6, 7.75], [2.2, 7.85], [9.0, 7.7], [9.2, 6.0], [5.6, 5.5], [2.2, 5.4], [-1.6, 4.6]], 1.05, BODY); // stock and receiver in one
  slab(b, [[-3.2, 5.4], [-3.2, 7.0], [1.6, 7.3], [2.2, 6.5], [-0.6, 5.6]], 1.24, SHELL); // cheek shells
  b.box(-3.85, Y, 4.5, 0.45, 1.2, 3.0, BLACK, 0.16); // butt pad
  slab(b, [[-1.5, 5.2], [0.7, 5.5], [0.35, 3.4], [-0.35, 1.7], [-2.2, 2.1], [-1.75, 3.6]], 0.78, '#1b1e21'); // magazine behind the grip
  b.fine(() => { for (const x of [-1.2, -0.5]) b.tube([[x, Y + 0.42, 5.0, 0.07], [x - 0.5, Y + 0.42, 2.4, 0.07]], EDGE, 5); });
  slab(b, [[2.8, 5.6], [4.2, 5.6], [3.6, 3.4], [2.35, 3.4]], 0.82, BLACK); // grip
  b.tube([[4.2, Y, 5.5, 0.1], [5.1, Y, 4.6, 0.1], [6.4, Y, 4.6, 0.1], [7.2, Y, 5.6, 0.1]], BLACK, 6); // guard for the whole hand
  b.hull([8.6, 15.8].flatMap((x) => { const k = x > 10 ? 0.86 : 1; return [[x, Y - 0.4, 5.75 + (1 - k) * 2], [x, Y + 0.4, 5.75 + (1 - k) * 2], [x, Y - 0.72 * k, 6.4], [x, Y + 0.72 * k, 6.4], [x, Y - 0.72 * k, 7.2], [x, Y + 0.72 * k, 7.2], [x, Y - 0.4, 7.65], [x, Y + 0.4, 7.65]]; }), SHELL, 20); // shroud
  b.fine(() => { for (let x = 9.6; x < 15.4; x += 1.05) for (const s of sides) b.hull([[x, Y + s * 0.62, 6.45], [x + 0.55, Y + s * 0.62, 6.45], [x + 0.3, Y + s * 0.62, 7.15], [x + 0.85, Y + s * 0.62, 7.15], [x, Y + s * 0.76, 6.45], [x + 0.55, Y + s * 0.76, 6.45], [x + 0.3, Y + s * 0.76, 7.15], [x + 0.85, Y + s * 0.76, 7.15]], '#0c0d0e', 20); });
  for (const s of sides) b.box(6.6, Y + s * 0.55, 6.9, 3.4, 0.1, 0.16, EDGE, 0.03);
  bar(b, 15.8, 19.4, 6.9, 0.36, BLACK); // heavy barrel and its brake
  b.hull([19.2, 22.2].flatMap((x) => [[x, Y - 0.62, 6.55], [x, Y + 0.62, 6.55], [x, Y - 0.62, 7.25], [x, Y + 0.62, 7.25], [x, Y - 0.3, 7.5], [x, Y + 0.3, 7.5], [x, Y - 0.3, 6.3], [x, Y + 0.3, 6.3]]), GUN, 20);
  b.fine(() => { for (const x of [19.8, 20.6, 21.4]) b.box(x, Y, 6.7, 0.34, 1.32, 0.42, '#060606', 0.02); });
  rail(b, -1.0, 15.4, 7.8);
  // the scope with a small red dot sight on top
  for (const x of [3.6, 7.6]) b.box(x, Y, 8.1, 0.6, 0.85, 0.7, BLACK, 0.1);
  bar(b, 2.6, 8.6, 9.3, 0.56, BLACK, Y, 12); b.tube([[8.2, Y, 9.3, 0.56], [9.2, Y, 9.3, 0.86], [10.8, Y, 9.3, 0.86]], BLACK, 12, 40); b.tube([[1.4, Y, 9.3, 0.72], [2.2, Y, 9.3, 0.7], [2.8, Y, 9.3, 0.56]], BLACK, 12, 40);
  bar(b, 10.8, 10.86, 9.3, 0.7, '#4fd08a', Y, 12); b.tube([[5.4, Y, 9.8, 0.38], [5.4, Y, 10.3, 0.38]], DARK, 10, 40);
  b.box(7.4, Y, 9.85, 1.0, 0.7, 0.2, BLACK, 0.05); b.box(7.7, Y, 10.05, 0.14, 0.66, 0.66, '#7a2c1c', 0.03);
  b.box(13.4, Y + 0.95, 6.5, 2.0, 0.5, 0.6, BLACK, 0.12); b.box(14.44, Y + 0.95, 6.65, 0.06, 0.32, 0.32, GLOW_G, 0.02); // laser
  slab(b, [[10.0, 5.95], [11.6, 6.0], [10.9, 3.9], [10.1, 3.9]], 0.72, BLACK); // slanted fore grip
}
const GUN_DYE = { // the paint of the weapons: II the camouflage tone of the uniform, III dark with the faction's metal
  aegis: { 2: [['#8f7a55', '#5b6547'], ['#6e5c3f', '#3b4431'], ['#4d533a', '#454f36'], ['#9a8561', '#6a7350'], ['#74603f', '#454e37']], 3: [['#8f7a55', '#2d3338'], ['#6e5c3f', '#1c2023'], ['#4d533a', '#2a3035'], ['#9a8561', '#3f474e'], ['#74603f', '#23282c'], ['#3d4230', '#15181a']] },
};
function gunExtras(b, fac, role, L, lv, mode, R) {
  if (role === 'fco') { // his brake stays free: cloth round the barrel, on level III rings and plates in the faction's metal
    for (const x of [18.4, 21.6]) b.tube([[x, Y, 6.9, 0.66], [x + 1.6, Y, 6.9, 0.54]], L.cloth, 8, 30);
    if (lv > 2) { for (const x of [17.4, 24.8]) bar(b, x, x + 0.4, 6.9, 0.6, L.trim, Y, 12); for (const s of [-1, 1]) b.box(1.2, Y + s * 0.62, 6.5, 4.2, 0.08, 0.7, L.trim, 0.03); bar(b, 11.62, 11.72, 9.3, 0.72, L.lens, Y, 12); }
    return;
  }
  if (mode === 'rifle') {
    const m = b.front(), sn = role === 'snp' || role === 'snk' || role === 'rsn';
    if (!sn) { bar(b, m - 0.5, m + (lv > 2 ? 4.2 : 2.6), 6.9, lv > 2 ? 0.6 : 0.5, lv > 2 ? BLACK : L.gearD, Y, 12); if (lv > 2) b.fine(() => { for (const x of [m, m + 3.7]) bar(b, x, x + 0.22, 6.9, 0.65, L.trim, Y, 12); }); }
    if (sn) { for (const x of [m - 6, m - 3.4]) b.tube([[x, Y, 6.8, 0.74], [x + 1.4, Y, 6.8, 0.6]], L.cloth, 8, 30); if (lv > 2) bar(b, m - 0.6, m + 2.2, 6.8, 0.82, BLACK, Y, 12); }
    else { b.box(12.0, Y + 0.95, 6.45, 1.9, 0.5, 0.6, BLACK, 0.12); if (lv > 2) b.box(12.98, Y + 0.95, 6.6, 0.06, 0.34, 0.34, L.lens, 0.02); }
    if (fac !== 'aegis' && !sn) { b.box(5.6, Y, 8.0, 2.6, 0.95, 1.05, BLACK, 0.16); b.box(6.93, Y, 8.2, 0.08, 0.66, 0.66, lv > 2 ? L.lens : GLASS, 0.03); }
  } else if (mode === 'tube') {
    const y = 2.4; bar(b, 7.6, 8.4, 8.7, 1.62, lv > 2 ? L.trim : L.gearD, y, 14); if (lv > 2) { bar(b, -2.4, -1.6, 8.7, 1.62, L.trim, y, 14); b.box(3.2, y - 1.75, 8.6, 2.6, 0.7, 1.4, DARK, 0.2); b.box(4.54, y - 1.75, 8.85, 0.08, 0.5, 0.9, L.lens, 0.03); }
  } else if (mode === 'gang') {
    const m = b.front(); bar(b, m - 0.4, m + (lv > 2 ? 3.4 : 2.0), 6.9, 0.52, BLACK, Y, 12); if (lv > 2) for (const x of [m, m + 2.9]) bar(b, x, x + 0.25, 6.9, 0.58, L.trim, Y, 12);
  } else if (mode === 'hip' && lv > 2) { const m = b.front(); bar(b, m - 3.2, m - 0.4, 6.7, 0.95, L.gear, Y, 12); for (const x of [m - 3.0, m - 0.8]) bar(b, x, x + 0.3, 6.7, 1.02, L.trim, Y, 12); }
}

/** The draw function of one rigid part of a man of level II or III: the usual part in the cloth of the level, his armour over it. */
export function levelPart(role, lv, name, draw, sh, mode) {
  const fac = levelFaction(role), L = LOOK[fac][Math.min(3, lv)], R = roleOf(role), side = name.endsWith('-1') ? -1 : 1, part = name.replace(/-?1$/, '');
  return (b) => {
    if (part === 'gun' && role === 'ak' && lv > 2) { rifleThree(b); return; }
    if (part === 'head' && headFor(b, fac, role, R, L, lv, mode, sh)) return;
    b.dress(part === 'gun' || part === 'extra' ? new Map([...dye(role, lv), ...(GUN_DYE[fac]?.[lv] ?? [])]) : dye(role, lv));
    draw(b); b.dress(null);
    if (part === 'pelvis') armourPelvis(b, L, lv);
    else if (part === 'thigh') armourThigh(b, L, lv, side);
    else if (part === 'shin') armourShin(b, L, lv, side);
    else if (part === 'chest') armourChest(b, L, lv, R, mode, sh);
    else if (part === 'upper') armourUpper(b, L, lv, side, sh);
    else if (part === 'fore') armourFore(b, L, lv, side);
    else if (part === 'head') headTwo(b, fac, role, R, L, mode);
    else if (part === 'gun') gunExtras(b, fac, role, L, lv, mode, R);
  };
}

/** The Guerrillero's horse: level II a padded blanket at breast and flanks, level III a head plate, neck lames and breast armour. */
export function levelHorse(lv, name, draw, sh) {
  const L = LOOK.freedom[Math.min(3, lv)];
  return (b) => {
    draw(b);
    if (name === 'barrel') {
      for (const s of sides) {
        b.hull([[6.4, s * 1.0, 14.6], [6.6, s * 0.9, 11.6], [5.9, s * 0.5, 9.6], [3.6, s * 3.0, 14.4], [3.4, s * 3.1, 11.4], [3.5, s * 2.8, 9.6], [6.9, 0, 14.0], [7.0, 0, 11.0], [3.4, s * 2.5, 14.4], [3.4, s * 2.5, 9.6]], lv > 2 ? L.gear : L.gearD, 30); // breast
        b.hull([[-5.2, s * 2.9, 14.6], [-5.2, s * 3.15, 11.0], [-11.4, s * 2.5, 14.8], [-10.8, s * 2.9, 11.2], [-5.2, s * 2.4, 14.8], [-5.2, s * 2.4, 11.0], [-11.4, s * 1.9, 15.2], [-10.8, s * 2.2, 11.2]], lv > 2 ? L.gear : L.mask, 30); // quarters
        if (lv > 2) { b.strap([[-5.2, s * 3.2, 11.1], [-10.8, s * 2.96, 11.3]], 0.3, 0.14, L.trim, [0, 0, 1]); b.strap([[6.85, s * 0.2, 11.4], [3.6, s * 3.14, 11.0]], 0.3, 0.14, L.trim, [0, 0, 1]); }
        b.box(-8.1, s * 3.0, 12.6, 1.8, 0.2, 1.4, sh.C, 0.06);
      }
    } else if (name === 'neck') {
      b.hull([[11.0, -0.62, 22.95], [11.0, 0.62, 22.95], [12.4, -0.75, 22.35], [12.4, 0.75, 22.35], [15.2, -0.42, 20.35], [15.2, 0.42, 20.35], [11.0, -0.6, 22.5], [11.0, 0.6, 22.5], [15.2, -0.4, 19.95], [15.2, 0.4, 19.95], [12.4, 0, 22.75]], lv > 2 ? L.gear : L.gearD, 30); // head plate
      if (lv > 2) {
        b.hull([[12.2, -0.2, 22.6], [12.2, 0.2, 22.6], [12.9, 0, 22.3], [13.0, 0, 23.6]], L.trim, 30);
        for (const [x, z, w] of [[5.0, 17.6, 1.7], [6.6, 19.5, 1.45], [8.1, 21.2, 1.25]]) b.hull([-1, 1].flatMap((s) => [[x - 1.1, s * w * 0.5, z + 0.7], [x + 0.5, s * w, z - 1.0], [x + 1.5, s * w * 0.9, z - 2.2], [x + 0.4, s * w * 0.4, z + 0.9], [x + 1.3, s * w * 0.95, z - 0.4]]), L.gear, 30); // neck lames
      }
    }
  };
}
