// What a veteran soldier wears on top of his model: level 2 (proven) and level 3 (elite). Every faction has its own handwriting, and what a man carries
// decides his extra piece, so that each of the infantry units gets two further looks without a second set of models. All in the soldier's own space:
// x forward, y sideways (+ = his right), z up; the chest reaches from the belt at 10 to the neck at 15, the head from 15 to about 18.
import * as THREE from 'three';
import { collector, pivotGroup } from './model-tank.js';

const BRASS = '#e0aa1e', DARK = '#1c1b18', STEEL = '#8f979e', TAN = '#8a7a52', LEATHER = '#4a2f1c', RED = '#a3241c', CLOTH = '#2b2a27', GLASS = '#7fd8ff';

const FACTION = { ak: 'aegis', gl: 'aegis', snp: 'aegis', jav: 'aegis', uzi: 'cartel', smu: 'cartel', erp: 'cartel', sic: 'cartel', bos: 'cartel', flame: 'krasny', rpg: 'krasny', snk: 'krasny', eli: 'krasny',
  rsn: 'freedom', gue: 'freedom', gur: 'freedom', grb: 'freedom', mol: 'freedom', rkt: 'freedom' };
export const levelFaction = (key, rek) => (rek ? 'krasny' : FACTION[key] || 'aegis');

/** The rank on both shoulders: a plate with one brass stripe (level 2) or two and a brass rim (level 3). The same for every faction, so it reads at a glance. */
function shoulder(c, side, lv, plate) {
  const y = side * 2.45;
  c.box(0, y + side * 0.55, lv > 2 ? 3.0 : 2.8, lv > 2 ? 1.75 : 1.75, 14.35, lv > 2 ? 0.85 : 0.75, plate);
  for (let i = 0; i < lv - 1; i++) c.box(0.75 - i * 0.85, y + side * 0.55, lv > 2 ? 0.42 : 0.95, 1.85, lv > 2 ? 15.2 : 15.1, lv > 2 ? 0.18 : 0.28, BRASS);
  if (lv > 2) c.box(0, y + side * 1.45, 3.1, 0.22, 14.3, 0.95, BRASS);
}

/** A long piece of cloth down the back: a cape or the tails of a coat, in two strips so that the legs stay visible. */
function cape(c, col, trim, z0) {
  for (const s of [-1, 1]) {
    c.limb([-1.75, s * 1.0, 14.2], [-2.9, s * 1.3, z0], 0.35, col);
    c.limb([-1.75, s * 0.4, 14.2], [-2.9, s * 0.5, z0], 0.75, col);
    c.limb([-1.75, s * 1.7, 14.2], [-2.9, s * 2.0, z0], 0.55, col);
    c.box(-2.9, s * 1.25, 0.45, 2.0, z0 - 0.25, 0.4, trim);
  }
}

/** A radio mast on the back with a pennant in the team colour: the elite is found in any crowd. */
function pennant(c, col, top) {
  c.box(-2.25, -1.5, 0.3, 0.3, 11.5, top - 11.5, DARK);
  c.prism([[-4.7, top - 0.9], [-2.3, top - 1.65], [-2.3, top]], -1.62, -1.38, col);
  c.box(-2.25, -1.5, 0.55, 0.55, top, 0.4, BRASS);
}

