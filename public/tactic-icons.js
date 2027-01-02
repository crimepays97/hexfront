// tactic-icons.js - the symbols of the tactic modes (docs/packages/taktik-modi.md), in the style of stat-icons.js:
// 16 x 16, square joins, stroke 1.5 in currentColor. Own file: the approved stat-icon set stays untouched.
// Mode numbers as in tactics.js: 0 standard, 1 defence, 2 attack ... 7 retreat.
export const TAC_PATHS = [
  'M8 2.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11z', // standard: a white circle
  'M8 1.5L15 7.5H13V14.5H9.5V10.5H6.5V14.5H3V7.5H1z', // town control: a house
  'M8 1.5L13.5 7.5H2.5z M8 8.5L13.5 14.5H2.5z', // attack: two red arrows up
  'M3 9.5H5.2A2.3 2.3 0 0 1 5.2 14.1H3A2.3 2.3 0 0 1 3 9.5z M10.8 9.5H13A2.3 2.3 0 0 1 13 14.1H10.8A2.3 2.3 0 0 1 10.8 9.5z M6.9 3.9H9.1A2.3 2.3 0 0 1 9.1 8.5H6.9A2.3 2.3 0 0 1 6.9 3.9z', // man a position: a wall of three sandbags
  'M5 1.5H11L14.5 5V11L11 14.5H5L1.5 11V5z', // hold: the orange stop sign
  'M3.5 1.5H5.5V2.5H14L11.5 5.7L14 9H5.5V14.5H3.5z', // conquer: a blue flag
  'M8 1.5L13.5 3.5V8c0 3.3-2.3 5.6-5.5 6.5C4.8 13.6 2.5 11.3 2.5 8V3.5z', // defensive stance: the yellow shield
  'M1.9 1H3.1V11H4.4L2.5 15L0.6000000000000001 11H1.9z M7.4 1H8.6V11H9.9L8 15L6.1 11H7.4z M12.9 1H14.1V11H15.4L13.5 15L11.6 11H12.9z', // retreat: three long thin pink arrows down (Bene 28.12.2026)
];
export const TAC_COLORS = ['#f4f4f2', '#6fd08c', '#ff4d42', '#6fd08c', '#ff9a3c', '#6fb0ff', '#f2c230', '#ff6fc4']; // filled, the same as the stance_* symbols (Bene 23.12.2026)

/** Inline SVG of one mode symbol; '' for an unknown mode. */
export function tacIcon(mode, size = 16) {
  const p = TAC_PATHS[mode];
  return p ? `<svg class="si" viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="butt" aria-hidden="true"><path d="${p}" fill="${TAC_COLORS[mode]}" stroke="${TAC_COLORS[mode]}"/></svg>` : '';
}
