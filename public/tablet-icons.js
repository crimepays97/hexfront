// Tablet-Symbolleiste (Teilpaket I). Reine Inline-SVG-Strings, 24x24, Linie 1,6, currentColor.
// d = Linienpfad (fill none), f = optionaler Flaechenpfad (fill currentColor). Je Symbol < 400 Zeichen d.
const I = {
  // tactics and research (placeholder icons)
  emp: { d: 'M13 2L5 13h6l-1 9 9-12h-6z M3 6l2 2 M19 17l2 2 M20 5l-2 2' },
  r_kevlar: { d: 'M8 3l-4 3v5l3 1v9h10v-9l3-1V6l-4-3-2 3h-4z M7 15h10' },
  r_diy: { d: 'M4 20l7-7 M14 4a5 5 0 0 0-3 7l2 2a5 5 0 0 0 7-3l-3 2-4-4z' },
  r_napalm: { d: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 1-2 0-5 1-8z' },
  r_stim: { d: 'M15 3l6 6 M18 6l-4 4 M16 8l-9 9-3 1 1-3 9-9z M3 21l2-2 M9 11l4 4' },
  r_armor: { d: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z M9 9h6v6H9z' },
  r_combat: { d: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M12 2v6 M12 16v6 M2 12h6 M16 12h6' },
  r_warhead: { d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 12l-4-7 M12 12l8 0 M12 12l-4 7' },
  r_koks: { d: 'M3 17h18 M5 17l1.500-6h12L20 17 M8 13h8 M17 4l-5 5' },
  r_fort2: { d: 'M4 20h16 M5 20V9l7-4 7 4v11 M9 20v-6h6v6' },
  r_fort3: { d: 'M4 20h16 M5 20V9l7-4 7 4v11 M9 20v-6h6v6 M8 11h8 M8 8l4-2 4 2' },
  r_recruit: { d: 'M12 3l2.600 6 6.400.5-4.900 4.200 1.500 6.300L12 16.500 6.400 20l1.500-6.300L3 9.500 9.400 9z' },
  r_gazprom: { d: 'M3 20h18 M5 20v-6 M10 20v-10 M15 20v-7 M20 20V6 M4 9l5-4 5 3 6-5' },
  r_opec: { d: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z M9 14a3 3 0 0 0 3 3' },
  // Einheiten
  soldier: { d: 'M8 8a4 4 0 0 1 8 0z M7 8h10 M7 21v-7a5 5 0 0 1 10 0v7 M9 18l10-5 M19 13l2-1' },
  worker: { d: 'M7.5 8a4.5 4.5 0 0 1 9 0z M5.5 8h13 M7 21v-6a5 5 0 0 1 10 0v6 M12 15v6 M9.5 11.5h5' },
  mastodon: { d: 'M2 14h20a3 3 0 0 1 0 6H2a3 3 0 0 1 0-6z M5 14v-3l3-3h7l3 3v3 M17 10h6 M20.5 8.5h3v3h-3z M6 17h.01 M11 17h.01 M16 17h.01' },
  tank: { d: 'M4 15h16a2.5 2.5 0 0 1 0 5H4a2.5 2.5 0 0 1 0-5z M7.5 15v-4h8v4 M15.5 13H23' },
  motorbike: { d: 'M2.500 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M15.500 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M5.500 18l3.500-6h5l3 6 M9 12l-1.500-3H5 M13 12l1.500-4h3 M11 12.500l2 5.500' },
  recruit: { d: 'M4 8a3 3 0 0 1 6 0z M3 8h8 M3.500 20v-5a3.500 3.500 0 0 1 7 0v5 M14 8a3 3 0 0 1 6 0z M13 8h8 M13.500 20v-5a3.500 3.500 0 0 1 7 0v5' },
  diamond: { d: 'M6 4h12l4 5-10 12L2 9z M2 9h20 M9 4l-3 5 6 12 M15 4l3 5-6 12' },
  tunnel: { d: 'M3 20h18 M5 20v-6a7 7 0 0 1 14 0v6 M9 20v-5a3 3 0 0 1 6 0v5' },
  scrap: { d: 'M12 3l2 3 4-1-1 4 3 2-3 2 1 4-4-1-2 3-2-3-4 1 1-4-3-2 3-2-1-4 4 1z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6' },
  pioneer: { d: 'M6 11a6 6 0 0 1 12 0z M4 11h16 M12 5v3 M7 22l7-8 M15 12a3 3 0 1 0 4 4' },
  ambulance: { d: 'M2 17V8h11v9 M13 11h4l4 3v3 M7.500 10.500v4 M5.500 12.500h4 M2 17h2 M8 17h6 M19 17h2 M4.500 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M15.500 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
  radar_truck: { d: 'M2 18v-5h8v5 M10 14h3l2.500 2.500V18 M2 18h2 M8 18h4 M17 18h2 M4 18a2 2 0 1 0 4 0 M13.500 18a2 2 0 1 0 4 0 M6 11a5 5 0 0 1 9-3 M8.500 9.500l3 4 M13 4l4-2 M17 6l-4 2' },
  technical: { d: 'M2 17v-5h9V8h5l2.500 4H22v5 M11 12v5 M11 12h7.500 M2 17h2.200 M9.800 17h4.400 M19.800 17H22 M4.200 17.500a2.800 2.800 0 1 0 5.600 0a2.800 2.800 0 1 0-5.600 0 M14.200 17.500a2.800 2.800 0 1 0 5.600 0a2.800 2.800 0 1 0-5.600 0 M5 12V8 M3 7.500h7' },
  minigun_tank: { d: 'M3 16h15a2.5 2.5 0 0 1 0 5H3a2.5 2.5 0 0 1 0-5z M6 16v-5h7v5 M13 9h5v6h-5z M18 10.5h4 M18 12h4 M18 13.5h4' },
  artillery: { d: 'M5 12l11-7 2.5 3.5-11 7z M9.5 19a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M3 21.5h18' },
  helicopter: { d: 'M3 5h18 M12 5v3 M4 14a5 5 0 0 1 5-6h5a5 5 0 0 1 5 5v1H4z M19 12h3l1-3 M6 20h11 M9 15v5 M15 15v5' },
  antiair: { d: 'M4 21h16 M8 21v-4h8v4 M10 17L7 4 M14 17l3-13 M12 17V8' },
  mgnest: { d: 'M3 20h18 M4 20c0-4 3-6 7-6h3c4 0 6 2 6 6 M13 13h9 M13 11h3v4h-3z M8 17h8' },
  airstrike: { d: 'M12 8c3 0 4.5 2.5 4.5 5.5S14.5 21 12 21s-4.5-4.5-4.5-7.5S9 8 12 8z M10 8L8.5 3h7L14 8 M10 13v4' },
  nuke: { d: 'M12 13.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 1 0 0 3.2z M10.4 9.2L7.5 4.2a9 9 0 0 1 9 0l-2.9 5z M15 12h6a9 9 0 0 1-4.5 7.8l-3-5.1z M10.5 14.7l-3 5.1A9 9 0 0 1 3 12h6z' },
  gunship: { d: 'M2 11h17l3 2-3 2H9l-6-1z M9 11l3-7h3l-1 7 M9 15l3 5h3l-1-5 M3 11L2 6h2l3 5 M17 13h.01' },
  para: { d: 'M3 10a9 7 0 0 1 18 0z M3 10l8 8 M21 10l-8 8 M9 10l3 8 M15 10l-3 8 M12 18v3 M10.5 21h3' },
  recon: { d: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 12m-4.5 0a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0 M12 12L18.4 5.6 M16 15h.01' },
  mines: { d: 'M4 17h16v2H4z M6 17c0-4 2.6-6 6-6s6 2 6 6 M9.5 11.4V9h5v2.4 M12 6V4 M7.5 7L6 5.5 M16.5 7L18 5.5' },
  truck: { d: 'M2 7h12v10H2z M14 10h4l4 3v4h-8z M4 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M15 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0' },
  oil: { d: 'M7 21L11 3h2l4 18 M9 13h6 M8 17h8 M10 9h4 M3 21h18' },
  chip: { d: 'M7 7h10v10H7z M10 10h4v4h-4z M9 7V3 M15 7V3 M9 21v-4 M15 21v-4 M7 9H3 M7 15H3 M21 9h-4 M21 15h-4' },
  lab: { d: 'M9 3h6 M10 3v6L4 19a1.5 1.5 0 0 0 1.5 2h13a1.5 1.5 0 0 0 1.5-2L14 9V3 M7 15h10' },
  sat: { d: 'M5 9a9 9 0 0 0 10 10z M10 14l5-5 M15 9h.01 M16 4a5 5 0 0 1 4 4 M9 17l-3 4h9l-2-3' },
  // Waffen
  uzi: { d: 'M4 7h15v5H4z M19 8h3v2h-3z M9 12v7h4v-7 M14 12l1 3h-2 M6 5h3v2H6z' },
  grenade: { d: 'M2 12h11v4H2z M13 11h5v6h-5z M5 16l-1 4 M9 16v3 M20 5a2.200 2.200 0 1 0 0.010 0z' },
  javelin: { d: 'M2 8h16v5H2z M18 7h3v7h-3z M6 13v5 M12 13v3h4v-3 M9 4h5v4H9z' },
  flame: { d: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 3-6 0 2 1 3 2 3 1-3 0-6 1-9z M12 21a2.5 2.5 0 0 1-2.500-2.500c0-2 2.500-3 2.500-5 1.500 1.500 2.500 3 2.500 5A2.500 2.500 0 0 1 12 21z' },
  ak47: { d: 'M2 9h20 M5 9v4l-3 1 M5 13h10V9 M9 13c0 3 1 5 4 6 M7 13l-1 4' },
  pzf: { d: 'M2 11h13v3H2z M15 10l4-1 3 3.5-3 3.5-4-1z M7 14l-1 5 M11 14v3 M4 11V8' },
  camp: { d: 'M3 20h18 M4 20l7-10 7 10 M9 20l2-4 2 4 M11 10V3h5l-1.5 1.5L16 6h-5' },
  bunker: { d: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M8.5 9.5h7 M8.5 13h7' },
  pool: { d: 'M8 13V6a2 2 0 014 0 M15 13V6a2 2 0 014 0 M8 9h7 M3 16c2 0 2-1.5 4.5-1.5S10 16 12 16s2.5-1.5 4.5-1.5S19 16 21 16 M3 20c2 0 2-1.5 4.5-1.5S10 20 12 20s2.5-1.5 4.5-1.5S19 20 21 20' },
  depot: { d: 'M3 21V9l9-5 9 5v12 M7 21v-9h10v9 M7 15h10 M7 18h10' }, // the smugglers' warehouse: a roller door under a roof
  wrb: { d: 'M3 21V10l6-4v15 M9 21h12V10H9 M14 21v-5h3v5 M15 10V3h6l-1.500 1.500L21 6h-6' }, // the recruiting house: a house with a flag
  atgun: { d: 'M3 20h18 M5 20c0-3 3-5 7-5s7 2 7 5 M5 9h11v4H5z M16 8l5 3-5 3 M10 13v3' },
  shotgun: { d: 'M2 10l4-1 16 0 M6 12h16 M2 10v5l5 1 M7 12l-1 4 M13 13v3h5v-3' },
  sniper: { d: 'M1 13h22 M7 8h9v3H7z M9 11v2 M14 11v2 M5 13v4l-3 0 M17 13l-2 6 M17 13l2 6' },
  mg: { d: 'M3 8h8v4H3z M11 10h12 M15 8v4 M19 8v4 M4 17.5a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M16 12l-2 8 M16 12l4 8' },
  rocket: { d: 'M3 10h13v5H3z M16 10l6 2.5-6 2.5 M3 10l-2-2 M3 15l-2 2 M8 15l-1 5 M9 7h4' },
  minigun: { d: 'M2 9h6v7H2z M8 9h14 M8 12.5h14 M8 16h14 M12 8v9 M18 8v9 M4 16v5' },
  // Werte
  damage: { d: 'M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0 M12 2v5 M12 17v5 M2 12h5 M17 12h5', f: 'M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z' },
  heart: { d: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z' },
  range: { d: 'M3 12h18 M17 8l4 4-4 4 M3 8v8 M8 10v4 M13 10v4' },
  speed: { d: 'M5 6l6 6-6 6 M13 6l6 6-6 6' },
  // Eigenschaften
  armored: { d: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z M9 11h6' },
  air_only: { d: 'M12 3c1 0 1.5 1 1.5 3v4l8 4v2l-8-2v4l2 2v1l-3.5-1L8.5 21v-1l2-2v-4l-8 2v-2l8-4V6c0-2 .5-3 1.5-3z' },
  ground_only: { d: 'M3 21h18 M12 3v13 M6 11l6 6 6-6' },
  area: { d: 'M12 3a9 9 0 0 1 6.4 2.6 M21 12a9 9 0 0 1-2.6 6.4 M12 21a9 9 0 0 1-6.4-2.6 M3 12a9 9 0 0 1 2.6-6.4', f: 'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z' },
  crew: { d: 'M5 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M3 20v-3a4 4 0 0 1 4-4h1a4 4 0 0 1 4 4v3 M18 7h.01 M18 12h.01 M18 17h.01' },
  // Aktionen
  coin: { d: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0 M14.5 9.5C14 8.5 13 8 12 8c-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5 M12 6v2 M12 16v2' },
  wrench: { d: 'M4 20l8.5-8.5 M12 11.5A4.5 4.5 0 0 1 18.5 5.5l-3 3 .5 2.5 2.5.5 3-3A4.5 4.5 0 0 1 14.5 12' },
  flag: { d: 'M6 21V4 M6 5h12l-3 4 3 4H6' },
  retreat: { d: 'M20 8H10a5 5 0 0 0 0 10h5 M14 4l-4 4 4 4' },
  sell: { d: 'M3 15a6 6 0 1 0 12 0 6 6 0 1 0-12 0 M14 6h7 M18 3l3 3-3 3', f: 'M7.5 15a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z' },
  pin: { d: 'M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z M10 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0' },
  lock: { d: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3 M12 15v2' },
  check: { d: 'M4 12l5 5L20 6' },
  repeat: { d: 'M4 12a8 8 0 0 1 14-5.3 M18 3v4h-4 M20 12a8 8 0 0 1-14 5.3 M6 21v-4h4' },
  factory: { d: 'M3 21h18 M4 21V11l5 3v-3l5 3V6h5v15 M7 18h2 M12 18h2' },
  economy: { d: 'M3 9l9-5 9 5z M5 11v7 M9 11v7 M15 11v7 M19 11v7 M3 21h18' },
  research: { d: 'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3 M7.5 15h9' },
  barracks: { d: 'M3 20h18 M4 20V9h3V7h2v2h6V7h2v2h3v11 M10 20v-5h4v5' },
  storage: { d: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10' },
  scope: { d: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M12 5v14 M5 12h14' },
  rapid: { d: 'M13 3L5 14h6l-1 7 8-11h-6z' },
  pierce: { d: 'M2 12h17 M15 8l4 4-4 4 M9 5v14 M12 5v14' },
  // Allgemein
  warn: { d: 'M12 3l10 18H2z M12 10v5 M12 18h.01' },
  plus: { d: 'M12 5v14 M5 12h14' },
  minus: { d: 'M5 12h14' },
  back: { d: 'M9 6L4 11l5 5 M4 11h10a6 6 0 0 1 6 6v1' },
  arrow_left: { d: 'M19 12H5 M11 6l-6 6 6 6' },
  arrow_right: { d: 'M5 12h14 M13 6l6 6-6 6' },
  star: { d: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z' },
};

export const ICON_NAMES = Object.keys(I);

export function icon(name, opts = {}) {
  const g = I[name] || I.warn;
  const s = opts.size ? ` width="${opts.size}" height="${opts.size}"` : ' width="1em" height="1em"';
  const c = opts.cls ? ` class="ti ${opts.cls}"` : ' class="ti"';
  return `<svg${c}${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-i="${name}"><path d="${g.d}"/>${g.f ? `<path d="${g.f}" fill="currentColor" stroke="none"/>` : ''}</svg>`;
}