const CHEST = {
  aegis(c, lv, T) {
    c.box(1.55, 0, 0.5, 2.7, 11.6, 2.1, TAN); // plate carrier front
    for (const y of [-0.85, 0, 0.85]) c.box(1.95, y, 0.4, 0.65, 10.7, 1.0, DARK);
    c.box(-2.05, 0, 1.15, 2.9, 11.0, lv > 2 ? 3.4 : 2.4, TAN); // assault pack
    c.box(-2.05, 0, 1.25, 2.95, lv > 2 ? 14.45 : 13.45, 0.2, T);
    const top = lv > 2 ? 14.65 : 13.65; // the rolled mat across the pack stands out to both sides, and a scarf
    c.box(-2.2, 0, 1.35, 5.4, top, 1.3, '#4d5636'); for (const y of [-1.9, 1.9]) c.box(-2.2, y, 1.45, 0.3, top - 0.05, 1.4, DARK);
    c.box(0.25, 0, 2.2, 2.9, 14.55, 0.6, TAN);
  },
  cartel(c, lv, T) {
    c.box(1.55, 0, 0.45, 2.8, 11.2, 2.4, DARK); // bulletproof vest
    for (let i = 0; i < 5; i++) c.box(1.9, (i - 2) * 0.42, 0.3, 0.4, 13.15 + Math.abs(i - 2) * 0.3, 0.32, BRASS); // the gold chain
    c.box(1.95, 0, 0.3, 0.75, 12.3, 0.8, BRASS);
    c.box(-1.75, 0, 0.45, 2.8, 11.2, 2.6, DARK);
    c.box(-2.05, 0, 0.2, 1.5, 12.0, 1.3, T);
  },
  krasny(c, lv, T) {
    c.box(1.6, 0, 0.55, 2.9, 11.3, 2.5, STEEL); // breastplate
    c.box(1.95, 0, 0.2, 0.7, 12.2, 1.0, RED);
    c.box(1.3, 0, 0.7, 2.6, 10.4, 0.85, STEEL);
    c.box(-1.75, 0, 0.55, 2.9, 11.3, 2.7, STEEL);
    c.box(0.2, 0, 2.3, 3.1, 14.6, 0.55, RED); // the high red collar
  },
  freedom(c, lv, T) {
    for (const s of [-1, 1]) { // crossed bandoliers
      c.limb([1.65, s * 1.8, 14.2], [1.75, -s * 1.6, 10.6], 0.55, LEATHER);
      for (let i = 1; i < 5; i++) c.box(2.02, s * (1.8 - i * 0.68), 0.25, 0.3, 14.2 - i * 0.72 - 0.35, 0.65, BRASS);
    }
    c.box(-1.85, 0, 0.9, 2.4, 11.4, 1.9, LEATHER); // bedroll and sack
    c.box(-2.0, 0, 1.0, 3.4, 13.4, 0.9, T);
  },
};

function headgear(c, fac, lv, T) {
  if (fac === 'aegis') {
    c.box(1.05, 0, 0.45, 1.85, 17.05, 0.45, DARK); c.box(1.3, -0.45, 0.2, 0.55, 17.1, 0.35, GLASS); c.box(1.3, 0.45, 0.2, 0.55, 17.1, 0.35, GLASS); // goggles
    c.box(1.25, 0, 0.7, 1.3, 17.75, 0.5, DARK); // the night sight, folded up
    if (lv > 2) { for (const y of [-0.5, 0.5]) c.box(1.55, y, 1.1, 0.5, 17.85, 0.55, DARK); c.box(0.1, 0, 2.3, 0.5, 18.3, 0.35, BRASS); } // night sight and a brass crest
  } else if (fac === 'cartel') {
    c.box(0.95, 0, 0.3, 1.8, 16.55, 0.42, DARK); // sunglasses
    if (lv > 2) { c.box(0, 0, 3.4, 3.4, 17.75, 0.28, CLOTH); c.box(0, 0, 1.9, 1.9, 18.0, 1.15, CLOTH); c.box(0, 0, 2.0, 2.0, 18.05, 0.32, BRASS); } // the broad hat
    else c.box(0, 0, 2.15, 2.15, 17.3, 0.5, T); // bandana
  } else if (fac === 'krasny') {
    c.box(0, 0, 2.35, 2.35, 17.45, 0.65, STEEL); c.box(1.2, 0, 0.3, 0.7, 17.55, 0.55, RED); // steel helmet with the red mark
    if (lv > 2) { c.box(0.95, 0, 0.55, 1.9, 15.5, 1.35, DARK); for (const y of [-0.55, 0.55]) c.box(1.3, y, 0.2, 0.55, 16.35, 0.42, '#ff5a3c'); c.box(1.45, 0, 0.7, 0.75, 15.45, 0.6, STEEL); c.box(-0.2, 0, 2.8, 0.45, 18.05, 0.7, RED); } // mask and crest
  } else {
    c.box(0, 0, 2.2, 2.2, 17.15, 0.4, T); c.limb([-1.0, 0.3, 17.3], [-2.4, 0.9, 16.0], 0.42, T); // headband with its tails
    if (lv > 2) { c.box(0.15, 0, 2.55, 2.55, 17.55, 0.62, CLOTH); c.box(-0.45, 0.7, 2.0, 1.9, 17.8, 0.55, CLOTH); c.box(1.4, 0, 0.2, 0.55, 17.65, 0.45, BRASS); } // beret with a star
  }
}

