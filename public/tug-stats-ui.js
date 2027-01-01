// tug-stats-ui.js - "Tauziehen" from the main menu: the season of the month and the numbers of all time of the signed-in player (/api/tug/season, /api/tug/me).
// Also the frame of the full screen pages (openPage), used by tug-ghost-ui.js. Styles: tug-meta.css.
const W = {
  de: { title: 'Statistik Tauziehen', close: '✕ Schließen', wait: 'Wird geladen …', err: 'Konnte nicht geladen werden.', signed: 'Melde dich an, um deine Statistik zu sehen.',
    season: (m, d) => `Saison ${m} · noch ${d} ${d === 1 ? 'Tag' : 'Tage'}`, points: 'deine Wertung', pts: 'Punkte', place: 'Platz', of: (n) => `von ${n} Spielern`, noPlace: 'noch kein Platz', games: 'Spiele', wins: 'Siege', losses: 'Niederlagen',
    note: 'Jeden Monat rücken alle wieder näher zusammen.', all: 'Alle Zeiten', rate: 'Siegquote', streak: 'Serie gerade', best: 'beste Serie', time: 'Spielzeit', longest: 'längste Partie', kills: 'Gegner besiegt', bought: 'Einheiten bestellt', combo: 'längste Abschussserie', crates: 'Kisten erobert', winN: (n) => (n === 1 ? 'Sieg' : 'Siege'), hour: (n) => (n === 1 ? 'Stunde' : 'Stunden'), min: (n) => (n === 1 ? 'Minute' : 'Minuten') },
  en: { title: 'Tug of war statistics', close: '✕ Close', wait: 'Loading …', err: 'Could not be loaded.', signed: 'Sign in to see your statistics.',
    season: (m, d) => `Season ${m} · ${d} ${d === 1 ? 'day' : 'days'} left`, points: 'your rating', pts: 'points', place: 'Place', of: (n) => `of ${n} players`, noPlace: 'no place yet', games: 'matches', wins: 'wins', losses: 'losses',
    note: 'Every month everybody moves closer together again.', all: 'All time', rate: 'win rate', streak: 'current streak', best: 'best streak', time: 'time played', longest: 'longest match', kills: 'enemies defeated', bought: 'units ordered', combo: 'longest kill streak', crates: 'crates taken', winN: (n) => (n === 1 ? 'win' : 'wins'), hour: (n) => (n === 1 ? 'hour' : 'hours'), min: (n) => (n === 1 ? 'minute' : 'minutes') },
};

export const esc = (x) => String(x).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** A JSON answer of the server; throws with .status on anything but 2xx. */
export async function api(path, init) {
  const r = await fetch(path, { cache: 'no-store', ...init });
  if (!r.ok) throw Object.assign(new Error(path), { status: r.status });
  return r.status === 204 ? null : r.json();
}

/** A page over the menu: a close button, a title and a body to fill. Escape closes. */
export function openPage(title, closeLabel, onClose) {
  const el = document.createElement('div'); el.className = 'tm-page'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="tm-wrap"><header><button type="button" class="tm-b" data-close>${closeLabel}</button><h2>${title}</h2></header><div class="tm-body" aria-live="polite"></div></div>`;
  const before = document.activeElement;
  const close = () => { el.remove(); onClose?.(); before?.focus?.(); };
  el.querySelector('[data-close]').addEventListener('click', close);
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  document.body.append(el);
  el.querySelector('[data-close]').focus();
  return { el, body: el.querySelector('.tm-body'), close };
}

/** "11 Stunden", "9 Minuten" */
export function span(secs, l) {
  const t = W[l], m = Math.round(secs / 60);
  if (m >= 90) return `${Math.round(m / 60)} ${t.hour(Math.round(m / 60))}`;
  return `${m} ${t.min(m)}`;
}
/** Days of the running month left, today included (the season is the calendar month in UTC). */
export const daysLeft = (now) => { const d = new Date(now); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate() - d.getUTCDate() + 1; };

export function statsHtml(season, me, l, now = Date.now()) {
  const t = W[l], n = (v) => v.toLocaleString(l);
  const month = new Date(`${season.season}-01T12:00:00Z`).toLocaleDateString(l, { month: 'long', timeZone: 'UTC' });
  const tile = (v, label, cls = '') => `<div class="tm-tile ${cls}"><b>${esc(v)}</b><small>${esc(label)}</small></div>`;
  const s = season.me;
  return `<div class="tm-cols"><section class="tm-panel"><h3>${esc(t.season(month, daysLeft(now)))}</h3><div class="tm-grid tm-two">${tile(`${n(s.rating)} ${t.pts}`, t.points)}${s.place === null ? tile('–', t.noPlace) : tile(`${t.place} ${s.place}`, t.of(season.total))}</div>`
    + `<div class="tm-grid">${tile(n(s.games), t.games)}${tile(n(s.wins), t.wins, 'tm-win')}${tile(n(s.losses), t.losses, 'tm-loss')}</div><p>${t.note}</p></section>`
    + `<section class="tm-panel"><h3>${t.all}</h3><div class="tm-grid">${tile(n(me.games), t.games)}${tile(n(me.wins), t.wins, 'tm-win')}${tile(n(me.losses), t.losses, 'tm-loss')}`
    + tile(me.games ? `${Math.round((100 * me.wins) / me.games)} %` : '–', t.rate) + tile(`${me.streak} ${t.winN(me.streak)}`, t.streak) + tile(`${me.bestStreak} ${t.winN(me.bestStreak)}`, t.best)
    + tile(span(me.secs, l), t.time) + tile(n(me.kills), t.kills) + tile(span(me.longest, l), t.longest)
    + tile(n(me.bought), t.bought) + tile(n(me.bestCombo), t.combo) + tile(n(me.crates), t.crates) + '</div></section></div>';
}

export async function openTugStats({ lang }) {
  const l = lang === 'de' ? 'de' : 'en', t = W[l], page = openPage(t.title, t.close);
  page.el.classList.add('tm-stats');
  page.body.textContent = t.wait;
  try {
    const [season, me] = await Promise.all([api('/api/tug/season'), api('/api/tug/me')]);
    page.body.innerHTML = statsHtml(season, me, l);
  } catch (e) { page.body.innerHTML = `<p class="tm-empty">${e.status === 401 ? t.signed : t.err}</p>`; }
}
