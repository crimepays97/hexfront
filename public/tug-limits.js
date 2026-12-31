// tug-limits.js - "Tauziehen" sends units without end, and the picture must not grow with them (late game: stutter, crashes on laptops).
// Looks only, no three.js, nothing of the rules. Bodies and wrecks need no limit here: in this mode their time stamp is 0, they are gone after the first minute.

/** How many craters and loose particles stay at most. lean: performance mode. */
export const TUG_LEFT = { craters: 30, parts: 600 };
export const TUG_LEAN = { craters: 12, parts: 250 };

/** Drops the oldest of each list (they are in the order of their making). */
export function trimLeft({ craters, parts }, lean) {
  const max = lean ? TUG_LEAN : TUG_LEFT;
  if (craters.length > max.craters) craters.splice(0, craters.length - max.craters);
  if (parts.length > max.parts) parts.splice(0, parts.length - max.parts);
}
