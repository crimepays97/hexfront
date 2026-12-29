// stats-view.js - Statistikseiten im selben Stil: die grosse Seite im Hauptmenue (Konto, Summe aller Spiele, Gegner, Rangliste)
// und die kurze Seite am Ende eines Matches (beide Seiten nebeneinander). Nur Deutsch und Englisch.
// Die Zahlen kommen als flache Tabellen { 'g.dmg': n, 'b.ak': n, ... } (match-stats.js).
import { BOARD_MODES, boardMode, boardUrl } from './leaderboard.js';
import { UNIT_CARDS, FORT_CARDS, CARD_ICON, cardName } from './rt-cards.js';
import { icon } from './tablet-icons.js';
import { shownRating } from './rank.js';
import { createCardModel } from './card-model.js';
import { wireHistory } from './stats-charts.js';
import { FACTIONS } from './factions.js';
import { filterRows, aggregate, byFaction, trend, options, isFiltered, DEFAULT_FILTER } from './stats-filter.js';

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
    pts: 'Punkte',
    smug: 'Schmuggel-Lieferungen', smugPay: 'Schmuggler-Umsatz', extorted: 'Geld erpresst', bestUnit: 'Beste Einheit', topTrained: 'Meist ausgebildet', trainedN: 'ausgebildet', kills2: 'Abschüsse', dmg2: 'Schaden', victory: 'Sieg', defeat: 'Niederlage', over: 'Spiel beendet', duration: 'Dauer', again: 'Nochmal spielen', againWait: 'Warte auf {n} … (abbrechen)', againAccept: 'Annehmen', againOffer: '{n} möchte noch einmal spielen. Du kannst dir in Ruhe die Auswertung ansehen.', againMine: 'Du hast eine Revanche angeboten. Das Spiel startet, wenn {n} zustimmt.', againGone: '{n} hat das Spiel verlassen.', menu: 'Hauptmenü', replay: 'Replay ansehen', field: 'Spielfeld ansehen', mvp: 'Beste Einheit', placedUnits: 'Einheiten im Einsatz', you2: 'Du',
    hint: 'Alle Zahlen zählen nur für dieses Spiel.',
    warn: 'Achtung: Die Statistik wird immer wieder zurückgesetzt, weil noch am Spiel gearbeitet wird. Ältere Kämpfe sind für das aktuelle Spiel nur eingeschränkt aussagekräftig.',
    fRank: 'Wertung', rkAll: 'Alle', rkRanked: 'Ranked', rkUnranked: 'Unranked', rkC: 'Wertung', rkTag: 'Ranked', rkNone: 'Unranked', rkTitle: 'Kampfkraft', rkPlace: 'Platz', rkPlacing: 'Platzierung', rkOf: 'von', rkGames: 'Ranked-Spiele', fPeriod: 'Zeitraum', pAll: 'Alles', pToday: 'Heute', p7: '7 Tage', p30: '30 Tage', fFoe: 'Gegner', fAll: 'Alle', fHuman: 'Menschen', fBot: 'Alle Bots', fResult: 'Ergebnis', rWon: 'Siege', rLost: 'Niederlagen',
    fFac: 'Meine Fraktion', fOppFac: 'Gegner-Fraktion', fVer: 'Regelversion', vCur: 'Nur aktuelle', fDur: 'Dauer', dShort: 'Kurz (unter 5 min)', dMid: 'Mittel (5 bis 12 min)', dLong: 'Lang (über 12 min)', fName: 'Gegnername', fNameHint: 'Name enthält …', reset: 'Filter zurücksetzen',
    shown: (n, m) => `${n} von ${m} Spielen`, legacy: (n) => `${n} davon ohne Detailzahlen (zählen nur als Sieg oder Niederlage)`,
    facs: 'Fraktionen', myFac: 'Siegquote mit meiner Fraktion', theirFac: 'Siegquote gegen die Fraktion', games2: 'Spiele', trendT: 'Verlauf über die Spiele', trendRate: 'Siegquote (gleitend, letzte 10 Spiele)', trendKills: 'Abschüsse je Spiel', trendIncome: 'Einnahmen je Spiel', trendLost: 'Verlorene Einheiten je Spiel',
    histT: 'Match-Historie', open: 'Auswertung', date: 'Datum', facsC: 'Fraktionen', res: 'Ergebnis', durC: 'Dauer', verC: 'Version', more: 'Mehr anzeigen', noDetail: 'ohne Auswertung', oldVer: 'ältere Regelversion', noneF: 'Keine Spiele mit diesen Filtern.', backHist: 'Zurück zur Historie', loadFail: 'Die Auswertung konnte nicht geladen werden.',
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
    pts: 'Points',
    smug: 'Smuggling runs', smugPay: 'Smuggler revenue', extorted: 'Money extorted', bestUnit: 'Best unit', topTrained: 'Most trained', trainedN: 'trained', kills2: 'kills', dmg2: 'damage', victory: 'Victory', defeat: 'Defeat', over: 'Game over', duration: 'Duration', again: 'Play again', againWait: 'Waiting for {n} … (cancel)', againAccept: 'Accept', againOffer: '{n} wants to play again. Take all the time you need for the statistics.', againMine: 'You offered a rematch. The match starts when {n} agrees.', againGone: '{n} has left the match.', menu: 'Main menu', replay: 'Watch replay', field: 'Look at the field', mvp: 'Best unit', placedUnits: 'Units fielded', you2: 'You',
    hint: 'All numbers count for this game only.',
    warn: 'Warning: the statistics are reset from time to time because the game is still being worked on. Older fights say only so much about the current game.',
    fRank: 'Rating', rkAll: 'All', rkRanked: 'Ranked', rkUnranked: 'Unranked', rkC: 'Rating', rkTag: 'Ranked', rkNone: 'Unranked', rkTitle: 'Combat power', rkPlace: 'Place', rkPlacing: 'Placement', rkOf: 'of', rkGames: 'Ranked matches', fPeriod: 'Period', pAll: 'All time', pToday: 'Today', p7: '7 days', p30: '30 days', fFoe: 'Opponent', fAll: 'All', fHuman: 'Humans', fBot: 'All bots', fResult: 'Result', rWon: 'Wins', rLost: 'Losses',
    fFac: 'My faction', fOppFac: 'Opponent faction', fVer: 'Rules version', vCur: 'Current only', fDur: 'Length', dShort: 'Short (under 5 min)', dMid: 'Medium (5 to 12 min)', dLong: 'Long (over 12 min)', fName: 'Opponent name', fNameHint: 'name contains …', reset: 'Reset filters',
    shown: (n, m) => `${n} of ${m} games`, legacy: (n) => `${n} of them without detail numbers (they count only as a win or a loss)`,
    facs: 'Factions', myFac: 'Win rate with my faction', theirFac: 'Win rate against the faction', games2: 'games', trendT: 'Course over the games', trendRate: 'Win rate (rolling, last 10 games)', trendKills: 'Kills per game', trendIncome: 'Income per game', trendLost: 'Units lost per game',
    histT: 'Match history', open: 'Review', date: 'Date', facsC: 'Factions', res: 'Result', durC: 'Length', verC: 'Version', more: 'Show more', noDetail: 'no review', oldVer: 'older rules version', noneF: 'No games with these filters.', backHist: 'Back to the history', loadFail: 'Could not load the review.',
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
function profileBody(d, lang, opt = {}) {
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
    `<div class="sv-grid">${kpi(big(earned, lang) + ' $', t.earned)}${kpi(big(get(tot, 'g.spent'), lang) + ' $', t.spent)}${kpi(int(get(tot, 'g.workers'), lang), t.workers)}${kpi(big(get(tot, 'g.oilmade'), lang), t.oilMade)}${kpi(big(get(tot, 'g.oilsold'), lang), t.oilSold)}${kpi(big(get(tot, 'g.oilused'), lang), t.oilUsed)}${kpi(int(get(tot, 'g.units'), lang), t.unitsAll)}${kpi(int(get(tot, 'g.forts'), lang), t.forts)}${kpi(int(get(tot, 'g.strikes'), lang), t.strikes)}${kpi(int(get(tot, 'g.builds'), lang), t.builds)}${get(tot, 'g.smug') ? kpi(int(get(tot, 'g.smug'), lang), t.smug) + kpi(big(get(tot, 'g.smugpay'), lang) + ' $', t.smugPay) : ''}${get(tot, 'g.extorted') ? kpi(big(get(tot, 'g.extorted'), lang) + ' $', t.extorted) : ''}</div>`);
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
  return head + `<div class="sv-cols">${overview}${econ}</div>${units}<div class="sv-cols">${fun}${foes}</div>${board}${opt.noRecent ? '' : recent}`;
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

