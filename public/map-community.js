// map-community.js - the community maps in the map choice (Bene 31.12.2026): search by the name of the map or of its creator, and a
// window for one map with a picture from above, its numbers and the rating. start.js owns the window, this file fills it.
import { ASSETS, footOf } from './map-assets.js';
import { cleanMap } from './map-data.js';
import { CELL, cellOf } from './map-town.js';
import { roadPath } from './road-line.js';
import { POST } from './outpost.js';
import { km2 } from './metres.js';
import { mapTop, loadMap, VOSTOK, mapOf } from './maps/list.js';
import { createRt } from './rt.js';
import { goalOf, HOUSE } from './houses.js';
import { boonRow } from './boons.js';
import { postGift, postIcon, postName } from './post-mark.js';
import { mapArt } from './map-loading.js';

const T = {
  de: { find: 'Karte oder Ersteller suchen', none: 'Nichts gefunden.', by: (n) => `von ${n}`, anon: 'unbekannt', who: 'Ersteller', size: 'Größe', plays: 'Gespielt', houses: 'Häuser', units: 'Einheiten', date: 'Veröffentlicht', goal: 'Punkte zum Sieg', give: 'Bonus', worth: `Punkte je Haus, alle ${HOUSE.every} s`, short: { bazaar: (v) => `${v} Preise`, shop: (v) => `${v} Preise`, factory: (v) => `${v} Fahrzeuge`, school: (v) => `${v} XP`, citadel: (v) => `${v} je Haus`, tower: () => `${Math.round(POST.towerShare * 100)} % Sicht`, mast: (v) => `${v} Sicht` }, every: (n) => (n === 1 ? '1 Punkt' : `${n} Punkte`) + ` je ${HOUSE.every} s`, kinds: ['Kleine Häuser', 'Große Häuser', 'Industrie'],
    rate: 'Bewertung', votes: (n) => (n === 1 ? '1 Stimme' : `${n} Stimmen`), noVotes: 'Noch keine Bewertung', star: (n) => `${n} von 5 Sternen`, login: 'Zum Bewerten anmelden', go: 'Diese Karte spielen', err: 'Die Karte konnte nicht geladen werden.', rateErr: 'Die Bewertung wurde nicht gespeichert.' },
  en: { find: 'Search map or creator', none: 'Nothing found.', by: (n) => `by ${n}`, anon: 'unknown', who: 'Creator', size: 'Size', plays: 'Played', houses: 'Buildings', units: 'Units', date: 'Published', goal: 'Points to win', give: 'Bonus', worth: `Points per building, every ${HOUSE.every} s`, short: { bazaar: (v) => `${v} prices`, shop: (v) => `${v} prices`, factory: (v) => `${v} vehicles`, school: (v) => `${v} XP`, citadel: (v) => `${v} per house`, tower: () => `${Math.round(POST.towerShare * 100)} % sight`, mast: (v) => `${v} sight` }, every: (n) => (n === 1 ? '1 point' : `${n} points`) + ` per ${HOUSE.every} s`, kinds: ['Small buildings', 'Large buildings', 'Industry'],
    rate: 'Rating', votes: (n) => (n === 1 ? '1 vote' : `${n} votes`), noVotes: 'No ratings yet', star: (n) => `${n} of 5 stars`, login: 'Sign in to rate', go: 'Play this map', err: 'The map could not be loaded.', rateErr: 'The rating was not saved.' },
};
const text = (lang) => T[lang] ?? T.en;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The maps whose name or creator holds the words searched for. */
export function searchMaps(maps, query) {
  const q = String(query ?? '').trim().toLocaleLowerCase();
  return q ? maps.filter((m) => `${m.name}`.toLocaleLowerCase().includes(q) || `${m.by ?? ''}`.toLocaleLowerCase().includes(q)) : maps;
}
/** The average rating as the player reads it ('4,3'), or '' while nobody has rated. */
export const average = (m, lang) => (m.votes > 0 ? (m.stars / m.votes).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }) : '');

