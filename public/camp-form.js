// camp-form.js - where each unit stands in the formation round a rally camp (docs/packages/sammellager.md).
// A place is a pure function of the camp, the role of the unit and its place number k: no random numbers, nothing depends on who else is there,
// so a place never moves when another unit joins or leaves (the sim hands out the smallest free number and the unit keeps it).
// The formation faces the enemy end. From the front to the back: the Mastodon, battle tanks, the infantry line (Hoodlum, Scorcher, assault soldier),
// then the camp itself, behind it the support (Grenadier, Javelin) and the sniper far back; Technical and Mosquito on the flanks, the Cobra hovers over the middle.
// Distances are the bodies of two neighbours plus the SPACING of the sim (hb + hb + 22, hb: sol 16, tec 30, mini 32, kol 44, mas 41, camp 55), so the
// push-apart of the sim leaves a unit standing on its place. No Math.sin/cos/hypot here: the sim imports this file.

export const CAMP_RING = 470; // every place lies inside this radius round the camp (the camp itself reaches 500)

// off: forward from the camp (towards the enemy), gap: between two in a row, cap: places in a row (filled from the middle out), back: step to the next row behind, rows
const ROWS = {
  heavy: { off: 380, gap: 150, cap: 2, back: 140, rows: 1 },
  tank: { off: 270, gap: 120, cap: 4, back: 120, rows: 1 },
  line: { off: 180, gap: 62, cap: 9, back: 62, rows: 2 },
  support: { off: -110, gap: 62, cap: 8, back: 62, rows: 2 },
  rear: { off: -250, gap: 62, cap: 7, back: 62, rows: 2 },
};
const FLANK = { off: 130, side: 340, gap: 90, back: 100, rows: 3 }; // two places per side in a row; k even: one side, odd: the other
const AIR = { ring: 130, cap: 6, step: 80, rings: 2 };
// directions round the camp, fixed numbers because the sim must not use Math.sin/cos (engines differ): six at 60 degrees, and six turned by 30 for the next ring
const DIR = [[[1, 0], [0.5, 0.866025], [-0.5, 0.866025], [-1, 0], [-0.5, -0.866025], [0.5, -0.866025]], [[0.866025, 0.5], [0, 1], [-0.866025, 0.5], [-0.866025, -0.5], [0, -1], [0.866025, -0.5]]];
const ROLE = { bab: 'rear', btr: 'tank', pkr: 'tank', plz: 'tank', kol: 'tank', zar: 'tank', shm: 'tank', mas: 'heavy', uzi: 'line', ak: 'line', gue: 'line', eli: 'line', sic: 'line', smu: 'line', erp: 'line', nar: 'flank', bos: 'line', rkt: 'support', rpg: 'support', vol: 'support', tgr: 'flank', hmr: 'flank', apc: 'flank', mol: 'support', gur: 'flank', grb: 'line', flame: 'line', sg: 'line', tec: 'flank', mini: 'flank', bik: 'flank', gl: 'support', jav: 'support', pzf: 'support', snp: 'rear', snk: 'rear', fco: 'rear', dro: 'air', dhe: 'air' };

/** The role of a unit: soldiers by their weapon, machines by their type. */
export const roleOf = (u) => ROLE[u.t === 'sol' ? u.w : u.t] ?? 'line';
/** How many places a role has (more units than that do not join the camp). */
export const capacity = (role) => (role === 'air' ? AIR.cap * AIR.rings : role === 'flank' ? 4 * FLANK.rows : ROWS[role].cap * ROWS[role].rows);

/** Lateral place of the i-th in a row of cap places, centred and filled from the middle out: -0.5, +0.5, -1.5, +1.5 ... times gap. */
const lateral = (i, cap, gap) => {
  const order = [];
  for (let n = 0; n < cap; n++) order.push(n);
  const mid = (cap - 1) / 2; // the places by their distance from the middle, the left one first
  order.sort((p, q) => { const dp = Math.abs(p - mid), dq = Math.abs(q - mid); return dp !== dq ? dp - dq : p - q; });
  return (order[i] - mid) * gap;
};

/** The k-th place of a role: { x, y } or null when it does not exist (beyond the rows, or outside the ring). camp: { x, y, team }. */
export function slotPos(camp, role, k) {
  const fx = camp.team === 0 ? 1 : -1;
  if (k < 0 || k >= capacity(role)) return null;
  let fwd, lat;
  if (role === 'air') {
    const rg = Math.floor(k / AIR.cap), ring = AIR.ring + rg * AIR.step, d = DIR[rg % 2][k % AIR.cap];
    fwd = d[0] * ring; lat = d[1] * ring;
  } else if (role === 'flank') {
    const s = k % 2 ? -1 : 1, j = Math.floor(k / 2), c = j % 2, row = Math.floor(j / 2);
    fwd = FLANK.off - row * FLANK.back; lat = s * (FLANK.side + c * FLANK.gap);
  } else {
    const R = ROWS[role], row = Math.floor(k / R.cap);
    fwd = R.off - row * R.back; lat = lateral(k % R.cap, R.cap, R.gap);
  }
  if (Math.sqrt(fwd * fwd + lat * lat) > CAMP_RING) return null;
  return { x: camp.x + fx * fwd, y: camp.y + lat };
}