// ---------------------------------------------------------------- filters, faction table, trend and history (Paket spielerstatistik-historie)
const facName = (id, lang) => (id ? FACTIONS[id]?.[lang === 'de' ? 'de' : 'en']?.name || id : '–');
const botName = (kind, t) => t.botN[kind.slice(4)] || 'Bot';

/** One select of the filter bar: opts = [[value, label]]. */
const sel = (key, label, opts, cur) => `<label class="sv-f"><span>${esc(label)}</span><select data-f="${key}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;

function filterBar(rows, f, lang) {
  const t = L(lang), o = options(rows);
  const facOpts = (ids) => [['all', t.fAll], ...ids.map((id) => [id, facName(id, lang)])];
  return `<div class="sv-filters" role="group" aria-label="${esc(t.stats)}">` +
    sel('period', t.fPeriod, [['all', t.pAll], ['today', t.pToday], ['7d', t.p7], ['30d', t.p30]], f.period) +
    sel('foe', t.fFoe, [['all', t.fAll], ['human', t.fHuman], ['bot', t.fBot], ...o.bots.map((k) => [k, botName(k, t)])], f.foe) +
    sel('rank', t.fRank, [['all', t.rkAll], ['ranked', t.rkRanked], ['unranked', t.rkUnranked]], f.rank) +
    sel('result', t.fResult, [['all', t.fAll], ['won', t.rWon], ['lost', t.rLost]], f.result) +
    sel('fac', t.fFac, facOpts(o.facs), f.fac) + sel('oppFac', t.fOppFac, facOpts(o.oppFacs), f.oppFac) +
    sel('ver', t.fVer, [['all', t.fAll], ['current', t.vCur]], f.ver) +
    sel('dur', t.fDur, [['all', t.fAll], ['short', t.dShort], ['mid', t.dMid], ['long', t.dLong]], f.dur) +
    `<label class="sv-f"><span>${esc(t.fName)}</span><input type="search" data-f="opp" value="${esc(f.opp)}" placeholder="${esc(t.fNameHint)}" autocomplete="off"></label>` +
    `<button type="button" class="sv-b" id="svReset">${esc(t.reset)}</button></div>`;
}

/** Win rate per faction as bars with the number of games. */
function facBars(list, lang, title) {
  const t = L(lang);
  if (!list.length) return '';
  return `<div><h3>${esc(title)}</h3><ul class="sv-bars sv-facs">${list.map((e) => `<li><span class="sv-bi"></span><span class="sv-bn">${esc(facName(e.id, lang))}</span><span class="sv-bb"><i style="width:${Math.max(2, Math.round(e.rate * 100))}%"></i></span><b>${Math.round(e.rate * 100)} %</b><small>${e.games} ${esc(t.games2)}</small></li>`).join('')}</ul></div>`;
}

/** A small line chart (SVG) of one number over the matches, oldest left; dots are green for a win and red for a loss. */
function line(points, key, lang, { max, fmt = (v) => int(v, lang), title }) {
  const W = 560, H = 120, P = 6, pts = points.filter((p) => p[key] != null);
  if (pts.length < 2) return '';
  const top = max ?? Math.max(1, ...pts.map((p) => p[key]));
  const xy = pts.map((p, i) => [P + (i / (pts.length - 1)) * (W - 2 * P), H - P - (Math.min(p[key], top) / top) * (H - 2 * P)]);
  const last = pts[pts.length - 1][key];
  return `<figure class="sv-line"><figcaption><span>${esc(title)}</span><b>${fmt(last)}</b></figcaption><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(title)}"><polyline points="${xy.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ')}"/>${xy.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" class="${pts[i].won ? 'w' : 'l'}"/>`).join('')}</svg></figure>`;
}

