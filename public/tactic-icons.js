// tactic-icons.js - the three symbols of the tactic modes (docs/packages/taktik-modi.md), in the style of stat-icons.js:
// 16 x 16, square joins, stroke 1.5 in currentColor. Own file: the approved stat-icon set stays untouched.
// Mode numbers as in tactics.js: 0 standard, 1 defence, 2 attack.
export const TAC_PATHS = [
  'M8 1.5L14.5 8 8 14.5 1.5 8z M8 9.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z', // standard: diamond with a dot
  'M2.5 14.5V3.5h3v2h5v-2h3v11z M6.5 14.5v-4h3v4', // defence: a wall with battlements and a gate (not the armour shield of stat-icons)
  'M8 1.5l5 6.5H9.8v6.5H6.2V8H3z', // attack: a spearhead / arrow pointing forward
];

/** Inline SVG of one mode symbol; '' for an unknown mode. */
export function tacIcon(mode, size = 16) {
  const p = TAC_PATHS[mode];
  return p ? `<svg class="si" viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="butt" aria-hidden="true"><path d="${p}"/></svg>` : '';
}
