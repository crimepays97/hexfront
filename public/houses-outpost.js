// houses-outpost.js - a house of the scenery style "Outpost". Same contract as houses-2050.js: build into the kit k, centred on the house.
import { build2050, P2050 } from './houses-2050.js';
export const P_OUTPOST = P2050;
export function buildOutpost(k, c, all = [], far = false) { build2050(k, c, all, far); }
