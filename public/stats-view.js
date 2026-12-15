// stats-view.js - Statistikseiten im selben Stil: die grosse Seite im Hauptmenue (Konto, Summe aller Spiele, Gegner, Rangliste)
// und die kurze Seite am Ende eines Matches (beide Seiten nebeneinander). Nur Deutsch und Englisch.
// Die Zahlen kommen als flache Tabellen { 'g.dmg': n, 'b.ak': n, ... } (match-stats.js).
import { UNIT_CARDS, FORT_CARDS, CARD_ICON, cardName } from './rt-cards.js';
import { icon } from './tablet-icons.js';
import { wireHistory } from './stats-charts.js';

const T = {
  de: {
    stats: 'Statistik', close: 'Schließen', loading: 'Lade …', signedOut: 'Zum Ansehen der Statistik bitte anmelden.', failed: 'Statistik konnte nicht geladen werden.',
    overview: 'Überblick', games: 'Spiele', wins: 'Siege', losses: 'Niederlagen', rate: 'Siegquote', streak: 'Aktuelle Serie', best: 'Beste Serie', time: 'Spielzeit', vsBot: 'Gegen Bot', vsHuman: 'Gegen Menschen',
    units: 'Einheiten', most: 'Meistgespielt', ordered: 'bestellt', placed: 'erschienen', kills: 'Abschüsse', dmg: 'Schaden', lost: 'verloren', forts: 'Befestigungen', byUnit: 'Pro Einheit',
    econ: 'Wirtschaft', earned: 'Geld verdient', spent: 'Geld ausgegeben', workers: 'Arbeiter eingestellt', oilMade: 'Öl gefördert', oilSold: 'Öl verkauft', oilUsed: 'Öl verbraucht', strikes: 'Luftschläge', builds: 'Gebäude gebaut', unitsAll: 'Einheiten gespawnt',
    foes: 'Gegner', foe: 'Gegner', wl: 'Siege : Niederlagen', bots: 'Bot', noFoes: 'Noch keine Gegner.',
    fun: 'Rekorde und Kleinigkeiten', fav: 'Lieblingseinheit', topKiller: 'Meiste Abschüsse mit', bestDmg: 'Größter Schaden in einem Spiel', bestKills: 'Meiste Abschüsse in einem Spiel', bestIncome: 'Meiste Einnahmen in einem Spiel',
    fastest: 'Schnellster Sieg', longest: 'Längstes Spiel', kd: 'Abschüsse je verlorene Einheit', fodder: 'Meiste Verluste', none: 'noch nichts',
    board: 'Rangliste', player: 'Spieler', recent: 'Letzte Spiele', won: 'Sieg', lostG: 'Niederlage', you: 'Du', noGames: 'Noch keine gezählten Spiele.', vs: 'gegen', botN: { easy: 'Bot leicht', medium: 'Bot mittel', hard: 'Bot schwer', veryhard: 'Bot sehr schwer' },
    // end of a match
    victory: 'Sieg', defeat: 'Niederlage', over: 'Spiel beendet', duration: 'Dauer', again: 'Nochmal spielen', menu: 'Hauptmenü', replay: 'Replay ansehen', field: 'Spielfeld ansehen', mvp: 'Beste Einheit', placedUnits: 'Einheiten im Einsatz', you2: 'Du',
    hint: 'Alle Zahlen zählen nur für dieses Spiel.',
  },
  en: {
    stats: 'Statistics', close: 'Close', loading: 'Loading …', signedOut: 'Please sign in to see your statistics.', failed: 'Could not load the statistics.',
    overview: 'Overview', games: 'Games', wins: 'Wins', losses: 'Losses', rate: 'Win rate', streak: 'Current streak', best: 'Best streak', time: 'Time played', vsBot: 'Versus bot', vsHuman: 'Versus humans',
    units: 'Units', most: 'Most played', ordered: 'ordered', placed: 'came out', kills: 'Kills', dmg: 'Damage', lost: 'lost', forts: 'Emplacements', byUnit: 'Per unit',
    econ: 'Economy', earned: 'Money earned', spent: 'Money spent', workers: 'Workers hired', oilMade: 'Oil produced', oilSold: 'Oil sold', oilUsed: 'Oil burned', strikes: 'Air strikes', builds: 'Buildings built', unitsAll: 'Units spawned',
    foes: 'Opponents', foe: 'Opponent', wl: 'Wins : losses', bots: 'Bot', noFoes: 'No opponents yet.',
    fun: 'Records and trivia', fav: 'Favourite unit', topKiller: 'Most kills with', bestDmg: 'Most damage in one game', bestKills: 'Most kills in one game', bestIncome: 'Most income in one game',
    fastest: 'Fastest win', longest: 'Longest game', kd: 'Kills per unit lost', fodder: 'Most units lost', none: 'nothing yet',
    board: 'Leaderboard', player: 'Player', recent: 'Recent games', won: 'Win', lostG: 'Loss', you: 'You', noGames: 'No counted games yet.', vs: 'vs', botN: { easy: 'Bot easy', medium: 'Bot medium', hard: 'Bot hard', veryhard: 'Bot very hard' },
    victory: 'Victory', defeat: 'Defeat', over: 'Game over', duration: 'Duration', again: 'Play again', menu: 'Main menu', replay: 'Watch replay', field: 'Look at the field', mvp: 'Best unit', placedUnits: 'Units fielded', you2: 'You',
    hint: 'All numbers count for this game only.',
  },
};
const L = (lang) => T[lang === 'de' ? 'de' : 'en'];
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (lang) => (lang === 'de' ? 'de' : 'en');
const int = (n, lang) => Math.round(n || 0).toLocaleString(nf(lang));
/** Money and other big numbers short: 12.300 -> "12,3 K", 4.500.000 -> "4,5 Mio". */
export function big(n, lang) {
  n = Math.round(n || 0);
  const f = (v) => v.toLocaleString(nf(lang), { maximumFractionDigits: 1 });
  if (n >= 1e9) return `${f(n / 1e9)} ${lang === 'de' ? 'Mrd' : 'B'}`;
  if (n >= 1e6) return `${f(n / 1e6)} ${lang === 'de' ? 'Mio' : 'M'}`;
  if (n >= 1e4) return `${f(n / 1e3)} K`;
  return int(n, lang);
}
export function dur(sec, lang) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h} h ${String(m).padStart(2, '0')} min`;
  return `${m}:${String(s).padStart(2, '0')}${lang === 'de' ? ' min' : ' min'}`;
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

const ALL_CARDS = [...UNIT_CARDS, ...FORT_CARDS];
const cardIcon = (k, size = 22) => (CARD_ICON[k] ? icon(CARD_ICON[k], { size }) : '');
const kpi = (val, label, cls = '') => `<div class="sv-k ${cls}"><b>${val}</b><span>${esc(label)}</span></div>`;
const section = (title, body, cls = '') => `<section class="sv-s ${cls}"><h2>${esc(title)}</h2>${body}</section>`;
const get = (t, k) => t[k] ?? 0;

/** Horizontal bars: rows = [{ key, label, value, sub }]. */
function bars(rows, lang, fmt = (v) => int(v, lang)) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return `<ul class="sv-bars">${rows.map((r) => `<li><span class="sv-bi">${cardIcon(r.key)}</span><span class="sv-bn">${esc(r.label)}</span><span class="sv-bb"><i style="width:${Math.max(2, (r.value / max) * 100)}%"></i></span><b>${fmt(r.value)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</li>`).join('')}</ul>`;
}

// ---------------------------------------------------------------- the page in the main menu
function profileBody(d, lang) {
  const t = L(lang), me = d.me, tot = me.totals || {};
  const games = me.wins + me.losses + me.botWins + me.botLosses;
  const wins = me.wins + me.botWins, loss = me.losses + me.botLosses;
  const earned = get(tot, 'g.income') + get(tot, 'g.oilsales');
  const rows = (pre, nameOf, cards = ALL_CARDS) => cards.map((k) => ({ key: k, label: nameOf(k), value: get(tot, pre + k) })).filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const nm = (k) => cardName(k, lang);
  const spawned = rows('s.', nm, UNIT_CARDS);
  const topKill = rows('k.', nm)[0], topLost = rows('l.', nm)[0], fav = spawned[0];
  const head = `<div class="sv-hero">${me.avatar ? `<img src="${esc(me.avatar)}" alt="">` : ''}<div><div class="sv-name">${esc(me.name)}</div><div class="sv-sub">${int(games, lang)} ${esc(t.games)} · ${dur(me.playedSecs, lang)} ${esc(t.time)}</div></div></div>`;
  const overview = section(t.overview,
    `<div class="sv-grid">${kpi(int(games, lang), t.games)}${kpi(int(wins, lang), t.wins, 'win')}${kpi(int(loss, lang), t.losses, 'loss')}${kpi(pct(wins, games) + ' %', t.rate)}${kpi(int(me.streak.current, lang), t.streak)}${kpi(int(me.streak.best, lang), t.best)}</div>` +
    `<div class="sv-split"><span>${esc(t.vsHuman)}: <b>${int(me.wins, lang)} : ${int(me.losses, lang)}</b></span><span>${esc(t.vsBot)}: <b>${int(me.botWins, lang)} : ${int(me.botLosses, lang)}</b></span></div>`);
  const units = section(t.units, spawned.length
    ? `<h3>${esc(t.most)} (${esc(t.placed)})</h3>${bars(spawned, lang, (v) => int(v, lang))}` + unitTable(tot, lang)
    : `<p class="sv-none">${esc(t.noGames)}</p>`);
  const econ = section(t.econ,
    `<div class="sv-grid">${kpi(big(earned, lang) + ' $', t.earned)}${kpi(big(get(tot, 'g.spent'), lang) + ' $', t.spent)}${kpi(int(get(tot, 'g.workers'), lang), t.workers)}${kpi(big(get(tot, 'g.oilmade'), lang), t.oilMade)}${kpi(big(get(tot, 'g.oilsold'), lang), t.oilSold)}${kpi(big(get(tot, 'g.oilused'), lang), t.oilUsed)}${kpi(int(get(tot, 'g.units'), lang), t.unitsAll)}${kpi(int(get(tot, 'g.forts'), lang), t.forts)}${kpi(int(get(tot, 'g.strikes'), lang), t.strikes)}${kpi(int(get(tot, 'g.builds'), lang), t.builds)}</div>`);
  const kd = get(tot, 'g.lost') ? (get(tot, 'g.kills') / get(tot, 'g.lost')).toLocaleString(nf(lang), { maximumFractionDigits: 2 }) : '–';
  const fun = section(t.fun, `<div class="sv-grid">${[
    [t.fav, fav ? `${nm(fav.key)} (${int(fav.value, lang)}×)` : t.none],
    [t.topKiller, topKill ? `${nm(topKill.key)} (${int(topKill.value, lang)})` : t.none],
    [t.fodder, topLost ? `${nm(topLost.key)} (${int(topLost.value, lang)})` : t.none],
    [t.bestDmg, tot['m.dmg'] ? big(tot['m.dmg'], lang) : t.none],
    [t.bestKills, tot['m.kills'] ? int(tot['m.kills'], lang) : t.none],
    [t.bestIncome, tot['m.income'] ? big(tot['m.income'], lang) + ' $' : t.none],
    [t.fastest, me.fastestWin ? dur(me.fastestWin, lang) : t.none],
    [t.longest, me.longest ? dur(me.longest, lang) : t.none],
    [t.kd, kd],
  ].map(([l, v]) => kpi(esc(v), l, 'wide')).join('')}</div>`, 'sv-fun');
  const foes = section(t.foes, me.opponents.length
    ? `<table class="sv-t"><thead><tr><th>${esc(t.foe)}</th><th>${esc(t.wl)}</th><th></th></tr></thead><tbody>${me.opponents.map((o) => `<tr><td>${o.kind === 'bot' ? esc(t.botN[o.name] || t.bots + ' ' + o.name) : esc(o.name)}</td><td>${int(o.wins, lang)} : ${int(o.losses, lang)}</td><td class="sv-w"><span class="sv-wb"><i style="width:${pct(o.wins, o.wins + o.losses)}%"></i></span></td></tr>`).join('')}</tbody></table>`
    : `<p class="sv-none">${esc(t.noFoes)}</p>`);
  const board = section(t.board, d.board.length
    ? `<table class="sv-t"><thead><tr><th>#</th><th>${esc(t.player)}</th><th>${esc(t.wins)}</th><th>${esc(t.losses)}</th><th>${esc(t.kills)}</th><th>${esc(t.earned)}</th><th>${esc(t.time)}</th></tr></thead><tbody>${d.board.map((r, i) => `<tr class="${r.uid === d.uid ? 'me' : ''}"><td>${i + 1}</td><td>${r.avatar ? `<img class="sv-av" src="${esc(r.avatar)}" alt="">` : ''}${esc(r.name)}${r.uid === d.uid ? ` <small>(${esc(t.you)})</small>` : ''}</td><td>${int(r.wins + r.botWins, lang)}</td><td>${int(r.losses + r.botLosses, lang)}</td><td>${big(r.kills, lang)}</td><td>${big(r.income, lang)} $</td><td>${dur(r.secs, lang)}</td></tr>`).join('')}</tbody></table>`
    : `<p class="sv-none">${esc(t.noGames)}</p>`);
  const recent = section(t.recent, me.recent.length
    ? `<ul class="sv-rec">${me.recent.map((m) => `<li class="${m.won ? 'w' : 'l'}"><b>${esc(m.won ? t.won : t.lostG)}</b> ${esc(t.vs)} ${m.kind.startsWith('bot') ? esc(t.botN[m.kind.slice(4)] || 'Bot') : esc(m.opp)}${m.dur ? `<small>${dur(m.dur, lang)}</small>` : ''}</li>`).join('')}</ul>`
    : `<p class="sv-none">${esc(t.noGames)}</p>`);
  return head + `<div class="sv-cols">${overview}${econ}</div>${units}<div class="sv-cols">${fun}${foes}</div>${board}${recent}`;
}