function historyList(rows, shown, curVer, lang) {
  const t = L(lang), dt = new Intl.DateTimeFormat(nf(lang), { dateStyle: 'short', timeStyle: 'short' });
  if (!rows.length) return `<p class="sv-none">${esc(t.noneF)}</p>`;
  const body = rows.slice(0, shown).map((m) => {
    const bot = m.kind.startsWith('bot'), old = curVer != null && m.ver != null && m.ver !== curVer;
    const act = m.has ? `<button type="button" class="sv-b sv-mini" data-match="${esc(m.id)}">${esc(t.open)}</button>` : `<small>${esc(t.noDetail)}</small>`;
    return `<tr class="${m.won ? 'w' : 'l'}"><td>${esc(dt.format(m.ts))}</td><td>${bot ? esc(botName(m.kind, t)) : esc(m.opp)}</td><td>${esc(facName(m.fac, lang))} · ${esc(facName(m.oppFac, lang))}</td><td><b>${esc(m.won ? t.won : t.lostG)}</b></td><td>${m.ranked ? `<b>${esc(t.rkTag)}</b> ${m.rdelta == null ? '' : `<span class="${m.rdelta >= 0 ? 'rk-up' : 'rk-dn'}">${m.rdelta >= 0 ? '+' : '−'}${Math.abs(Math.round(m.rdelta))}</span>`} <small>${esc(boardMode(m.mode).name)}</small>` : `<small>${esc(t.rkNone)}</small>`}</td><td>${m.dur ? dur(m.dur, lang) : '–'}</td><td${old ? ` class="old" title="${esc(t.oldVer)}"` : ''}>${m.ver ?? '–'}</td><td>${act}</td></tr>`;
  }).join('');
  return `<div class="sv-scroll"><table class="sv-t sv-hist"><thead><tr><th>${esc(t.date)}</th><th>${esc(t.foe)}</th><th>${esc(t.facsC)}</th><th>${esc(t.res)}</th><th>${esc(t.rkC)}</th><th>${esc(t.durC)}</th><th>${esc(t.verC)}</th><th></th></tr></thead><tbody>${body}</tbody></table></div>` +
    (rows.length > shown ? `<button type="button" class="sv-b" id="svMore">${esc(t.more)} (${rows.length - shown})</button>` : '');
}

