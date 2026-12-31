// base-place.js - where the two bases of a map stand and how wide their spawn area is (map editor, Bene 31.12.2026; docs/features/basis-im-editor.md). Pure numbers, no DOM.
// map.bases = [{ y: middle of the base across the field, w: width of the spawn area }, …] for the player on the left and on the right; missing: both over the whole height, as ever.
// In a match it is b.pad = [[from, to], [from, to]] (rt.js spawnRange); a number there is the margin official maps have on both sides.
export const PLACE = { min: 1000, yard: 1800 }; // yard: the buildings behind the front need this much to both sides of the middle

/** One base inside a field of this height. */
function clean(q, h) {
  const w = Math.max(Math.min(PLACE.min, h), Math.min(h, Math.round((Number.isFinite(q?.w) ? q.w : h) / 100) * 100)), room = Math.max(w / 2, Math.min(PLACE.yard, h / 2));
  return { y: Math.max(room, Math.min(h - room, Math.round((Number.isFinite(q?.y) ? q.y : h / 2) / 50) * 50)), w };
}
/** Anything -> two valid bases, or null when both are the usual ones. */
export function cleanBases(list, h) {
  if (!Array.isArray(list)) return null;
  const out = [0, 1].map((t) => clean(list[t], h));
  return out.every((q) => q.w === h) ? null : out;
}
/** The bases of a map, also when it names none. */
export const basesOf = (map) => cleanBases(map.bases, map.h) ?? [0, 1].map(() => ({ y: map.h / 2, w: map.h }));
/** The spawn areas for b.pad. */
export const spansOf = (bases) => bases.map((q) => [q.y - q.w / 2, q.y + q.w / 2]);
/** The middle of a player's base in a match, across the field. */
export const homeMid = (b, player, h = b.ch) => { const s = Array.isArray(b.pad) ? b.pad[player & 1] : null; return s ? (s[0] + s[1]) / 2 : h / 2; };
