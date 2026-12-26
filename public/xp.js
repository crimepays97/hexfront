// xp.js - the levels of a unit in the new "Classic" (they replaced the veterans there, Bene 26.12.2026). Pure numbers and rules, without imports.
export const XP = {
  steps: [0, 200, 500], // XP needed for level I, II, III
  perKill: 100, // XP for one destroyed enemy (chosen by the AI: II after two, III after five, what made a veteran before)
  hp: 0.2, dmg: 0.2, spd: 0.1, // health, damage and speed for every level above the first (added up: III has +40 %, +40 %, +20 %)
};
/** Level of a unit, its XP, and the XP of this and of the next level (null on the highest one). */
export function rankOf(u) {
  const xp = u.xp ?? 0;
  let lv = 1;
  while (lv < XP.steps.length && xp >= XP.steps[lv]) lv++;
  return { lv, xp, from: XP.steps[lv - 1], next: XP.steps[lv] ?? null };
}
/** The level of a unit on the field (u.xl; u.lv is the upgrade of an emplacement, something else). */
export const xlOf = (u) => u.xl ?? 1;
