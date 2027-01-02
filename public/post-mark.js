// post-mark.js - the filling stations and radio masts in front of the town (outpost.js, Bene 27.12.2026): a small badge over each, in the colour of the side that holds it, with a ring that
// fills while somebody takes it; the texts of the info window and of the warnings. Only a display.
import { metres } from './metres.js';
import { POST } from './outpost.js';
import { takeSecs } from './houses.js';
import { houseTop } from './city.js';
import { BOONS, boonLine, boonPic, boonTitle } from './boons.js';

const ICON = {
  fuel: '<path d="M4 3h9v8h2a2 2 0 0 1 2 2v4a1 1 0 0 0 2 0V9l-3-3 1.4-1.4L21 8.2V17a3 3 0 0 1-6 0v-4h-2v6h1v2H3v-2h1zm2 2v4h5V5z"/>',
  tower: '<path d="M12 1.500l1 3.500h-2zM10.600 6h2.800l.700 4h-4.200zM9.600 11h4.800l1.100 5h-7zM8.200 17h7.600L17.500 22h-3l-1-3h-3l-1 3h-3zM3 4.500l1.300 1a6 6 0 0 0 0 5l-1.300 1a8 8 0 0 1 0-7zm18 0a8 8 0 0 1 0 7l-1.300-1a6 6 0 0 0 0-5z"/>',
  mast: '<path d="M11 9.7a2 2 0 1 1 2 0L16.5 21h-2.1l-.9-3h-3l-.9 3H7.5zm.1 6.3h1.8L12 13zM7.800 3.800l1.400 1.400a4 4 0 0 0 0 5.600L7.800 12.200a6 6 0 0 1 0-8.400zm8.400 0a6 6 0 0 1 0 8.400l-1.400-1.400a4 4 0 0 0 0-5.600zM5 1l1.400 1.400a8 8 0 0 0 0 11.200L5 15A10 10 0 0 1 5 1zm14 0a10 10 0 0 1 0 14l-1.400-1.400a8 8 0 0 0 0-11.200z"/>',
};
export const postIcon = (kind) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[kind] ?? BOONS[kind].icon}</svg>`;
const T = {
  de: {
    fuel: ['Tankstelle', 'Wird eingenommen: Tankstelle', 'Tankstelle verloren', 'Tankstelle eingenommen'], mast: ['Funkmast', 'Wird eingenommen: Funkmast', 'Funkmast verloren', 'Funkmast eingenommen'], tower: ['Großer Funkturm', 'Wird eingenommen: Großer Funkturm', 'Großer Funkturm verloren', 'Großer Funkturm eingenommen'],
    whole: `ca. ${Math.round(POST.towerShare * 100)} % der Karte`, takeT: 'Einnehmen, allein im Bereich', seeT: ['Du siehst fast die ganze Karte, nur vor der gegnerischen Basis bleibt Nebel.', 'Der Gegner sieht fast die ganze Karte.', 'Wer ihn hält, sieht fast die ganze Karte.'], howT: ['Steht der Gegner zwei Minuten allein dort, verlierst du ihn.', 'Halte den Bereich zwei Minuten allein, dann gehört er dir.'],
    mine: 'Gehört dir', foe: 'Gehört dem Gegner', free: 'Neutral', oil: ['Dein Öl', 'Öl des Gegners', 'Öl für den Halter'], sight: 'Deckt auf', see: ['Du siehst jeden Gegner im Umkreis, auch hinter Häusern.', 'Der Gegner sieht deine Einheiten im Umkreis, auch hinter Häusern.', 'Wer ihn hält, sieht Gegner im Umkreis, auch hinter Häusern.'],
    pump: ['Die Tankstelle liefert dir Öl, solange du sie hältst.', 'Die Tankstelle liefert dem Gegner Öl.', 'Wer die Tankstelle hält, bekommt Öl.'], how: ['Steht der Gegner allein dort, verlierst du sie an ihn.', 'Stell dich allein dorthin, dann gehört sie dir. Mit mehr Einheiten geht es schneller.'], howM: ['Steht der Gegner allein dort, verlierst du ihn.', 'Stell dich allein dorthin, dann gehört er dir. Mit mehr Einheiten geht es schneller.'],
    take: 'Einnehmen mit einer Einheit', taking: ['Du nimmst ein', 'Der Gegner nimmt ein'], both: 'Umkämpft', back: 'Hol sie dir zurück.', backM: 'Hol ihn dir zurück.', foeHas: { fuel: ['Gegner hält die Tankstelle', 'Nimm sie ihm ab.'], mast: ['Gegner hält den Funkmast', 'Nimm ihn ihm ab.'], tower: ['Gegner hält den Großen Funkturm', 'Nimm ihn ihm ab.'] }, s: 'Öl/s',
  },
  en: {
    fuel: ['Filling station', 'Being taken: filling station', 'Filling station lost', 'Filling station taken'], mast: ['Radio mast', 'Being taken: radio mast', 'Radio mast lost', 'Radio mast taken'], tower: ['Great radio tower', 'Being taken: great radio tower', 'Great radio tower lost', 'Great radio tower taken'],
    whole: `about ${Math.round(POST.towerShare * 100)} % of the map`, takeT: 'Taking it, alone in the area', seeT: ['You see almost the whole map, only in front of the enemy base fog remains.', 'The enemy sees almost the whole map.', 'Whoever holds it sees almost the whole map.'], howT: ['If the enemy stands there alone for two minutes, you lose it.', 'Hold the area alone for two minutes and it is yours.'],
    mine: 'Yours', foe: "The enemy's", free: 'Neutral', oil: ['Your oil', "The enemy's oil", 'Oil for the holder'], sight: 'Uncovers', see: ['You see every enemy around it, behind houses too.', 'The enemy sees your units around it, behind houses too.', 'Whoever holds it sees enemies around it, behind houses too.'],
    pump: ['The filling station gives you oil as long as you hold it.', 'The filling station gives the enemy oil.', 'Whoever holds the filling station gets oil.'], how: ['If the enemy stands there alone, you lose it.', 'Stand there alone and it is yours. More units take it faster.'], howM: ['If the enemy stands there alone, you lose it.', 'Stand there alone and it is yours. More units take it faster.'],
    take: 'Taking it with one unit', taking: ['You are taking it', 'The enemy is taking it'], both: 'Contested', back: 'Take it back.', backM: 'Take it back.', foeHas: { fuel: ['Enemy holds the filling station', 'Take it from them.'], mast: ['Enemy holds the radio mast', 'Take it from them.'], tower: ['Enemy holds the great radio tower', 'Take it from them.'] }, s: 'oil/s',
  },
};
const words = (lang) => T[lang === 'de' ? 'de' : 'en'];
export const postName = (kind, lang) => BOONS[kind] ? boonTitle(kind, lang) : words(lang)[kind][0];

/** What such a place gives its holder, as [what, number] like boonRow (boons.js): for the list of a map in the map choice. */
export const postGift = (kind, lang) => { const t = words(lang); return kind === 'tower' ? [t.sight, t.whole] : kind === 'mast' ? [t.sight, metres(POST.sight, lang)] : [t.oil[2], `+${POST.oil} ${t.s}`]; };

/** What a badge shows. Pure, for the tests. */
export const badgeOf = (z) => ({ owner: z.own, take: !z.both && z.take >= 0 && z.p > 0 ? { side: z.take, part: Math.min(1, z.p) } : null, both: z.both });

/** The sheet of the info window (unit-stats.js) for post z, told from the side of the player. */
export function postInfo(z, me, lang) {
  const t = words(lang), i = z.own === me ? 0 : z.own < 0 ? 2 : 1, m = z.kind === 'mast', tw = z.kind === 'tower', num = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), row = (k, v) => `<div class="ct-row"><span>${k}</span><b>${v}</b></div>`;
  const rows = [tw ? row(t.sight, t.whole) : m ? row(t.sight, metres(POST.sight, lang)) : row(t.oil[i], `+${POST.oil} ${t.s}`), row(tw ? t.takeT : t.take, `${tw ? POST.towerSecs : m ? POST.mastSecs : POST.secs} s`)];
  if (z.both) rows.push(row(t.both, '!')); else if (z.take >= 0 && z.p > 0) rows.push(row(t.taking[z.take === me ? 0 : 1], `${Math.floor(z.p * 100)} %`));
  return { card: 'sit', title: t[z.kind][0], lang, sheet: `<div class="mi-pic mi-post">${postIcon(z.kind)}</div><div class="mi-who ${['mi-me', 'mi-foe', 'mi-free'][i]}">${[t.mine, t.foe, t.free][i]}</div><p class="mi-p">${(tw ? t.seeT : m ? t.see : t.pump)[i]} ${(tw ? t.howT : m ? t.howM : t.how)[i ? 1 : 0]}</p>${rows.join('')}` };
}
/** The words of a warning (alerts.js): a = { kind, what: 'hit' | 'taken', own, free }. free: the enemy took one in front of our base that was nobody's. */
export const postAlert = (a, lang) => { const t = words(lang), q = t[a.kind]; if (a.free) return t.foeHas[a.kind]; return a.own ? [q[a.what === 'hit' ? 1 : 2], a.what === 'hit' ? '' : a.kind === 'mast' || a.kind === 'tower' ? t.backM : t.back] : [q[3], '']; };
/** What changed at the posts since the last look: [{ kind, what, own, x, y }]. mem: an object kept by the caller. */
export function postNews(mem, b, me, again) {
  const now = b.posts ?? [], was = mem.posts, out = []; mem.hit ??= {};
  if (was?.length === now.length) now.forEach((z, i) => {
    if (z.own !== was[i] && was[i] < 0 && z.own !== me) { if (z.home === me || z.kind === 'tower') out.push({ kind: z.kind, what: 'taken', own: true, free: true, x: z.x, y: z.y }); } // the one in front of his own base: no news; the great radio tower always: the enemy sees everything now
    else if (z.own !== was[i]) out.push({ kind: z.kind, what: 'taken', own: z.own !== me, x: z.x, y: z.y });
    else if (z.own === me && z.take === 1 - me && z.p > 0 && !(b.tick - mem.hit[i] < again)) { mem.hit[i] = b.tick; out.push({ kind: z.kind, what: 'hit', own: true, x: z.x, y: z.y }); }
  });
  mem.posts = now.map((z) => z.own);
  return out;
}

// ---- the bonus houses (boons.js, plaza.js h.bon, Bene 30.12.2026): the same slim wheel over the house, and what happens there ----
const HT = {
  de: { say: { m: ['Hol ihn dir zurück.', 'Nimm ihn ihm ab.'], f: ['Hol sie dir zurück.', 'Nimm sie ihm ab.'], n: ['Hol es dir zurück.', 'Nimm es ihm ab.'] }, hit: (n) => `${n} wird angegriffen`, lost: (n) => `${n} verloren`, foe: (n) => `Gegner hat erobert: ${n}`, won: (n) => `${n} erobert`, back: (n) => `${n} zurückerobert` },
  en: { say: { m: ['Take it back.', 'Take it from them.'], f: ['Take it back.', 'Take it from them.'], n: ['Take it back.', 'Take it from them.'] }, hit: (n) => `${n} under attack`, lost: (n) => `${n} lost`, foe: (n) => `Enemy captured: ${n}`, won: (n) => `${n} captured`, back: (n) => `${n} recaptured` },
};
/** The bonus houses in the shape of a post, for the wheel: { kind, k, x, y, own, take, p, both, hp, dead }. */
export const bonusMarks = (b) => (b?.hz?.bon ?? []).flatMap((kind, k) => { if (!kind) return []; const h = b.hz, c = b.city[h.ids[k]]; return [{ kind, k, x: c.x, y: c.y, own: h.own[k], take: h.ct[k], p: h.cs[k] / takeSecs(b, k), both: !!h.cm?.[k], hp: c.hp, dead: !!c.dead, top: houseTop(c), ...(c.boon && !BOONS[kind].pick ? { ost: 1 } : {}) }]; });
/** What changed at them since the last look: what = hit (ours is shot at or being taken), lost, foe (the enemy took a free one), won, back (ours again). own: bad news. */
export function bonusNews(mem, b, me, again) {
  const now = bonusMarks(b), was = mem.bon, out = []; mem.bonHit ??= {}; mem.bonHad ??= {};
  if (was?.length === now.length) now.forEach((z, i) => {
    const o = was[i], say = (what, own) => out.push({ kind: z.kind, what, own, x: z.x, y: z.y, ...(z.ost ? { pic: boonPic(z.kind, true) } : {}) });
    if (BOONS[z.kind].small) return; // garages and the like: the wheel is enough
    if (z.own !== o.own) {
      delete mem.bonHit[i];
      if (z.own === me) say(mem.bonHad[i] ? 'back' : 'won', false); else if (o.own === me) { mem.bonHad[i] = true; say('lost', true); } else if (z.own >= 0) say('foe', true);
    } else if (z.own === me && ((z.take === 1 - me && z.p > 0) || z.hp < o.hp - 0.01) && !(b.tick - mem.bonHit[i] < again)) { mem.bonHit[i] = b.tick; say('hit', true); }
  });
  mem.bon = now;
  return out;
}
/** The words of such a warning, or null when it is about something else. */
export function bonusAlert(a, lang) { const t = HT[lang === 'de' ? 'de' : 'en'], q = BOONS[a.kind]; if (!q) return null; const [back, take] = t.say[q.n], now = boonLine(a.kind, lang).replace(/^[^:]*: /, ''); return [t[a.what](boonTitle(a.kind, lang)), { hit: '', lost: back, foe: take, won: now, back: now }[a.what]]; }

export const FREE = '#d8d0bf'; // the colour of a post nobody holds
const R = 15.5, LEN = 2 * Math.PI * R; let root = null, mouse = null, spots = []; // mouse: where it is over the field, null over a panel
/** Does this place bring money itself (`cash` in boons.js; oil does not count, Bene 02.01.2027)? Then its badge has a $ in the analysis view. */
export const earns = (kind) => !!BOONS[kind]?.cash;
/** Every frame. cash: show the $ (analysis view). at(z): [x, y] on the screen or null; null instead of a list: hide all. */
export function postMarks(posts, { at, colors, lang, cash }) {
  if (!posts) { if (root) root.hidden = true; return; }
  if (!root) { root = document.createElement('div'); root.id = 'postmarks'; const hud = document.getElementById('hud'); if (hud?.parentNode === document.body) hud.before(root); else document.body.append(root); /* under the panels */ addEventListener('pointermove', (e) => { mouse = e.target?.tagName === 'CANVAS' || e.target?.id === 'hud' ? [e.clientX, e.clientY] : null; }); }
  root.hidden = false; root.classList.toggle('po-an', !!cash);
  // the place sits on a bare wrapper, the colours on the badge inside: moving an element that carries its own custom properties makes the browser work out its whole inside again, every frame while the table shakes
  while (root.children.length < posts.length) { const w = document.createElement('div'), e = document.createElement('div'); w.className = 'pow'; e.className = 'po'; e.setAttribute('role', 'img'); w.append(e); root.append(w); }
  for (let i = posts.length; i < root.children.length; i++) root.children[i].hidden = true; // a house that fell or another map: a badge too many would stay where it last was on the screen
  spots.length = posts.length;
  const where = posts.map(at); // first every place is asked, then every badge is moved: asking between two moves makes the browser lay the page out again each time
  posts.forEach((z, i) => {
    const w = root.children[i], e = w.firstChild, p = where[i], m = badgeOf(z); if (w.hidden !== !p) w.hidden = !p; spots[i] = z.k === undefined ? p : null /* a house: the mouse is over the house itself */; if (!p) return;
    const tf = `translate(${Math.round(p[0])}px,${Math.round(p[1])}px) translate(-50%,-100%)`; if (w._tf !== tf) w.style.transform = w._tf = tf;
    if (e.dataset.kind !== z.kind) { e.dataset.kind = z.kind; e.classList.toggle('po-cash', earns(z.kind)); e.innerHTML = `${postIcon(z.kind)}<svg class="po-r" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${R}" stroke-dasharray="${LEN}"/></svg>`; }
    const key = [m.owner, m.both, m.take?.side, m.take && Math.floor(m.take.part * 100), colors, lang].join(); if (e.dataset.k === key) return;
    e.dataset.k = key; e.classList.toggle('po-both', m.both); e.style.setProperty('--c', colors[m.owner] ?? FREE); e.style.setProperty('--t', m.take ? colors[m.take.side] : 'transparent'); e.setAttribute('aria-label', postName(z.kind, lang));
    e.lastChild.firstChild.style.strokeDashoffset = LEN * (1 - (m.take?.part ?? 0));
  });
}
/** Number of the post whose badge the mouse is over, or -1. */
export const postHover = () => (root && !root.hidden && mouse ? spots.findIndex((p) => p && Math.hypot(mouse[0] - p[0], mouse[1] - p[1] + 18) < 20) : -1); // the badge lets every click and the wheel through to the field
