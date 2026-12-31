// map-community.js - the community maps in the map choice (Bene 31.12.2026): search by the name of the map or of its creator, and a
// window for one map with a picture from above, its numbers and the rating. start.js owns the window, this file fills it.
import { ASSETS, footOf } from './map-assets.js';
import { cleanMap } from './map-data.js';
import { CELL, cellOf } from './map-town.js';
import { roadPath } from './road-line.js';
import { metres } from './metres.js';

const T = {
  de: { find: 'Karte oder Ersteller suchen', none: 'Nichts gefunden.', by: (n) => `von ${n}`, anon: 'unbekannt', who: 'Ersteller', size: 'Größe', plays: 'Gespielt', houses: 'Häuser', units: 'Einheiten', date: 'Veröffentlicht',
    rate: 'Bewertung', votes: (n) => (n === 1 ? '1 Stimme' : `${n} Stimmen`), noVotes: 'Noch keine Bewertung', star: (n) => `${n} von 5 Sternen`, login: 'Zum Bewerten anmelden', go: 'Diese Karte spielen', err: 'Die Karte konnte nicht geladen werden.', rateErr: 'Die Bewertung wurde nicht gespeichert.' },
  en: { find: 'Search map or creator', none: 'Nothing found.', by: (n) => `by ${n}`, anon: 'unknown', who: 'Creator', size: 'Size', plays: 'Played', houses: 'Buildings', units: 'Units', date: 'Published',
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

/** Fills the list under "Community maps": the search field and one button per map (data-cm). */
export function communityList(list, maps, { lang, query = '', onQuery }) {
  const t = text(lang);
  list.innerHTML = `<input type="search" class="mc-find" maxlength="40" autocomplete="off" placeholder="${t.find}" aria-label="${t.find}" value="${esc(query)}"><div class="mc-hits"></div>`;
  const find = list.querySelector('.mc-find'), hits = list.querySelector('.mc-hits');
  const show = () => {
    const found = searchMaps(maps, find.value);
    hits.innerHTML = found.length ? found.map((m) => `<button type="button" class="st-c" data-cm="${m.id}"><span class="st-n">${esc(m.name)}</span><span class="st-d">${[m.by ? esc(t.by(m.by)) : '', average(m, lang) ? `★ ${average(m, lang)}` : ''].filter(Boolean).join(' · ')}</span></button>`).join('') : `<p>${t.none}</p>`;
  };
  find.addEventListener('input', () => { onQuery?.(find.value); show(); });
  find.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); }); // typing must not reach the keys of the game
  show();
}

const GROUND = { plaza: '#a3906f', water: '#3a6b7c', road: '#4b453e', bridge: '#8a6a42' };
/** A picture of the map from above, on a canvas of the given width. */
export function drawMap(canvas, map, width = 560) {
  const k = Math.min(width / map.w, 320 / map.h);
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

/** Fills the window of one map. info: its entry of the list; signedIn: only an account can rate. */
export async function mapDetail(host, info, { lang, signedIn }) {
  const t = text(lang), num = (n) => Number(n || 0).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
  host.innerHTML = `<p class="mc-wait" role="status">…</p>`;
  let found, map;
  try {
    const r = await fetch(`/api/maps/${info.id}`);
    if (!r.ok) throw new Error(r.status);
    found = await r.json(); map = cleanMap(found.map); // made by another player: only what the editor knows is drawn
  } catch (e) { host.innerHTML = `<p role="alert">${t.err}</p>`; return; }
  if (!host.isConnected) return;
  const row = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  const houses = map.items.filter((i) => ASSETS[i.a].col === 'house').length;
  host.innerHTML = `<canvas class="mc-pic" aria-hidden="true"></canvas>
    <dl class="mc-stats">${row(t.who, esc(found.by || t.anon))}${row(t.size, `${metres(map.w, lang, true)} × ${metres(map.h, lang)}`)}${row(t.plays, `${num(found.plays)}×`)}${row(t.houses, num(houses))}${row(t.units, num(map.units.length))}${row(t.date, new Date(found.at).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-US'))}</dl>
    <div class="mc-rate" role="group" aria-label="${t.rate}"><span class="mc-stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-label="${t.star(n)}"${signedIn ? '' : ' disabled'}>★</button>`).join('')}</span><span class="mc-avg" aria-live="polite"></span></div>
    ${signedIn ? '' : `<p class="mc-note">${t.login}</p>`}
    <button type="button" class="st-c mc-go" data-map="c:${info.id}" data-label="${esc(found.name)}"><span class="st-n">${t.go}</span></button>`;
  drawMap(host.querySelector('.mc-pic'), map);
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
  host.querySelector('.mc-go').focus();
}