let PS = null; // state of the open page: { d, rows, ver, flt, shown, lang }
function mainBody() {
  const { d, rows: all, ver, flt, shown, lang } = PS, t = L(lang);
  const rows = filterRows(all, flt, Date.now(), ver), on = isFiltered(flt);
  const agg = aggregate(rows);
  const me = on ? { ...d.me, ...agg } : d.me;
  const note = `<p class="sv-count"><b>${esc(t.shown(rows.length, all.length))}</b>${on && agg.detailed < rows.length ? ' · ' + esc(t.legacy(rows.length - agg.detailed)) : ''}</p>`;
  const facs = byFaction(rows, 'fac').length + byFaction(rows, 'oppFac').length
    ? section(t.facs, `<div class="sv-cols">${facBars(byFaction(rows, 'fac'), lang, t.myFac)}${facBars(byFaction(rows, 'oppFac'), lang, t.theirFac)}</div>`) : '';
  const tr = trend(rows);
  const charts = tr.length > 1 ? section(t.trendT, `<div class="sv-cols">${line(tr, 'rate', lang, { max: 1, fmt: (v) => Math.round(v * 100) + ' %', title: t.trendRate })}${line(tr, 'kills', lang, { title: t.trendKills })}${line(tr, 'income', lang, { fmt: (v) => big(v, lang) + ' $', title: t.trendIncome })}${line(tr, 'lost', lang, { title: t.trendLost })}</div>`) : '';
  const hist = section(t.histT, historyList(rows, shown, ver, lang), 'sv-histsec');
  return note + profileBody({ me, board: d.board, uid: d.uid }, lang, { noRecent: true }) + facs + charts + hist;
}

function drawMain() {
  const el = page?.querySelector('#svMain');
  if (!el || !PS) return;
  el.innerHTML = mainBody();
  el.querySelector('#svMore')?.addEventListener('click', () => { PS.shown += 50; drawMain(); });
}

