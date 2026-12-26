// xp.js - the levels of a unit TYPE in the new "Classic" (Bene 26.12.2026; before, every single unit rose by itself). Pure numbers and rules, without imports.
// All units of one type collect XP for their type; with enough of them the player buys the next level for it (type-levels.js).
export const XP = {
  steps: [0, 5, 15], // XP a type needs for level I, II, III: so many times the price of its own card has to be destroyed (chosen by the AI)
  per: 100, // $ of destroyed worth for 1 XP (chosen by the AI)
  loss: 0.25, // part of the worth of an own unit that is lost: XP for its type
  buy: [0, 5, 10], // what level II and III cost once, in prices of the card (Bene)
  grow: 0.25, // so much dearer for every OTHER type that is already above level I (Bene: only the money, not the XP)
  mark: [1, 1.15, 1.3], // price of a unit of level I, II, III
  hp: 0.2, dmg: 0.2, spd: 0.1, // health, damage and speed for every level above the first (added up: III has +40 %, +40 %, +20 %)
  name: 5, // own kills that give a single unit a name, without any bonus (Bene)
};
/** The level of a unit on the field (u.xl; u.lv is the upgrade of an emplacement, something else). */
export const xlOf = (u) => u.xl ?? 1;
