// xp.js - the commander level and the levels of the unit types in the new "Classic" (Bene 26.12.2026). Pure numbers and rules, without imports.
// All units of a player collect XP into ONE pot. It lifts the player as commander; every commander level gives a point; a point plus money lifts one unit type by a level, a point alone buys a stage of the research star (research-star.js). The tiers cost money only (type-levels.js, Bene 28.12.2026).
export const XP = {
  steps: [0, 5e5, 1.7e6, 3.2e6, 5.1e6, 7.4e6, 10.2e6, 13.5e6, 17e6, 20.5e6, 24e6, 27.5e6, 31e6], // 13 levels = 12 points, enough for four full strands of the research star; $ of destroyed worth for commander level 1, 2, 3 ...: slow on purpose (Bene: levelling must not go fast; numbers by the AI); the first one earlier, because a match starts with Tier I only (Bene 27.12.2026); less steep after level 2 (Bene 29.12.2026, before 2.3, 4.2, 6.4, 9, 12, 15.5 million)
  gain: 1.1, // everything that counts is worth 10 % more (Bene 29.12.2026)
  per: 100, // $ of worth shown as 1 XP
  loss: 0.25, // part of the worth of an own lost unit that counts too, so that the winner does not run away (Bene)
  cash: 0.1, // part of the money smugglers and racketeers bring in that counts (AI: in full, the Cartel would rise without a fight)
  house: 5_000, plaza: 100_000, // worth for taking a house and the big square, each time (Bene 28.12.2026: levelling was too slow, a small number; numbers by the AI)
  top: 3, // highest level of a unit type
  gate: [0, 1, 3], // commander level a type needs for level I, II, III (Bene 29.12.2026: III from 3 on, before 5)
  flat: [0, 30_000, 60_000], buy: [0, 4, 8], // price of level II and III once: a fixed part and so many prices of the unit. The points are the brake, not the money: it has to pay off after some 20 vehicles or 35 soldiers
  tier: [0, 0, 150_000, 350_000, 700_000], // $ to open Tier II, III, IV: money alone, neither a point nor a commander level (Bene 28.12.2026)
  grow: 0.25, // so much dearer for every OTHER type that is already above level I
  mark: [1, 1.15, 1.3], // price of a unit of level I, II, III
  hp: 0.2, dmg: 0.2, spd: 0.1, // health, damage and speed for every level above the first (added up: III has +40 %, +40 %, +20 %)
};
/** The level of a unit on the field (u.xl; u.lv is the upgrade of an emplacement, something else). */
export const xlOf = (u) => u.xl ?? 1;