async function openMatch(id) {
  const t = L(PS.lang);
  try {
    const r = await fetch('/api/stats/match?id=' + encodeURIComponent(id), { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const { row, detail } = await r.json();
    const seat = row.seat === 1 ? 1 : 0, st = detail.stats || [{}, {}], names = detail.names || [];
    if (page) page.style.display = 'none'; // the review stands alone; "back" brings the list again
    showMatchEnd({
      lang: PS.lang, series: detail.series || [], events: detail.events || [], seat, readonly: true,
      onMenu: () => { if (page) page.style.display = ''; },
      kind: row.won ? 'won' : 'lost', me: st[seat] || {}, foe: st[1 - seat] || {},
      meName: names[seat] || PS.d.me.name, foeName: names[1 - seat] || row.opp, secs: detail.secs || row.dur,
    });
  } catch (e) {
    if (page) page.style.display = '';
    page?.querySelector('#svMain')?.insertAdjacentHTML('afterbegin', `<p class="sv-none">${esc(t.loadFail)}</p>`);
  }
}

/** Rank points of the signed-in player: the number and the place, or how many placement matches are still missing. */
export function rankLine(r, lang) {
  const t = L(lang);
  if (!r) return '';
  if (r.place == null) return `<b>${esc(t.rkTitle)}</b> · ${esc(t.rkPlacing)}: ${r.games}/${r.games + r.need}`;
  return `<b>${esc(t.rkTitle)} ${shownRating(r.rating)}</b> · ${esc(t.rkPlace)} ${r.place} · ${r.games} ${esc(t.rkGames)}`;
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
  page.innerHTML = `<div class="sv-wrap"><header><button type="button" class="sv-x" id="svClose">✕ ${esc(t.close)}</button><h1>${esc(t.stats)}</h1></header><p class="sv-warn" role="alert">${esc(t.warn)}</p><div class="sv-body" id="svBody"><p class="sv-none">${esc(t.loading)}</p></div></div>`;
  document.body.appendChild(page);
  const close = () => closeProfile();
  page.querySelector('#svClose').onclick = close;
  page.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  page.querySelector('#svClose').focus();
  const body = page.querySelector('#svBody');
  try {
    const [r, rm, ladders] = await Promise.all([fetch('/api/stats', { cache: 'no-store' }), fetch('/api/stats/matches', { cache: 'no-store' }),
      // the rank of the modes with a ladder of their own besides Endless Spawn (that one comes with /api/stats)
      Promise.all(BOARD_MODES.filter((x) => x.query).map((x) => fetch(boardUrl(x.key), { cache: 'no-store' }).then((q) => (q.ok ? q.json() : null)).catch(() => null).then((q) => [x.key, q?.me])))]);
    if (r.status === 401) { body.innerHTML = `<p class="sv-none">${esc(t.signedOut)}</p>`; return; }
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json(), m = rm.ok ? await rm.json() : { rows: [], ver: null };
    if (!page) return;
    PS = { d, rows: m.rows || [], ver: m.ver ?? null, flt: { ...DEFAULT_FILTER }, shown: 50, lang };
    const ranks = Object.fromEntries([['classic', d.me.rank], ...ladders]);
    body.innerHTML = `<div class="sv-rankline">${BOARD_MODES.filter((x) => ranks[x.key]).map((x) => `<div>${esc(x.name)}: ${rankLine(ranks[x.key], lang)}</div>`).join('')}</div><div id="svBar"></div><div id="svMain"></div>`;
    const bar = body.querySelector('#svBar');
    const drawBar = () => { bar.innerHTML = filterBar(PS.rows, PS.flt, lang); };
    drawBar(); drawMain();
    bar.addEventListener('change', (e) => { const k = e.target?.dataset?.f; if (!k) return; PS.flt[k] = e.target.value; PS.shown = 50; drawMain(); });
    bar.addEventListener('input', (e) => { if (e.target?.dataset?.f !== 'opp') return; PS.flt.opp = e.target.value; PS.shown = 50; drawMain(); });
    bar.addEventListener('click', (e) => { if (!e.target.closest('#svReset')) return; PS.flt = { ...DEFAULT_FILTER }; PS.shown = 50; drawBar(); drawMain(); });
    body.addEventListener('click', (e) => { const b = e.target.closest('[data-match]'); if (b) openMatch(b.dataset.match); });
  } catch (e) {
    if (page) body.innerHTML = `<p class="sv-none">${esc(t.failed)}</p>`;
  }
}
export function closeProfile() { if (page) { page.remove(); page = null; PS = null; } }

// ---------------------------------------------------------------- the page at the end of a match
let endEl = null;
const MATCH_ROWS = [
  ['earned', (f) => get(f, 'g.income') + get(f, 'g.oilsales'), 'money'],
  ['spent', (f) => get(f, 'g.spent'), 'money'],
  ['unitsAll', (f) => get(f, 'g.units'), 'int'],
  ['kills', (f) => get(f, 'g.kills'), 'int'],
  ['dmg', (f) => get(f, 'g.dmg'), 'big'],
  ['lost', (f) => get(f, 'g.lost'), 'int', true],
  ['workers', (f) => get(f, 'g.workers'), 'int'],
  ['smug', (f) => get(f, 'g.smug'), 'int', false, true],
  ['smugPay', (f) => get(f, 'g.smugpay'), 'money', false, true],
  ['extorted', (f) => get(f, 'g.extorted'), 'money', false, true],
  ['oilMade', (f) => get(f, 'g.oilmade'), 'big'],
  ['oilSold', (f) => get(f, 'g.oilsold'), 'big'],
];
/** The box of one player (or side): his best unit on its stage and the three cards he trained most. */
function playerCard(f, title, cls, t, lang) {
  const top = UNIT_CARDS.map((k) => ({ key: k, label: cardName(k, lang), value: get(f, 's.' + k) })).filter((r) => r.value > 0).sort((x, y) => y.value - x.value).slice(0, 3);
  const b = ALL_CARDS.map((k) => ({ k, kills: get(f, 'k.' + k), dmg: get(f, 'd.' + k) })).filter((r) => r.dmg > 0 || r.kills > 0).sort((x, y) => y.kills - x.kills || y.dmg - x.dmg)[0];
  const hero = b ? `<div class="sv-hero2"><div class="sv-stage" data-model="${esc(b.k)}"></div><div class="sv-hn">${esc(cardName(b.k, lang))}</div><div class="sv-hs"><span><b>${int(b.kills, lang)}</b> ${esc(t.kills2)}</span><span><b>${big(b.dmg, lang)}</b> ${esc(t.dmg2)}</span></div></div>` : '<div class="sv-hero2"><div class="sv-hn">–</div></div>';
  return `<div class="sv-mc ${cls}"><h3>${esc(title)}</h3><h4>${esc(t.bestUnit)}</h4>${hero}<h4>${esc(t.topTrained)}</h4>${top.length ? `<ol class="sv-top">${top.map((r, i) => `<li><i>${i + 1}</i><span class="sv-bi">${cardIcon(r.key, 30)}</span><span class="sv-bn">${esc(r.label)}</span><b>${int(r.value, lang)}×</b></li>`).join('')}</ol>` : '<p class="sv-none">–</p>'}</div>`;
}
function matchBody(o) {
  if (o.players) return duoBody(o);
  const { lang, me, foe } = o, t = L(lang);
  const fmt = (v, kind) => (kind === 'money' ? big(v, lang) + ' $' : kind === 'big' ? big(v, lang) : int(v, lang));
  const rows = MATCH_ROWS.map(([key, fn, kind, lowerIsBetter, cartelOnly]) => {
    const a = fn(me), b = fn(foe);
    if (cartelOnly && !a && !b) return ''; // the Cartel's rows only when one side made any
    const aw = a !== b && (lowerIsBetter ? a < b : a > b), bw = a !== b && !aw;
    return `<tr><td class="${aw ? 'lead' : ''}">${fmt(a, kind)}</td><th>${esc(t[key])}</th><td class="${bw ? 'lead' : ''}">${fmt(b, kind)}</td></tr>`;
  }).join('');
  return `<table class="sv-t sv-cmp"><thead><tr><th class="me">${esc(o.meName || t.you2)}</th><th></th><th class="foe">${esc(o.foeName || t.foe)}</th></tr></thead><tbody>${rows}</tbody></table>` +
    `<div class="sv-two">${playerCard(me, o.meName || t.you2, 'me', t, lang)}${playerCard(foe, o.foeName || t.foe, 'foe', t, lang)}</div>`;
}

/** Two against two (Bene 22.12.2026, V587): every one of the four players in his own column, the total of his side beside him; below his best unit and what he trained most.
 *  o.players: [me, partner, enemy, enemy], each { name, you, foe, fac, flat }. */
function duoBody(o) {
  const { lang, players: ps } = o, t = L(lang), de = lang === 'de';
  const fmt = (v, kind) => (kind === 'money' ? big(v, lang) + ' $' : kind === 'big' ? big(v, lang) : int(v, lang));
  const best = (vs, low) => { const top = low ? Math.min(...vs) : Math.max(...vs); return vs.some((v) => v !== top) ? top : null; }; // nobody leads when all are level
  const rows = MATCH_ROWS.map(([key, fn, kind, low, cartelOnly]) => {
    const v = ps.map((p) => fn(p.flat)), sum = [v[0] + v[1], v[2] + v[3]];
    if (cartelOnly && !v.some(Boolean)) return '';
    const bp = best(v, low), bs = best(sum, low), td = (x, lead, cls = '') => `<td class="${cls}${lead ? ' lead' : ''}">${fmt(x, kind)}</td>`;
    return `<tr>${td(v[0], v[0] === bp)}${td(v[1], v[1] === bp)}${td(sum[0], sum[0] === bs, 'sum')}<th>${esc(t[key])}</th>${td(sum[1], sum[1] === bs, 'sum')}${td(v[2], v[2] === bp)}${td(v[3], v[3] === bp)}</tr>`;
  }).join('');
  const facName = (p) => FACTIONS[p.fac]?.[de ? 'de' : 'en'].name ?? '';
  const head = (p) => `<th class="${p.foe ? 'foe' : 'me'}"><span class="sv-pn">${esc(p.name)}</span><small>${esc(p.you ? (de ? 'Du · ' : 'You · ') : '')}${esc(facName(p))}</small></th>`;
  const team = (foe) => `<th class="${foe ? 'foe' : 'me'} sum">Team<small>${foe ? (de ? 'Gegner' : 'Enemy') : (de ? 'Ihr zusammen' : 'You two')}</small></th>`;
  return `<table class="sv-t sv-cmp sv-duo"><thead><tr>${head(ps[0])}${head(ps[1])}${team(false)}<th></th>${team(true)}${head(ps[2])}${head(ps[3])}</tr></thead><tbody>${rows}</tbody></table>` +
    `<div class="sv-two sv-four">${ps.map((p) => playerCard(p.flat, p.name, p.foe ? 'foe' : 'me', t, lang)).join('')}</div>`;
}

/** The best unit on its stage: the live 3D model (walking on the spot, soldiers glance left and right, vehicles drive, helicopters fly), 60 % of the size of the old still picture. One after the other so the page opens at once. */
function paintStages(root) {
  const todo = [...root.querySelectorAll('.sv-stage[data-model]')];
  const next = () => {
    const el = todo.shift();
    if (!el || !el.isConnected) return;
    try {
      const cm = createCardModel({ w: 240, h: 144, stage: true });
      el.replaceChildren(cm.canvas); // in the page first: the loop stops by itself when the canvas leaves it
      if (!cm.show(el.dataset.model)) { el.replaceChildren(); const u = (stageModels ??= createCardModel()).portrait(el.dataset.model); if (u) el.style.backgroundImage = `url(${u})`; }
    } catch (e) { console.warn('stage model', e); }
    requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
}
let stageModels = null;

/** The points of both sides above the table: they decide the match. Without o.points (a review from the history) they come from the last sample. */
function scoreBlock(o, t) {
  const last = o.series?.at(-1)?.teams, seat = o.seat === 1 ? 1 : 0;
  const pts = o.points ?? (last?.[seat]?.townPts != null ? { me: last[seat].townPts, foe: last[1 - seat].townPts } : null);
  if (!pts) return '';
  const num = (v) => Math.floor(v).toLocaleString(o.lang === 'en' ? 'en' : 'de');
  const side = (cls, name) => `<div class="sv-sc ${cls}"><span>${esc(name)}</span><b>${num(pts[cls])}</b>${o.goal ? `<i><u style="width:${Math.min(100, (100 * pts[cls]) / o.goal)}%"></u></i>` : ''}</div>`;
  const says = [o.lines?.swing, o.lines?.near, o.lines?.today].filter(Boolean); // the mode Classic (probe.js): what decided the match, how close it was, the score of the day
  return (says.length ? `<div class="sv-says">${says.map((s, i) => `<p${i ? '' : ' class="first"'}>${esc(s)}</p>`).join('')}</div>` : '') + `<section class="sv-score"><h3>${esc(t.pts)}</h3><div>${side('me', o.meName || t.you2)}${side('foe', o.foeName || t.foe)}</div></section>`;
}

/** o: { lang, kind: 'won'|'lost'|'over', me, foe (flat tables), meName, foeName, secs, onAgain, onMenu, onReplay, onField }. */
export function showMatchEnd(o) {
  hideMatchEnd();
  const t = L(o.lang);
  endEl = document.createElement('div');
  endEl.id = 'svEnd';
  endEl.className = `sv-over sv-end ${o.kind}${o.players ? ' sv-p4' : ''}`;
  endEl.setAttribute('role', 'dialog');
  endEl.setAttribute('aria-modal', 'true');
  const title = o.kind === 'won' ? t.victory : o.kind === 'lost' ? t.defeat : t.over;
  endEl.innerHTML = `<div class="sv-wrap"><header class="sv-ehead"><h1>${esc(title)}</h1><div class="sv-sub">${esc(o.foeName ? `${t.vs} ${o.foeName}` : '')} · ${esc(t.duration)} ${dur(o.secs, o.lang)}</div></header><div class="sv-body">${o.series?.length > 1 ? `<div class="sv-tabs" role="tablist"><button type="button" class="sv-tab on" role="tab" data-tab="num">${o.lang === 'de' ? 'Zahlen' : 'Numbers'}</button><button type="button" class="sv-tab" role="tab" data-tab="hist">${o.lang === 'de' ? 'Verlauf' : 'Timeline'}</button></div>` : ''}<div id="svNum">${scoreBlock(o, t)}${matchBody(o)}</div><div id="svHist" hidden></div></div>` +
    `<footer class="sv-foot"><span class="sv-note" id="svAgainNote"></span>${o.onAgain ? `<button type="button" class="sv-b main" id="svAgain">${esc(t.again)}</button>` : ''}${o.onOther ? `<button type="button" class="sv-b" id="svOther">${esc(o.lang === 'de' ? 'Fraktion wechseln' : 'Change faction')}</button>` : ''}${o.readonly ? '' : `<button type="button" class="sv-b" id="svReplay">${esc(t.replay)}</button><button type="button" class="sv-b" id="svField">${esc(t.field)}</button>`}<button type="button" class="sv-b" id="svMenu">${esc(o.readonly ? t.backHist : t.menu)}</button></footer></div>`;
  document.body.appendChild(endEl);
  const on = (id, fn) => { const b = endEl.querySelector(id); if (b) b.onclick = () => { fn?.(); }; };
  on('#svAgain', () => { if (!o.keep) hideMatchEnd(); o.onAgain(); }); // against a human the page stays: the rematch needs both and nobody is pulled away
  on('#svOther', () => { if (!o.keep) hideMatchEnd(); o.onOther(); });
  on('#svReplay', () => { hideMatchEnd(); o.onReplay?.(); });
  on('#svField', () => { hideMatchEnd(); o.onField?.(); });
  on('#svMenu', () => { if (o.readonly) hideMatchEnd(); o.onMenu?.(); });
  let wired = false;
  endEl.querySelectorAll('.sv-tab').forEach((b) => {
    b.onclick = () => {
      const hist = b.dataset.tab === 'hist';
      endEl.querySelectorAll('.sv-tab').forEach((x) => x.classList.toggle('on', x === b));
      endEl.querySelector('#svNum').hidden = hist;
      if (!hist) fitNum();
      const h = endEl.querySelector('#svHist');
      h.hidden = !hist;
      if (hist && !wired) { wired = true; wireHistory(h, o.series, { lang: o.lang, seat: o.seat, events: o.events, meName: o.meName, foeName: o.foeName }); }
    };
  });
  paintStages(endEl);
  fitNum(); requestAnimationFrame(fitNum); setTimeout(fitNum, 400);
  (endEl.querySelector('#svAgain') || endEl.querySelector('#svMenu')).focus();
}
/** The numbers page has to fit on one screen without scrolling (Ben 19.12.2026): if its content is taller than the room it gets, it is shrunk by that ratio (CSS zoom through --fit). */
function fitNum() {
  const n = endEl?.querySelector('#svNum');
  if (!n || n.hidden) return;
  n.style.setProperty('--fit', '1');
  const f = n.scrollHeight > n.clientHeight + 1 ? Math.max(0.55, (n.clientHeight / n.scrollHeight) * 0.99) : 1;
  n.style.setProperty('--fit', String(f));
}
addEventListener('resize', () => fitNum());
/** Against a human: shows who asked for a rematch. st: { lang, foeName, mine, theirs, foeGone }. Only changes the footer, the page stays as it is. */
export function setMatchAgain(st) {
  if (!endEl) return;
  const t = L(st.lang), b = endEl.querySelector('#svAgain'), note = endEl.querySelector('#svAgainNote');
  if (!b || !note) return;
  const n = st.foeName || '', fill = (s) => s.replace('{n}', n);
  b.disabled = !!st.foeGone && !st.mine;
  b.classList.toggle('main', !st.mine);
  b.textContent = st.mine ? fill(t.againWait) : st.theirs ? t.againAccept : t.again;
  note.textContent = st.foeGone ? fill(t.againGone) : st.mine ? fill(t.againMine) : st.theirs ? fill(t.againOffer) : '';
  note.classList.toggle('on', !!note.textContent);
}

export function hideMatchEnd() { if (endEl) { endEl.remove(); endEl = null; } }
export const matchEndOpen = () => !!endEl;