const bodies = new Map(); // the maps fetched so far: the small pictures of the list and the window of a map share them
/** One map of the community with its numbers; `map` holds only what the editor knows (it was made by another player). */
async function bodyOf(id, fresh = false) {
  if (fresh || !bodies.has(id)) bodies.set(id, fetch(`/api/maps/${id}`).then(async (r) => { if (!r.ok) throw new Error(r.status); const found = await r.json(); return { found, map: cleanMap(found.map) }; }));
  try { return await bodies.get(id); } catch (e) { bodies.delete(id); throw e; }
}
/** Draws the small pictures of the list as they come into view, one after the other: a map is up to half a megabyte. */
function thumbs(root) {
  if (typeof IntersectionObserver === 'undefined') return { of() {} };
  const todo = []; let busy = false;
  const work = async () => { if (busy) return; busy = true; while (todo.length) { const c = todo.shift(); if (!c.isConnected) continue; try { drawMap(c, (await bodyOf(c.dataset.pic)).map, 240); c.classList.add('on'); } catch { /* the place stays empty */ } } busy = false; };
  const eye = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { eye.unobserve(e.target); todo.push(e.target); } work(); }, { root });
  return { of(host) { eye.disconnect(); todo.length = 0; host.querySelectorAll('canvas[data-pic]').forEach((c) => eye.observe(c)); } };
}

/** Fills the list under "Community maps": the search field and one button per map (data-pick). shown: the map in the window beside the list. */
export function communityList(list, maps, { lang, query = '', onQuery, shown }) {
  const t = text(lang);
  list.innerHTML = `<input type="search" class="mc-find" maxlength="40" autocomplete="off" placeholder="${t.find}" aria-label="${t.find}" value="${esc(query)}"><div class="mc-hits"></div>`;
  const find = list.querySelector('.mc-find'), hits = list.querySelector('.mc-hits'), pics = thumbs(list);
  const show = () => {
    const found = searchMaps(maps, find.value);
    hits.innerHTML = found.length ? found.map((m) => `<button type="button" class="st-c" data-cm="${m.id}" data-pick="c:${m.id}" aria-pressed="${shown?.() === `c:${m.id}`}">${`c:${m.id}` === VOSTOK ? `<img class="mc-th on" src="${mapArt(VOSTOK)}" alt="" width="132" height="74">` : `<canvas class="mc-th" data-pic="${m.id}" width="2" height="1" aria-hidden="true"></canvas>`}<span class="st-n">${esc(m.name)}</span><span class="st-d">${[m.by ? esc(t.by(m.by)) : '', average(m, lang) ? `★ ${average(m, lang)}` : ''].filter(Boolean).join(' · ')}</span></button>`).join('') : `<p>${t.none}</p>`;
    pics.of(hits);
  };
  find.addEventListener('input', () => { onQuery?.(find.value); show(); });
  find.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); }); // typing must not reach the keys of the game
  show();
}

const GROUND = { plaza: '#a3906f', water: '#3a6b7c', road: '#4b453e', bridge: '#8a6a42' };
/** A picture of the map from above, on a canvas of the given width. */
export function drawMap(canvas, map, width = 560, height = 320) {
  const k = Math.min(width / map.w, height / map.h);
  canvas.width = Math.round(map.w * k); canvas.height = Math.round(map.h * k);
  const g = canvas.getContext('2d');
  if (!g) return;
  g.fillStyle = '#8b7250'; g.fillRect(0, 0, canvas.width, canvas.height);
  for (const layer of ['plaza', 'water', 'road', 'bridge']) for (const [key, kind] of Object.entries(map.layers[layer] ?? {})) {
    const [c, r] = cellOf(+key);
    g.fillStyle = kind === 'lawn' ? '#6f8148' : GROUND[layer];
    g.fillRect(c * CELL * k, r * CELL * k, CELL * k + 0.6, CELL * k + 0.6);
  }
  g.strokeStyle = GROUND.road; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const q of map.roads ?? []) {
    g.lineWidth = Math.max(1.5, q.n * CELL * k);
    g.beginPath(); roadPath(q.p, 50).forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.stroke();
  }
  for (const i of map.items) {
    const a = ASSETS[i.a], [hw, hh] = footOf(a, 0);
    g.save(); g.translate(i.x * k, i.y * k); g.rotate((i.r * Math.PI) / 180);
    g.fillStyle = a.col === 'house' ? '#dcc9a0' : a.g === 'plant' ? '#57743a' : i.team === 1 ? '#c8665a' : i.team === 0 ? '#5b8fce' : '#6b6152';
    g.fillRect(-hw * k, -hh * k, Math.max(1, hw * 2 * k), Math.max(1, hh * 2 * k));
    g.restore();
  }
  for (const u of map.units) { g.fillStyle = u.team ? '#ff5f52' : '#4f9dff'; g.beginPath(); g.arc(u.x * k, u.y * k, 2.5, 0, Math.PI * 2); g.fill(); }
}