/** Table per unit: ordered, came out, kills, damage, lost. */
function unitTable(tot, lang) {
  const t = L(lang);
  const rows = ALL_CARDS.filter((k) => ['b.', 's.', 'f.', 'k.', 'd.', 'l.'].some((p) => get(tot, p + k) > 0));
  if (!rows.length) return '';
  return `<h3>${esc(t.byUnit)}</h3><table class="sv-t sv-u"><thead><tr><th>${esc(t.units)}</th><th>${esc(t.ordered)}</th><th>${esc(t.placed)}</th><th>${esc(t.kills)}</th><th>${esc(t.dmg)}</th><th>${esc(t.lost)}</th></tr></thead><tbody>${rows.map((k) => {
    const fort = FORT_CARDS.includes(k);
    return `<tr><td><span class="sv-bi">${cardIcon(k, 18)}</span>${esc(cardName(k, lang))}</td><td>${fort ? '–' : int(get(tot, 'b.' + k), lang)}</td><td>${int(fort ? get(tot, 'f.' + k) : get(tot, 's.' + k), lang)}</td><td>${int(get(tot, 'k.' + k), lang)}</td><td>${big(get(tot, 'd.' + k), lang)}</td><td>${int(get(tot, 'l.' + k), lang)}</td></tr>`;
  }).join('')}</tbody></table>`;
}

