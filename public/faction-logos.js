// faction-logos.js - the emblems of the factions (viewBox 0 0 128 128, one colour: currentColor, parts in several strengths).
// Drawn for the identity of each side (Bene 22.12.2026): Terra Firma = a leaf of circuit traces in a western shield with wings; Krasny = a cog with a drop of oil
// (the star cut out of it) in front of crossed shells; Cartel = a cut diamond pierced by a dagger in a notched rhombus; Rebels = a farmhouse under a rising sun, rifle and shovel crossed behind.
const P = (n) => +n.toFixed(2);
const polar = (r, a) => [64 + r * Math.cos(a), 64 + r * Math.sin(a)];
const star = (cx, cy, R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; return `${i ? 'L' : 'M'}${P(cx + k * Math.cos(a))} ${P(cy + k * Math.sin(a))}`; }).join('') + 'Z';
const cog = (n, ro, ri) => { // a cog: n teeth, flat tops, slanted flanks
  const a = (Math.PI * 2) / n, pts = [];
  for (let i = 0; i < n; i++) for (const [r, f] of [[ri, 0], [ro, 0.14], [ro, 0.38], [ri, 0.52]]) pts.push(polar(r, (i + f) * a));
  return 'M' + pts.map(([x, y]) => `${P(x)} ${P(y)}`).join('L') + 'Z';
};
const hole = (r) => `M${64 - r} 64a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const wing = '<path d="M27 34 4 24l8 16 14 6zM27 50 2 44l8 16 16 2zM28 66 5 66l9 14 15-2zM30 82 12 90l10 10 11-8z" fill="currentColor"/>';
const aegis =
  `<g>${wing}</g><g transform="matrix(-1 0 0 1 128 0)">${wing}</g>` +
  '<path d="M64 12 100 24v38c0 26-16 42-36 54C44 104 28 88 28 62V24z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/>' +
  '<path d="M64 20 94 29v33c0 22-14 36-30 46C48 98 34 84 34 62V29z" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/>' +
  '<path d="M64 84C46 72 44 48 64 30c20 18 18 42 0 54z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M64 92V42M64 74 52 62v-8M64 74 76 62v-8M64 60l-7-6M64 60l7-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<circle cx="52" cy="51" r="3.2" fill="currentColor"/><circle cx="76" cy="51" r="3.2" fill="currentColor"/><circle cx="64" cy="38" r="3.4" fill="currentColor"/><circle cx="56" cy="52" r="2.2" fill="currentColor"/><circle cx="72" cy="52" r="2.2" fill="currentColor"/>' +
  '<path d="M44 96 64 106 84 96" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="square" stroke-linejoin="miter"/>';

const stubs = [-45, 45].map((d) => `<g transform="rotate(${d} 64 64)"><path d="M64-8c5 7 8 14 8 21v15H56V13c0-7 3-14 8-21z" fill="currentColor" fill-opacity=".95"/><path d="M56 21h16" stroke="currentColor" stroke-width="2" opacity=".55"/><path d="M55 100h18v30H55z" fill="currentColor" fill-opacity=".95"/><path d="M55 108h18M55 124h18" stroke="currentColor" stroke-width="2.4" opacity=".55"/></g>`).join('');
const krasnyMark =
  stubs +
  `<path d="${cog(20, 51, 43)}${hole(35)}" fill="currentColor" fill-rule="evenodd"/>` +
  '<circle cx="64" cy="64" r="31" fill="currentColor" fill-opacity=".12"/>' +
  `<path d="M64 31c6 13 20 24 20 42 0 13-9 21-20 21S44 86 44 73c0-18 14-29 20-42z${star(64, 75, 13.5, 5.6)}" fill="currentColor" fill-rule="evenodd"/>` +
  '<path d="M52 56c3-6 7-10 10-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"/>';

// below the cog a ribbon with the name in Cyrillic letters (Bene 22.12.2026): the emblem sits a little higher and smaller
const krasny =
  `<g transform="translate(64 55) scale(.84) translate(-64 -64)">${krasnyMark}</g>` +
  '<path d="M4 99H124L118 110.500 124 122H4L10 110.500z" fill="currentColor"/><path d="M9 102H119M9 119H119" stroke="#14110a" stroke-width=".9" opacity=".45"/>' +
  '<text x="64" y="115.200" text-anchor="middle" textLength="98" lengthAdjust="spacingAndGlyphs" font-family="Bahnschrift,\'Arial Narrow\',Arial,sans-serif" font-weight="900" font-size="13" fill="#14110a">КРАСНЫЙ ВЕКТОР</text>';

const cartel =
  '<path d="M64 4 124 64 64 124 4 64z" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="3.5" stroke-linejoin="miter"/>' +
  '<path d="M64 14 114 64 64 114 14 64z" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/>' +
  '<g fill="currentColor"><rect x="60.500" y="1" width="7" height="7"/><rect x="60.500" y="120" width="7" height="7"/><rect x="0" y="60.500" width="7" height="7"/><rect x="121" y="60.500" width="7" height="7"/></g>' +
  '<path d="M38 56 52 42H76L90 56 64 92z" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"/>' +
  '<path d="M38 56H90M52 42 58 56 64 92 70 56 76 42M58 56 64 42 70 56" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" opacity=".85"/>' +
  '<path d="M60 36h8L64 106z" fill="currentColor"/><path d="M63.200 40h1.600v50h-1.600z" fill="#000" opacity=".28"/>' +
  '<path d="M46 31q18 6 36 0v6q-18 6-36 0z" fill="currentColor"/><path d="M62 20h4v11h-4z" fill="currentColor"/><circle cx="64" cy="17" r="4" fill="currentColor"/>';

const rifle = '<path d="M8 61h60v6H8zM6 58h4v3H6zM68 57h26v12H68zM94 60l24 6v9l-24-5zM74 69h9l5 18h-9zM90 69h6v10h-6z" fill="currentColor"/>';
const shovel = '<path d="M20 62h74v4H20zM12 56h8v16h-8zM92 55q26 0 26 9t-26 9z" fill="currentColor"/>';
const freedom =
  '<circle cx="64" cy="64" r="58" fill="none" stroke="currentColor" stroke-width="4.5" stroke-dasharray="104 9.5" transform="rotate(-96 64 64)"/>' +
  '<circle cx="64" cy="64" r="52" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 6.5" opacity=".55"/>' +
  `<g><g transform="translate(21 66) rotate(82) scale(.62) translate(-64 -64)">${rifle}</g><g transform="translate(107 66) rotate(98) scale(.62) translate(-64 -64)">${shovel}</g></g>` +
  '<circle cx="64" cy="62" r="25" fill="currentColor" fill-opacity=".3"/>' +
  Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.08 + i * 0.105), [x1, y1] = [64 + 29 * Math.cos(a), 62 + 29 * Math.sin(a)], [x2, y2] = [64 + 38 * Math.cos(a), 62 + 38 * Math.sin(a)]; return `<path d="M${P(x1)} ${P(y1)}L${P(x2)} ${P(y2)}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`; }).join('') +
  '<path d="M30 98V70L64 44l34 26v28zM58 98V84a6 6 0 0 1 12 0v14zM38 76h10v10H38zM80 76h10v10H80z" fill="currentColor" fill-rule="evenodd"/>' +
  '' +
  '<path d="M82 52V41h8v17z" fill="currentColor"/>';

const aurora64 = '<path d="M4 38c9-14 19-20 28-20s19 6 28 20c-9 12-19 18-28 18S13 50 4 38z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="37" r="9" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="37" r="3.5" fill="currentColor"/><path d="M32 3v8M16 8l4 7M48 8l-4 7M5 20l7 4M59 20l-7 4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'; // not playable yet: the old emblem, scaled
export const LOGO = { aegis, cartel, aurora: `<g transform="scale(2)">${aurora64}</g>`, krasny, freedom };
