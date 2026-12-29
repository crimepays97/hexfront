// world-outpost.js - ground, light and surroundings of the scenery style "Outpost" (map-theme.js). Picture only.
import { DESERT, mkbgDesert, paintGroundDesert, buildDesert } from './desert3d.js';
import { paintTown } from './city3d.js';
export const LOOK_OUTPOST = { ...DESERT, fogOfWar: 0xe0d6c2, track: 0xcdb58c };
export const mkbgOutpost = mkbgDesert, paintGroundOutpost = paintGroundDesert;
export const paintTownOutpost = (...a) => paintTown(...a);
export const paintMapOutpost = undefined;
export const buildOutpostLand = (k) => buildDesert(k);
