// camp-form.js - where each unit stands in the formation round a rally camp (docs/packages/sammellager.md).
// A pure function of the camp and its members, so it is deterministic and testable: no random numbers, members in the order of their ids.
// The formation faces the enemy end. From the front to the back: battle tanks and the Mastodon, the infantry line (Hoodlum, Scorcher, assault
// soldier), the flanks (Technical, Mosquito) to the sides, the support (Grenadier, Javelin), the sniper far behind, the Cobra hovers over the middle.

export const CAMP_RING = 430; // every place lies inside this radius round the camp (the camp itself reaches 500)

// row: forward offset from the camp (towards the enemy), gap: room between two in a row, back: how far a wrapped row steps back
const ROWS = {
  tank: { off: 300, gap: 100, back: 110 },
  line: { off: 215, gap: 46, back: 52 },
  flank: { off: 150, gap: 84, back: 84, side: 270 },
  support: { off: 105, gap: 50, back: 56 },
  rear: { off: -150, gap: 54, back: 60 },
  air: { ring: 95 },
};
const ROLE = { kol: 'tank', mas: 'tank', uzi: 'line', ak: 'line', flame: 'line', tec: 'flank', mini: 'flank', gl: 'support', jav: 'support', pzf: 'support', sg: 'line', snp: 'rear', dro: 'air' };
const MAS_GAP = 140;

/** The role of a unit: soldiers by their weapon, machines by their type. */
export const roleOf = (u) => ROLE[u.t === 'sol' ? u.w : u.t] ?? 'line';

/**
 * camp: { x, y, team }; members: [{ id, t, w }]; field: { w, h } (places stay 60 inside it).
 * Returns Map id -> { x, y }.
 */
export function campSlots(camp, members, field) {
  const fx = camp.team === 0 ? 1 : -1;
  const byRole = {};
  for (const u of [...members].sort((p, q) => p.id - q.id)) (byRole[roleOf(u)] ??= []).push(u);
  const out = new Map();
  const put = (u, x, y) => {
    let dx = x - camp.x, dy = y - camp.y; const l = Math.sqrt(dx * dx + dy * dy);
    if (l > CAMP_RING) { dx *= CAMP_RING / l; dy *= CAMP_RING / l; } // never outside the ring
    out.set(u.id, { x: Math.min(field.w - 60, Math.max(60, camp.x + dx)), y: Math.min(field.h - 60, Math.max(60, camp.y + dy)) });
  };
  for (const [role, list] of Object.entries(byRole)) {
    const R = ROWS[role];
    if (role === 'air') { // the helicopters hover in a ring over the middle
      list.forEach((u, i) => { const a = (i / list.length) * 2 * Math.PI; put(u, camp.x + Math.cos(a) * R.ring, camp.y + Math.sin(a) * R.ring); });
      continue;
    }
    const gapOf = (u) => (u.t === 'mas' ? MAS_GAP : R.gap);
    // as many to a row as fit inside the ring at that depth; the rest wrap into rows behind
    let row = 0, i = 0;
    while (i < list.length) {
      const off = R.off - row * R.back, half = Math.sqrt(Math.max(0, CAMP_RING * CAMP_RING - off * off)) - 20;
      const take = [], used = { w: 0 };
      if (R.side) { // flanks: two groups out at the sides, alternating
        while (i < list.length && take.length < 4) take.push(list[i++]);
        take.forEach((u, k) => { const s = k % 2 ? -1 : 1, ring = Math.floor(k / 2); put(u, camp.x + fx * off, camp.y + s * (R.side + ring * gapOf(u))); });
      } else {
        while (i < list.length && (take.length === 0 || used.w + gapOf(list[i]) <= 2 * half)) { used.w += gapOf(list[i]); take.push(list[i++]); }
        let y = -used.w / 2;
        for (const u of take) { y += gapOf(u) / 2; put(u, camp.x + fx * off, camp.y + y); y += gapOf(u) / 2; }
      }
      row++;
    }
  }
  return out;
}
