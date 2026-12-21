// Proposal 1 for the four faction emblems (viewBox 0 0 128 128, one colour = currentColor).
// Family rules: outer frame stroke 4, inner hairline 1.5 at 50 %, centre motif solid + 16-30 % tint, finest detail >= 2.4,
// no text, mirror-symmetric, motif sits on the optical centre (64,64).
const P = (n) => +n.toFixed(2);
const polar = (r, a) => [64 + r * Math.cos(a), 64 + r * Math.sin(a)];
const star = (cx, cy, R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; return `${i ? 'L' : 'M'}${P(cx + k * Math.cos(a))} ${P(cy + k * Math.sin(a))}`; }).join('') + 'Z';
const cog = (n, ro, ri) => { const a = (Math.PI * 2) / n, pts = []; for (let i = 0; i < n; i++) for (const [r, f] of [[ri, 0], [ro, 0.14], [ro, 0.38], [ri, 0.52]]) pts.push(polar(r, (i + f) * a)); return 'M' + pts.map(([x, y]) => `${P(x)} ${P(y)}`).join('L') + 'Z'; };
const hole = (r) => `M${64 - r} 64a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const C = 'currentColor';

const aegis =
  `<path d="M64 8 106 21V60C106 87 89 105 64 120 39 105 22 87 22 60V21z" fill="${C}" fill-opacity=".16" stroke="${C}" stroke-width="4" stroke-linejoin="round"/>` +
  `<path d="M64 17 98 27.500V60C98 82 84 97 64 109 44 97 30 82 30 60V27.500z" fill="none" stroke="${C}" stroke-width="1.500" opacity=".5"/>` +
  `<path d="M30 45H98" stroke="${C}" stroke-width="2" opacity=".6"/>` +
  `<path d="${star(64, 33, 10, 4.2)}" fill="${C}"/><path d="${star(44, 34, 5, 2.1)}M0 0" fill="${C}"/><path d="${star(84, 34, 5, 2.1)}" fill="${C}"/>` +
  `<path d="M36 77 64 59 92 77" fill="none" stroke="${C}" stroke-width="7" stroke-linejoin="miter" stroke-linecap="butt"/>` +
  `<path d="M46 94 64 82 82 94" fill="none" stroke="${C}" stroke-width="5.500" stroke-linejoin="miter" opacity=".62"/>`;

const skullMask = `<mask id="sk"><rect width="128" height="128" fill="#fff"/><g fill="#000"><ellipse cx="56" cy="62" rx="5.200" ry="6"/><ellipse cx="72" cy="62" rx="5.200" ry="6"/><path d="M64 68.500 60.200 76H67.800z"/><rect x="57.400" y="80" width="1.800" height="8"/><rect x="63.100" y="80" width="1.800" height="8"/><rect x="68.800" y="80" width="1.800" height="8"/></g></mask>`;
const coin = (x) => `<circle cx="${x}" cy="64" r="6.500" fill="none" stroke="${C}" stroke-width="2.600"/><circle cx="${x}" cy="64" r="2" fill="${C}"/>`;
const cartel =
  `<path d="M64 4 124 64 64 124 4 64z" fill="${C}" fill-opacity=".1" stroke="${C}" stroke-width="4" stroke-linejoin="miter"/>` +
  `<path d="M64 14 114 64 64 114 14 64z" fill="none" stroke="${C}" stroke-width="1.500" opacity=".5"/>` +
  `<g fill="${C}"><rect x="60.500" y="1" width="7" height="7"/><rect x="60.500" y="120" width="7" height="7"/><rect x="0" y="60.500" width="7" height="7"/><rect x="121" y="60.500" width="7" height="7"/></g>` +
  `<path d="M46 37V23l9 8 9-13 9 13 9-8v14z" fill="${C}"/><g fill="${C}"><circle cx="46" cy="21" r="2.600"/><circle cx="64" cy="16" r="2.600"/><circle cx="82" cy="21" r="2.600"/></g>` +
  skullMask + `<g mask="url(#sk)" fill="${C}"><circle cx="64" cy="62" r="20.500"/><path d="M52 72h24l-2 17H54z"/></g>` +
  coin(27) + coin(101);

const krasny =
  `<path d="${cog(20, 54, 46)}${hole(37)}" fill="${C}" fill-rule="evenodd"/>` +
  `<circle cx="64" cy="64" r="33" fill="${C}" fill-opacity=".14"/>` +
  `<path d="M47 89 61 52M81 89 67 52M50.500 78H77.500M55 67H73M58.500 58H69.500" fill="none" stroke="${C}" stroke-width="4" stroke-linecap="round"/>` +
  `<path d="M50.500 78 73 67M77.500 78 55 67" fill="none" stroke="${C}" stroke-width="2.400" stroke-linecap="round"/>` +
  `<path d="${star(64, 44, 10.500, 4.400)}" fill="${C}"/><path d="M41 91H87" stroke="${C}" stroke-width="4.500" stroke-linecap="round"/>`;

const freedom =
  `<circle cx="64" cy="64" r="58" fill="none" stroke="${C}" stroke-width="4" stroke-dasharray="104 9.500" transform="rotate(-96 64 64)"/>` +
  `<circle cx="64" cy="64" r="52" fill="none" stroke="${C}" stroke-width="1.500" stroke-dasharray="2 6.500" opacity=".5"/>` +
  `<path d="${star(64, 24, 8.500, 3.600)}" fill="${C}"/>` +
  `<path d="M50 100V70A14 14 0 0 1 78 70V100z" fill="${C}" fill-opacity=".45"/>` +
  `<path d="M30 100V66A34 34 0 0 1 98 66V100" fill="none" stroke="${C}" stroke-width="6.500" stroke-linejoin="round"/>` +
  `<path d="M40 100V68A24 24 0 0 1 88 68V100" fill="none" stroke="${C}" stroke-width="4.500" opacity=".85"/>` +
  `<path d="M55 100A9 9 0 0 1 73 100z" fill="${C}"/><path d="M64 87V82M55.500 90.500 52 87M72.500 90.500 76 87" stroke="${C}" stroke-width="2.600" stroke-linecap="round"/>` +
  `<path d="M22 100H106" stroke="${C}" stroke-width="5" stroke-linecap="round"/><path d="M42 109H86" stroke="${C}" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 6" opacity=".6"/>`;

export const LOGO_NEW = { aegis, cartel, krasny, freedom };
