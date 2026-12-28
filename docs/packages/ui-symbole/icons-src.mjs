// Quelle der Symbolfamilie (Entwurf). viewBox 0 0 24 24, Strich 1.6 rund, currentColor + EINE Toenung (T = currentColor, 28 % Deckkraft, ohne Kontur).
const T = (d) => `<path d="${d}" fill="currentColor" fill-opacity=".28" stroke="none"/>`;
const P = (d) => `<path d="${d}"/>`;
const gearPts = (cx, cy, ro, ri, n) => { let s = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const q = Math.PI / n * 0.5; for (const [r, da] of [[ri, -q * 2], [ro, -q * 1.1], [ro, q * 1.1], [ri, q * 2]]) { const x = cx + Math.cos(a + da) * r, y = cy + Math.sin(a + da) * r; s += (s ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2); } } return s + 'z'; };

export const GROUPS = [
  ['Pflicht: Geld und Ressourcen', ['money', 'oil', 'chip', 'scrap', 'shard', 'income', 'quicksell', 'houses', 'points']],
  ['Zusatz: Strategie, Ansicht, Wellen', ['stance_neutral', 'stance_defence', 'stance_attack', 'stance_post', 'stance_hold', 'stance_mid', 'stance_guard', 'stance_flee', 'view_normal', 'view_analysis', 'view_action', 'view_cinema', 'wave']],
  ['Zusatz: System', ['settings', 'sound', 'speed', 'pause', 'help']],
];
export const LABEL = { money: 'Geld', oil: 'Öl', chip: 'Mikrochips', scrap: 'Schrott', shard: 'Scherben (Kartell)', income: 'Einkommen / s', quicksell: 'Schnellverkauf', houses: 'Häuser', points: 'Punkte', stance_neutral: 'Strategie Neutral', stance_hold: 'Strategie Haltebefehl', stance_mid: 'Strategie Erobern', stance_post: 'Strategie Defensivposition besetzen', stance_guard: 'Strategie Defensivhaltung einnehmen', stance_flee: 'Strategie Rückzug', stance_defence: 'Strategie Verteidigung', stance_attack: 'Strategie Angriff', view_normal: 'Ansicht Normal', view_analysis: 'Ansicht Analyse', view_action: 'Ansicht Action', view_cinema: 'Ansicht Kino', wave: 'Wellen', settings: 'Einstellungen', sound: 'Ton', speed: 'Tempo', pause: 'Pause', help: 'Hilfe' };