let page = null;
/** The statistics page of the main menu (needs a signed-in player). */
export async function openProfile(lang) {
  closeProfile();
  const t = L(lang);
  page = document.createElement('div');
  page.id = 'svPage';
  page.className = 'sv-over';
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.innerHTML = `<div class="sv-wrap"><header><h1>${esc(t.stats)}</h1><button type="button" class="sv-x" id="svClose">${esc(t.close)}</button></header><div class="sv-body" id="svBody"><p class="sv-none">${esc(t.loading)}</p></div></div>`;
  document.body.appendChild(page);
  const close = () => closeProfile();
  page.querySelector('#svClose').onclick = close;
  page.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  page.querySelector('#svClose').focus();
  const body = page.querySelector('#svBody');
  try {
    const r = await fetch('/api/stats', { cache: 'no-store' });
    if (r.status === 401) { body.innerHTML = `<p class="sv-none">${esc(t.signedOut)}</p>`; return; }
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    if (page) body.innerHTML = profileBody(d, lang);
  } catch (e) {
    if (page) body.innerHTML = `<p class="sv-none">${esc(t.failed)}</p>`;
  }
}
export function closeProfile() { if (page) { page.remove(); page = null; } }

// ---------------------------------------------------------------- the page at the end of a match
let endEl = null;
const MATCH_ROWS = [
  ['earned', (f) => get(f, 'g.income') + get(f, 'g.oilsales'), 'money'],
  ['spent', (f) => get(f, 'g.spent'), 'money'],
  ['unitsAll', (f) => get(f, 'g.units'), 'int'],
  ['forts', (f) => get(f, 'g.forts'), 'int'],
  ['kills', (f) => get(f, 'g.kills'), 'int'],
  ['dmg', (f) => get(f, 'g.dmg'), 'big'],
  ['lost', (f) => get(f, 'g.lost'), 'int', true],
  ['workers', (f) => get(f, 'g.workers'), 'int'],
  ['oilMade', (f) => get(f, 'g.oilmade'), 'big'],
  ['oilSold', (f) => get(f, 'g.oilsold'), 'big'],
  ['strikes', (f) => get(f, 'g.strikes'), 'int'],
];
function matchBody(o) {
  const { lang, me, foe } = o, t = L(lang);
  const fmt = (v, kind) => (kind === 'money' ? big(v, lang) + ' $' : kind === 'big' ? big(v, lang) : int(v, lang));
  const rows = MATCH_ROWS.map(([key, fn, kind, lowerIsBetter]) => {
    const a = fn(me), b = fn(foe);
    const aw = a !== b && (lowerIsBetter ? a < b : a > b), bw = a !== b && !aw;
    return `<tr><td class="${aw ? 'lead' : ''}">${fmt(a, kind)}</td><th>${esc(t[key])}</th><td class="${bw ? 'lead' : ''}">${fmt(b, kind)}</td></tr>`;
  }).join('');
  const unitsOf = (f) => UNIT_CARDS.map((k) => ({ key: k, label: cardName(k, lang), value: get(f, 's.' + k) })).filter((r) => r.value > 0).sort((x, y) => y.value - x.value).slice(0, 5);
  const best = (f) => {
    const r = ALL_CARDS.map((k) => ({ k, v: get(f, 'd.' + k) })).sort((x, y) => y.v - x.v)[0];
    return r && r.v > 0 ? `${cardName(r.k, lang)} · ${big(r.v, lang)}` : '–';
  };
  const col = (f, title, cls) => `<div class="sv-mc ${cls}"><h3>${esc(title)}</h3>${bars(unitsOf(f), lang)}<div class="sv-mvp"><span>${esc(t.mvp)}</span><b>${esc(best(f))}</b></div></div>`;
  return `<table class="sv-t sv-cmp"><thead><tr><th class="me">${esc(o.meName || t.you2)}</th><th></th><th class="foe">${esc(o.foeName || t.foe)}</th></tr></thead><tbody>${rows}</tbody></table>` +
    `<div class="sv-two">${col(me, o.meName || t.you2, 'me')}${col(foe, o.foeName || t.foe, 'foe')}</div>`;
}