const numbers = (rows) => `<dl class="mc-stats">${rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
const playKey = (t, id, label) => `<div class="mc-foot"><button type="button" class="st-c mc-go" data-map="${id}"${label ? ` data-label="${esc(label)}"` : ''}><span class="st-n">${t.go}</span></button></div>`;
/** One place with a bonus: its sign, what it gives, its name. The whole sentence is in the tooltip and for a screen reader. gift: [what, number] (boons.js, post-mark.js). */
const box = (key, name, n, [what, value], t) => `<li title="${name}: ${what} ${value}"><i>${postIcon(key)}</i><em>${t.short[key]?.(value) ?? value}</em><b>${n > 1 ? `${n} × ` : ''}${name}</b></li>`;
const HOUSE_SIGN = ['M4 12l8-7 8 7v8h-5v-5H9v5H4z', 'M5 3h14v18h-5v-4h-4v4H5zm3 3v2h2V6zm6 0v2h2V6zM8 11v2h2v-2zm6 0v2h2v-2z', 'M3 21V10l5 3v-3l5 3v-3l3 2V3h3l1 9v9z'];
/** What a match on this map is about, read from the rules themselves (rt.js): the points to win, the houses by what they pay, the places with a bonus. map: undefined for the standard map. */
export function mapFacts(map) {
  const b = createRt(1, { probe: true, alt: true, factions: ['aegis', 'krasny'], ...(map ? { map } : {}) }), bon = b.hz?.bon ?? [], pays = {}, gives = {};
  (b.hz?.val ?? []).forEach((v, i) => { if (bon[i]) gives[bon[i]] = (gives[bon[i]] ?? 0) + 1; if (v > 0) pays[v] = (pays[v] ?? 0) + 1; });
  const posts = {}; for (const z of b.posts ?? []) posts[z.kind] = (posts[z.kind] ?? 0) + 1;
  return { w: b.w, h: b.ch, goal: goalOf(b), houses: b.hz?.mem.length ?? 0, pays, gives, posts };
}
/** Under the picture: a tile for each place with a bonus, then one line of houses by what they pay. Few words (Bene 01.01.2027): the sign says what it is, the number what it gives. */
function boxes(f, t, lang) {
  const list = (title, rows, cls) => (rows.length ? `<h3>${title}</h3><ul class="${cls}">${rows.join('')}</ul>` : '');
  return list(t.give, [...Object.entries(f.posts).map(([k, n]) => box(k, postName(k, lang), n, postGift(k, lang), t)), ...Object.entries(f.gives).map(([k, n]) => box(k, postName(k, lang), n, boonRow(k, lang), t))], 'mc-gifts')
    + list(t.worth, Object.entries(f.pays).map(([v, n]) => `<li title="${n} ${t.kinds[v - 1] ?? t.houses}: ${t.every(+v)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${HOUSE_SIGN[v - 1] ?? HOUSE_SIGN[0]}"/></svg><b>${n}</b><em>+${v}</em></li>`), 'mc-pays');
}
/** Fills the window of an official map: its picture from above, its numbers and its buildings. */
export async function officialDetail(host, id, { lang, label = '' }) {
  const t = text(lang);
  host.innerHTML = `<img class="mc-pic mc-top" src="${mapTop(id)}" alt="" width="960" height="480"><dl class="mc-stats"></dl><div class="mc-more"></div>${playKey(t, id, label)}`;
  try {
    const f = mapFacts(id ? await loadMap(id) : undefined), num = (n) => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
    if (!host.isConnected) return;
    host.querySelector('.mc-stats').outerHTML = numbers([[t.size, km2(f.w, f.h, lang)], [t.houses, num(f.houses)], [t.goal, num(f.goal)]]);
    host.querySelector('.mc-more').innerHTML = boxes(f, t, lang);
  } catch { /* the picture and the button are enough */ }
}

/** Fills the window of one map. info: its entry of the list; signedIn: only an account can rate. */
export async function mapDetail(host, info, { lang, signedIn }) {
  const t = text(lang), num = (n) => Number(n || 0).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
  host.innerHTML = `<p class="mc-wait" role="status">…</p>`;
  let found, map;
  try {
    ({ found, map } = await bodyOf(info.id, true)); // fresh: its numbers change
  } catch (e) { host.innerHTML = `<p role="alert">${t.err}</p>`; return; }
  if (!host.isConnected) return;
  let f = null; try { f = mapFacts(mapOf(`c:${info.id}`) ?? map); } catch (e) { /* a map the rules cannot take: the numbers of the list are enough */ }
  const photo = `c:${info.id}` === VOSTOK; // it comes with the game and has a real picture from above
  host.innerHTML = `${photo ? `<img class="mc-pic mc-top" src="${mapTop(VOSTOK)}" alt="" width="960" height="480">` : '<canvas class="mc-pic" aria-hidden="true"></canvas>'}
    ${numbers([[t.who, esc(found.by || t.anon)], [t.size, km2(map.w, map.h, lang)], [t.plays, `${num(found.plays)}×`], [t.houses, num(f ? f.houses : map.items.filter((i) => ASSETS[i.a].col === 'house').length)], ...(f ? [[t.goal, num(f.goal)]] : []), ...(map.units.length ? [[t.units, num(map.units.length)]] : []), [t.date, new Date(found.at).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-US')]])}
    <div class="mc-more">${f ? boxes(f, t, lang) : ''}</div>
    <div class="mc-rate" role="group" aria-label="${t.rate}"><span class="mc-stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-label="${t.star(n)}"${signedIn ? '' : ' disabled'}>★</button>`).join('')}</span><span class="mc-avg" aria-live="polite"></span></div>
    ${signedIn ? '' : `<p class="mc-note">${t.login}</p>`}
    ${playKey(t, `c:${info.id}`, found.name)}`;
  if (!photo) drawMap(host.querySelector('.mc-pic'), map, 1100, 620);
  let mine = found.mine || 0;
  const paint = () => {
    const lit = mine || (found.votes ? Math.round(found.stars / found.votes) : 0);
    for (const b of host.querySelectorAll('[data-star]')) { b.classList.toggle('on', +b.dataset.star <= lit); b.classList.toggle('mine', mine > 0); b.setAttribute('aria-pressed', String(+b.dataset.star === mine)); }
    host.querySelector('.mc-avg').textContent = found.votes ? `Ø ${average(found, lang)} · ${t.votes(found.votes)}` : t.noVotes;
  };
  paint();
  host.querySelector('.mc-stars').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-star]');
    if (!b || b.disabled) return;
    try {
      const r = await fetch(`/api/maps/${info.id}/rate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stars: +b.dataset.star }) });
      if (!r.ok) throw new Error(r.status);
      const now = await r.json();
      found.stars = now.stars; found.votes = now.votes; mine = now.mine; paint();
    } catch (err) { host.querySelector('.mc-avg').textContent = t.rateErr; }
  });
}
