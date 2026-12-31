// model-tug-new.js - the figures of the new cards of "Tauziehen": spr (bomb runner), bku (Uzi biker), nin (ninja). PLACEHOLDERS from existing model parts.
// To replace one, replace its `build` only. Interface: one entry per unit key in TUG_FIGURES,
//   build({ g, mat, box, S, sh, rank, armed }) -> dyn
//   g: the THREE.Group of the unit (model units, x ahead, y sideways, z up); mat(colour) -> material; box(x, y, w, d, z, h, colour) adds a box to g;
//   S: model scale; sh: team colours { C, T, D }; rank: '', '~2' or '~3' (level of the card, should be visible); dyn: what poseUnit() needs.
// spr and nin are soldiers (unit type 'sol', weapon = key): return the dyn of buildSoldier. bku is its own vehicle type: return the dyn of buildBiker.
import { buildSoldier } from './model-soldier.js';
import { buildBiker } from './model-biker.js';

/** One gold stripe per level above the first, high on the back. */
const stripes = (box, rank, x, z) => { for (let i = 0; i < (+rank.slice(1) || 1) - 1; i++) box(x, 0, 0.7, 4, z + i * 1.3, 0.7, '#ffd54a'); };

export const TUG_FIGURES = {
  spr: {
    build({ g, mat, box, S, sh, rank }) {
      const dyn = buildSoldier({ g, mat, S, sh, armed: false, weapon: 'gue' + rank });
      for (const y of [-1.6, 0, 1.6]) { box(-2.6, y, 1.6, 1.3, 8.4, 5.2, '#c8321e'); box(-2.6, y, 1.8, 1.5, 10.6, 0.8, '#1d1b18'); } // the charge on his back
      box(-2.6, 0, 0.3, 0.3, 13.6, 2.4, '#e8a444'); // the fuse
      stripes(box, rank, -3.8, 9);
      return dyn;
    },
  },
  nin: {
    build({ g, mat, box, S, sh, rank }) {
      const dyn = buildSoldier({ g, mat, S, sh: { ...sh, T: '#23252b', D: '#15161a' }, armed: false, weapon: 'snk' + rank });
      box(-2.4, 0, 0.6, 8, 9.5, 0.9, '#d9dde2'); box(-2.4, -3.9, 0.9, 1.8, 9.3, 1.3, '#15161a'); // the blade across his back
      box(1.1, 0, 0.4, 2.6, 16.2, 0.9, sh.C); // a band in the team colour
      stripes(box, rank, -3.4, 11);
      return dyn;
    },
  },
  bku: {
    build({ g, mat, box, S, sh, rank }) {
      const dyn = buildBiker({ g, mat, S, sh, rank });
      dyn.bk.B.visible = false; // no machete
      const [x, y, z] = dyn.bk.gripR;
      box(x + 1.6, y, 3.6, 1.2, z - 0.2, 1.5, '#1b1c1f'); box(x + 0.8, y, 0.9, 0.9, z - 2.4, 2.4, '#1b1c1f'); // the Uzi at the right hand
      stripes(box, rank, -8, 11);
      return dyn;
    },
  },
};
