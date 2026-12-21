// stat-icons.js - the small line symbols next to every unit number (card window, unit overview, window of a clicked unit).
// One shared set of 21 symbols (16 x 16, square joins, stroke in currentColor): statIcon('hp') gives an inline SVG that takes the colour of its text.
// Approved by Ben 21.12.2026 (sheet: stat-icons.html in the work folder). Words: de + en only.
const PATHS = {
  hp: 'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z',
  armor: 'M8 1.5 13.5 3.5v4.3c0 3.1-2.3 5.4-5.5 6.7C4.8 13.2 2.5 10.9 2.5 7.8V3.5z',
  dmg: 'M8 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M8 1v4 M8 11v4 M1 8h4 M11 8h4', // crosshair (Ben 21.12.2026)
  cd: 'M6 1.5h4 M8 1.5v2 M8 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z M8 9V6',
  range: 'M2 13.5C3.5 6 10 3.5 13.5 11 M13.5 11l-3.1-.9 M13.5 11l.6-3.2', // arrow flying in an arc (Ben 21.12.2026)
  minr: 'M2 13.5C3.5 6 10 3.5 13.5 11 M13.5 11l-3.1-.9 M13.5 11l.6-3.2 M1 9.6h5', // the same arc with a cross stroke near the start
  speed: 'M2.5 3l5 5-5 5 M8.5 3l5 5-5 5',
  oil: 'M8 1.5c2.8 3.2 4.5 5.4 4.5 7.5a4.5 4.5 0 0 1-9 0c0-2.1 1.7-4.3 4.5-7.5z',
  ground: 'M2 13.5h12 M3.5 13.5l.7-3h7.6l.7 3 M5.5 10.5V8h4.5v2.5 M10 9h4',
  air: 'M8 1.5l1.3 4.7 4.7 3.3v1.5l-4.7-1.5-.5 3 1.7 1.3v1L8 14l-2.5.8v-1l1.7-1.3-.5-3L2 11V9.5l4.7-3.3z',
  veh: 'M2 6.5h8.5l3 3v3H2z M4.5 14a1.3 1.3 0 1 0 0-.01 M11 14a1.3 1.3 0 1 0 0-.01 M7 6.5V4h-3',
  splash: 'M8 0.8L9.7 5.06L12.5 5.4L11 8L14.41 11.7L9.75 11.03L8 12.8L6.4 10.77L2.28 11.3L4.7 8L3.15 5.2L6.45 5.32z', // ragged burst, not a ray wreath (Ben 21.12.2026)
  reload: 'M13 8a5 5 0 1 1-1.5-3.6 M13.5 2v3.5H10',
  chips: 'M4.5 4.5h7v7h-7z M6.5 1.5v3 M9.5 1.5v3 M6.5 11.5v3 M9.5 11.5v3 M1.5 6.5h3 M1.5 9.5h3 M11.5 6.5h3 M11.5 9.5h3',
  scrap: 'M8 1.5l5.2 3v6L8 13.5l-5.2-3v-6z M8 9.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z',
  kills: 'M2.5 6.5L8 2.5l5.5 4 M2.5 11L8 7l5.5 4',
  life: 'M4.5 1.5h7 M4.5 14.5h7 M5 1.5v2.7L8 8l-3 3.8v2.7 M11 1.5v2.7L8 8l3 3.8v2.7',
  heal: 'M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M7 4.5h2V7h2.5v2H9v2.5H7V9H4.5V7H7z',
  radar: 'M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8 8l4-4',
  place: 'M2 2h5v5H2z M9 2h5v5H9z M2 9h5v5H2z M9 9h5v5H9z',
  len: 'M2 3v10 M14 3v10 M4.5 8h7 M6.5 5.7L4.2 8l2.3 2.3 M9.5 5.7L11.8 8l-2.3 2.3',
};
export const STAT_ICON_KEYS = Object.keys(PATHS);

/** Inline SVG of one symbol; '' for an unknown key. Size in px, colour = the text colour around it. */
export function statIcon(key, size = 13) {
  const p = PATHS[key];
  return p ? `<svg class="si" viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="butt" aria-hidden="true"><path d="${p}"/></svg>` : '';
}