export const ICONS = {
  money: T('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z') + P('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z') + P('M14.9 9.2c-.5-1-1.5-1.6-2.9-1.6-1.6 0-2.8.8-2.8 2.1 0 1.3 1.1 1.8 2.8 2.2 1.7.4 2.8.9 2.8 2.2 0 1.3-1.2 2.1-2.8 2.1-1.4 0-2.5-.6-3-1.7') + P('M12 5.9v1.7 M12 16.4v1.7'),
  oil: T('M12 2c4 4.600 7 8.200 7 12a7 7 0 0 1-14 0c0-3.800 3-7.400 7-12z') + P('M12 2c4 4.600 7 8.200 7 12a7 7 0 0 1-14 0c0-3.800 3-7.400 7-12z') + P('M8.300 15a3.800 3.800 0 0 0 2.900 3.500'),
  chip: T('M7 7h10v10H7z') + P('M7 7h10v10H7z') + P('M10.2 10.2h3.6v3.6h-3.6z') + P('M9.5 7V3.5 M14.5 7V3.5 M9.5 20.5V17 M14.5 20.5V17 M7 9.5H3.5 M7 14.5H3.5 M20.5 9.5H17 M20.5 14.5H17'),
  scrap: T(gearPts(12, 12, 9.500, 6.800, 8)) + P(gearPts(12, 12, 9.500, 6.800, 8)) + P('M12 9.200a2.800 2.800 0 1 0 .01 0'),
  shard: T('M12 2.500l4.500 5.500v8L12 21.500 7.500 16V8z') + P('M12 2.500l4.500 5.500v8L12 21.500 7.500 16V8z') + P('M7.500 8L12 11l4.500-3 M12 11v10.500'),
  income: T('M3.500 20.500l5-7 4 3.500 7.500-9.500v13z') + P('M3.500 18l5.500-6.500 4 3.500 7-8.500') + P('M15.500 6.500h4.500V11') + P('M3.500 20.500h17'),
  quicksell: T('M5 15v3c0 1.500 3.100 2.500 7 2.500s7-1 7-2.500v-3c0 1.500-3.100 2.500-7 2.500S5 16.500 5 15z') + P('M5 15c0-1.400 3.100-2.500 7-2.500s7 1.100 7 2.500-3.100 2.500-7 2.500S5 16.400 5 15z M5 15v3c0 1.500 3.100 2.500 7 2.500s7-1 7-2.500v-3') + P('M12 3v7.500 M8.500 7.500L12 11l3.500-3.500'),
  houses: T('M5.500 11.500v9h13v-9L12 6.500z') + P('M3 13l9-6.500 9 6.500 M5.500 11.500v9h13v-9 M10 20.500v-4.500h4v4.500') + P('M12 6.500V2 M12 2h5l-1.500 1.700L17 5.400h-5'),
  points: T('M7 4h10v5a5 5 0 0 1-10 0z') + P('M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v1.500a3 3 0 0 0 3 3 M17 6h3v1.500a3 3 0 0 1-3 3 M12 14v3.200 M8.500 20.500h7 M9.500 20.500l.5-3.300h4l.5 3.300'),
  stance_neutral: '<path d="M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z" fill="#f4f4f2" stroke="none"/>',
  stance_defence: '<path d="M12 2.500l10.500 9h-3v10h-5.200v-6h-4.600v6H4.500v-10h-3z" fill="#6fd08c" stroke="#6fd08c"/>',
  stance_post: '<path d="M4 13.500h4.500a3.300 3.300 0 0 1 0 6.600H4a3.300 3.300 0 0 1 0-6.600zM15.500 13.500H20a3.300 3.300 0 0 1 0 6.600h-4.500a3.300 3.300 0 0 1 0-6.600zM9.700 5.500h4.600a3.300 3.300 0 0 1 0 6.600H9.700a3.300 3.300 0 0 1 0-6.600z" fill="#d9a978" stroke="none"/><path d="M4.500 16.800H8M16 16.800h3.500M10.200 8.800h3.600" stroke="#4a3018" stroke-width="1.400"/>',
  stance_guard: '<path d="M12 2.500l8 3v6c0 5-3.400 8.500-8 10-4.600-1.500-8-5-8-10v-6z" fill="#f2c230" stroke="#f2c230"/>',
  stance_flee: '<path d="M5 2v19M2.300 17.500L5 21.500l2.700-4M12 2v19M9.300 17.500l2.700 4 2.700-4M19 2v19M16.300 17.500l2.700 4 2.700-4" fill="none" stroke="#ff6fc4" stroke-width="1.700"/>',
  stance_hold: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z" fill="#ff9a3c" stroke="#ff9a3c"/><path d="M7.500 12h9" stroke="#1c1206" stroke-width="2.600"/>',
  stance_mid: '<path d="M6 2.500v19" stroke="#6fb0ff" stroke-width="2.400"/><path d="M6 3.500h14l-3.500 5 3.500 5H6z" fill="#6fb0ff" stroke="#6fb0ff"/>',
  stance_attack: '<path d="M12 3l8 8.500H4z" fill="#ff4d42" stroke="#ff4d42"/><path d="M12 12l8 8.500H4z" fill="#ff4d42" stroke="#ff4d42"/>',
  view_normal: T('M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z') + P('M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z') + P('M12 9.500a2.500 2.500 0 1 0 .01 0'),
  view_analysis: T('M12 3l8 4.500v9L12 21l-8-4.500v-9z') + P('M12 3l8 4.500v9L12 21l-8-4.500v-9z M4 7.500l8 4.500 8-4.500 M12 12v9'),
  view_action: T('M13.500 2.500L5 13.500h6l-1 8 9-11.500h-6z') + P('M13.500 2.500L5 13.500h6l-1 8 9-11.500h-6z'),
  view_cinema: T('M2.500 6.500h19v11h-19z') + P('M2.500 6.500h19v11h-19z M2.500 9.500h19 M2.500 14.500h19 M9.500 11.200v1.600l2.200-.8z'),
  wave: T('M2.500 20v-6h6v6z M8.500 20V10h7v10z M15.500 20v-6h6v6z') + P('M5.500 7.500a2 2 0 1 0 .01 0 M12 5.500a2.300 2.300 0 1 0 .01 0 M18.500 7.500a2 2 0 1 0 .01 0 M2.500 20v-6h6v6 M8.500 20V10h7v10 M15.500 20v-6h6v6'),
  settings: P('M3.500 7h9 M17 7h3.500 M3.500 17h3.500 M11.500 17h9 M3.500 12h5 M13 12h7.500') + T('M12.500 7a2.200 2.200 0 1 0 4.400 0 2.200 2.200 0 1 0-4.400 0z M7 17a2.200 2.200 0 1 0 4.400 0 2.200 2.200 0 1 0-4.400 0z M8.500 12a2.200 2.200 0 1 0 4.400 0 2.200 2.200 0 1 0-4.400 0z') + P('M12.500 7a2.200 2.200 0 1 0 4.400 0 2.200 2.200 0 1 0-4.400 0z M7 17a2.200 2.200 0 1 0 4.400 0 2.200 2.200 0 1 0-4.400 0z M8.500 12a2.200 2.200 0 1 0 4.400 0 2.200 2.200 0 1 0-4.400 0z'),
  sound: T('M3.500 9.500h3.500L12 5v14l-5-4.500H3.500z') + P('M3.500 9.500h3.500L12 5v14l-5-4.500H3.500z M15.500 9a4.200 4.200 0 0 1 0 6 M18.300 6.500a7.700 7.700 0 0 1 0 11'),
  speed: T('M4 5.500l8 6.500-8 6.500z') + P('M4 5.500l8 6.500-8 6.500z M13 5.500l8 6.500-8 6.500z'),
  pause: T('M6 4.500h4v15H6z M14 4.500h4v15h-4z') + P('M6 4.500h4v15H6z M14 4.500h4v15h-4z'),
  help: T('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z') + P('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9.400 9.600a2.700 2.700 0 1 1 3.900 2.400c-.8.5-1.300 1-1.300 1.900 M12 16.700v.1'),
};
export const svg = (k, size = 24, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-i="${k}">${ICONS[k]}</svg>`;