/** What the elite wears down the back and at the hips. */
function elite(chest, pelvis, fac, T) {
  if (fac === 'aegis') { pennant(chest, T, 20.6); for (const s of [-1, 1]) pelvis.box(0.1, s * 2.25, 1.6, 0.5, 8.3, 1.7, TAN); }
  else if (fac === 'cartel') cape(pelvis.coat, CLOTH, BRASS, 4.6);
  else if (fac === 'krasny') { pennant(chest, RED, 20.6); for (const s of [-1, 1]) { pelvis.box(0.9, s * 1.35, 0.6, 1.4, 7.4, 1.9, STEEL); pelvis.box(-1.2, s * 1.35, 0.5, 1.5, 7.4, 1.9, STEEL); } }
  else { cape(pelvis.coat, T, BRASS, 6.0); for (const s of [-1, 1]) pelvis.box(1.25, s * 1.1, 0.7, 0.7, 8.9, 1.0, '#3d4a22'); } // cape and grenades
}

/** What his weapon gains, in the weapon's own space (the grip at x 3, the barrel towards +x, the upper side about z 6). */
function weapon(c, mode, lv) {
  if (mode === 'rifle') {
    c.box(7.0, 1.3, 4.2, 0.85, 7.35, 0.9, DARK); c.box(9.15, 1.3, 0.2, 0.95, 7.45, 0.7, GLASS); // a sight
    if (lv > 2) { c.box(16.2, 1.3, 4.2, 0.95, 6.0, 0.95, DARK); c.box(7.6, 1.3, 1.9, 1.5, 2.6, 2.3, BRASS); } // silencer and drum
  } else if (mode === 'tube') {
    c.box(5.6, 2.5, 2.6, 1.3, 7.6, 1.5, DARK); c.box(7.0, 2.5, 0.2, 1.0, 7.9, 0.9, GLASS); // sighting unit
    if (lv > 2) { c.box(3.0, 2.5, 1.1, 2.4, 5.4, 2.4, BRASS); c.box(12.0, 2.5, 1.1, 2.4, 5.4, 2.4, BRASS); }
  } else if (mode === 'gang') {
    c.box(6.4, 1.3, 1.3, 0.7, 3.2, 2.4, DARK); // long magazine
    if (lv > 2) { c.box(5.2, 1.3, 4.6, 1.05, 5.55, 1.15, BRASS); c.box(8.6, 1.3, 2.6, 0.7, 5.75, 0.75, BRASS); } // gilded
  } else if (mode === 'hip' && lv > 2) { c.box(10.6, 1.3, 3.0, 2.0, 5.0, 2.2, BRASS); }
}

/** Further pieces for the back, by what he carries (worn from level 3 on): the second tube's rounds, spare bottles. */
function load(c, mode) {
  if (mode === 'tube') for (const y of [0.1, 1.5]) { c.box(-3.0, y, 0.95, 0.95, 10.8, 5.4, '#4d5636'); c.box(-3.0, y, 1.1, 1.1, 16.2, 0.7, RED); }
  else if (mode === 'throw') for (const y of [-1.8, -0.6, 0.6, 1.8]) { c.box(1.9, y, 0.65, 0.65, 9.1, 1.2, '#4f8a5a'); c.box(1.9, y, 0.3, 0.3, 10.3, 0.5, '#d8d0b0'); }
}

/** Puts it all on. parts: the groups of the soldier that move on their own (chest, pelvis, head, the two upper arms, the weapon). */
export function levelGear({ lv, fac, mode, S, mat, sh, pel, chest, head, arms, wg }) {
  if (!(lv > 1)) return;
  const L = Math.min(3, lv), T = sh.C;
  const put = (group, draw) => { const c = collector(S); draw(c); c.flush(group, mat); };
  put(chest, (c) => { CHEST[fac](c, L, T); if (L > 2) load(c, mode); });
  put(head, (c) => headgear(c, fac, L, T));
  arms.forEach((a, i) => put(a.s.children[0], (c) => shoulder(c, i ? -1 : 1, L, fac === 'krasny' ? STEEL : fac === 'aegis' ? TAN : fac === 'cartel' ? CLOTH : LEATHER)));
  if (wg) put(wg.children[0], (c) => weapon(c, mode, L));
  if (L > 2) {
    const coat = pivotGroup(pel, [0, 0, 0], [0, 0, 0], S); // behind the legs, it moves with the hips
    const cc = collector(S), pc = collector(S), tc = collector(S);
    pc.coat = cc;
    elite(tc, pc, fac, T);
    tc.flush(chest, mat); pc.flush(pel, mat); cc.flush(coat.I, mat);
  }
}