/** The combat strength of both sides (strength() in rt.js), large above the table. */
function powerBlock(o, t) {
  if (!o.power) return '';
  const one = (v, name, cls) => `<div class="${cls}" style="flex:1;text-align:center"><div>${esc(name)}</div><b style="font-size:44px;line-height:1.2">${v.toLocaleString(o.lang === 'en' ? 'en' : 'de')}</b></div>`;
  return `<section style="margin:0 0 14px;text-align:center"><h3>${o.lang === 'en' ? 'Combat strength' : 'Kampfkraft'}</h3><div style="display:flex;gap:24px">${one(o.power.me, o.meName || t.you2, 'me')}${one(o.power.foe, o.foeName || t.foe, 'foe')}</div></section>`;
}

/** o: { lang, kind: 'won'|'lost'|'over', me, foe (flat tables), meName, foeName, secs, onAgain, onMenu, onReplay, onField }. */
export function showMatchEnd(o) {
  hideMatchEnd();
  const t = L(o.lang);
  endEl = document.createElement('div');
  endEl.id = 'svEnd';
  endEl.className = `sv-over sv-end ${o.kind}`;
  endEl.setAttribute('role', 'dialog');
  endEl.setAttribute('aria-modal', 'true');
  const title = o.kind === 'won' ? t.victory : o.kind === 'lost' ? t.defeat : t.over;
  endEl.innerHTML = `<div class="sv-wrap"><header class="sv-ehead"><h1>${esc(title)}</h1><div class="sv-sub">${esc(o.foeName ? `${t.vs} ${o.foeName}` : '')} · ${esc(t.duration)} ${dur(o.secs, o.lang)}</div></header><div class="sv-body">${o.series?.length > 1 ? `<div class="sv-tabs" role="tablist"><button type="button" class="sv-tab on" role="tab" data-tab="num">${o.lang === 'de' ? 'Zahlen' : 'Numbers'}</button><button type="button" class="sv-tab" role="tab" data-tab="hist">${o.lang === 'de' ? 'Verlauf' : 'Timeline'}</button></div>` : ''}<div id="svNum">${powerBlock(o, t)}${matchBody(o)}</div><div id="svHist" hidden></div></div>` +
    `<footer class="sv-foot">${o.onAgain ? `<button type="button" class="sv-b main" id="svAgain">${esc(t.again)}</button>` : ''}<button type="button" class="sv-b" id="svReplay">${esc(t.replay)}</button><button type="button" class="sv-b" id="svField">${esc(t.field)}</button><button type="button" class="sv-b" id="svMenu">${esc(t.menu)}</button></footer></div>`;
  document.body.appendChild(endEl);
  const on = (id, fn) => { const b = endEl.querySelector(id); if (b) b.onclick = () => { fn?.(); }; };
  on('#svAgain', () => { hideMatchEnd(); o.onAgain(); });
  on('#svReplay', () => { hideMatchEnd(); o.onReplay?.(); });
  on('#svField', () => { hideMatchEnd(); o.onField?.(); });
  on('#svMenu', () => o.onMenu?.());
  let wired = false;
  endEl.querySelectorAll('.sv-tab').forEach((b) => {
    b.onclick = () => {
      const hist = b.dataset.tab === 'hist';
      endEl.querySelectorAll('.sv-tab').forEach((x) => x.classList.toggle('on', x === b));
      endEl.querySelector('#svNum').hidden = hist;
      const h = endEl.querySelector('#svHist');
      h.hidden = !hist;
      if (hist && !wired) { wired = true; wireHistory(h, o.series, { lang: o.lang, seat: o.seat, events: o.events, meName: o.meName, foeName: o.foeName }); }
    };
  });
  (endEl.querySelector('#svAgain') || endEl.querySelector('#svMenu')).focus();
}
export function hideMatchEnd() { if (endEl) { endEl.remove(); endEl = null; } }
export const matchEndOpen = () => !!endEl;
