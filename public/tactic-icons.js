// tactic-icons.js - the three symbols of the tactic modes (docs/packages/taktik-modi.md), in the style of stat-icons.js:
// 16 x 16, square joins, stroke 1.5 in currentColor. Own file: the approved stat-icon set stays untouched.
// Mode numbers as in tactics.js: 0 standard, 1 defence, 2 attack.
export const TAC_PATHS = [
  'M8 2.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11z', // standard: a white circle
  'M8 1.5L13.5 3.5V8c0 3.3-2.3 5.6-5.5 6.5C4.8 13.6 2.5 11.3 2.5 8V3.5z', // defence: a yellow shield
  'M8 1.5L13.5 7.5H2.5z M8 8.5L13.5 14.5H2.5z', // attack: two red arrows up
];
export const TAC_COLORS = ['#f4f4f2', '#f2c230', '#ff4d42']; // filled, the same as the stance_* symbols (Bene 23.12.2026)

/** Inline SVG of one mode symbol; '' for an unknown mode. */
export function tacIcon(mode, size = 16) {
  const p = TAC_PATHS[mode];
  return p ? `<svg class="si" viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="butt" aria-hidden="true"><path d="${p}" fill="${TAC_COLORS[mode]}" stroke="${TAC_COLORS[mode]}"/></svg>` : '';
}
