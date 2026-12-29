// stats-filter.js - Filter und Auswertung der Spiele-Historie eines Spielers (reine Rechnung, ohne DOM und Netz).
// Eine Zeile = ein gezaehltes Spiel, wie /api/stats/matches sie liefert (src/stats.ts HistoryRow):
//   { id, ts, opp, oppUid, won, kind ('human' | 'bot:<stufe>'), dur (s), fac, oppFac, ver, flat (Kennzahlen, match-stats.js) | null, has, seat, ranked, rdelta, rafter }
// Spiele von vor der Historie haben flat === null: sie zaehlen als Sieg/Niederlage, aber nicht in den Summen.
import { addTotals } from './match-stats.js';

export const DAY = 86400000;
export const DEFAULT_FILTER = { period: 'all', foe: 'all', result: 'all', fac: 'all', oppFac: 'all', ver: 'all', dur: 'all', opp: '', rank: 'all' };
/** Matches shorter than SHORT_S seconds are "short", longer than LONG_S "long". */
export const SHORT_S = 300, LONG_S = 720;

/** Is any filter set? */
export const isFiltered = (f) => Object.keys(DEFAULT_FILTER).some((k) => (f[k] ?? DEFAULT_FILTER[k]) !== DEFAULT_FILTER[k]);

/** The rows that pass the filter. `now` and `curVer` (the rules version of today) are parameters so that tests stay exact. */
export function filterRows(rows, f = DEFAULT_FILTER, now = Date.now(), curVer = null) {
  const q = (f.opp || '').trim().toLowerCase();
  const since = f.period === 'today' ? new Date(new Date(now).setHours(0, 0, 0, 0)).getTime() : f.period === '7d' ? now - 7 * DAY : f.period === '30d' ? now - 30 * DAY : 0;
  return rows.filter((m) => {
    if (since && m.ts < since) return false;
    const bot = m.kind.startsWith('bot');
    if (f.foe === 'human' && bot) return false;
    if (f.foe === 'bot' && !bot) return false;
    if (f.foe && f.foe.startsWith('bot:') && m.kind !== f.foe) return false;
    if (f.rank === 'ranked' && !m.ranked) return false;
    if (f.rank === 'unranked' && m.ranked) return false;
    if (f.result === 'won' && !m.won) return false;
    if (f.result === 'lost' && m.won) return false;
    if (f.fac !== 'all' && m.fac !== f.fac) return false;
    if (f.oppFac !== 'all' && m.oppFac !== f.oppFac) return false;
    if (f.ver === 'current' && curVer != null && m.ver !== curVer) return false;
    if (f.dur === 'short' && !(m.dur > 0 && m.dur < SHORT_S)) return false;
    if (f.dur === 'mid' && !(m.dur >= SHORT_S && m.dur <= LONG_S)) return false;
    if (f.dur === 'long' && !(m.dur > LONG_S)) return false;
    if (q && !(bot ? m.kind.slice(4) : m.opp).toLowerCase().includes(q)) return false;
    return true;
  });
}

/** A profile in the shape of FullProfile (src/stats.ts) from rows, so that the existing page code can show it. Rows are newest first. */
export function aggregate(rows) {
  const asc = [...rows].sort((a, b) => a.ts - b.ts);
  const p = { wins: 0, losses: 0, botWins: 0, botLosses: 0, totals: {}, opponents: [], streak: { current: 0, best: 0 }, fastestWin: 0, longest: 0, playedSecs: 0, recent: [], detailed: 0 };
  const opp = new Map();
  let cur = 0;
  for (const m of asc) {
    const bot = m.kind.startsWith('bot');
    if (bot) { if (m.won) p.botWins++; else p.botLosses++; } else if (m.won) p.wins++; else p.losses++;
    const key = bot ? m.kind : m.oppUid ?? 'n:' + m.opp.toLowerCase();
    const o = opp.get(key) ?? { key, name: bot ? m.kind.slice(4) : m.opp, kind: bot ? 'bot' : 'human', wins: 0, losses: 0 };
    if (!bot) o.name = m.opp;
    if (m.won) o.wins++; else o.losses++;
    opp.set(key, o);
    cur = m.won ? cur + 1 : 0;
    p.streak.best = Math.max(p.streak.best, cur);
    if (m.won && m.dur > 0) p.fastestWin = p.fastestWin ? Math.min(p.fastestWin, m.dur) : m.dur;
    p.longest = Math.max(p.longest, m.dur);
    p.playedSecs += m.dur;
    if (m.flat) { p.totals = addTotals(p.totals, m.flat); p.detailed++; }
  }
  p.streak.current = cur;
  p.opponents = [...opp.values()].sort((a, b) => b.wins + b.losses - (a.wins + a.losses)).slice(0, 30);
  p.recent = rows.slice(0, 15).map((m) => ({ ts: m.ts, opp: m.opp, won: m.won, kind: m.kind, dur: m.dur }));
  return p;
}

/** Wins and games per faction. key: 'fac' (my faction) or 'oppFac' (the opponent's). Rows without that faction are left out, and so are matches of Classic (mode 'alt'): other prices, so they say nothing about the balance of the factions. */
export function byFaction(rows, key = 'fac') {
  const by = new Map();
  for (const m of rows) {
    const id = m[key];
    if (!id || m.mode === 'alt') continue;
    const e = by.get(id) ?? { id, games: 0, wins: 0 };
    e.games++; if (m.won) e.wins++;
    by.set(id, e);
  }
  return [...by.values()].map((e) => ({ ...e, rate: e.games ? e.wins / e.games : 0 })).sort((a, b) => b.games - a.games || a.id.localeCompare(b.id));
}

/** One point per match, oldest first: the running win rate of the last `win` matches and the numbers of that match. */
export function trend(rows, win = 10) {
  const asc = [...rows].sort((a, b) => a.ts - b.ts);
  return asc.map((m, i) => {
    const last = asc.slice(Math.max(0, i - win + 1), i + 1);
    const f = m.flat || {};
    return { ts: m.ts, id: m.id, won: m.won, rate: last.filter((x) => x.won).length / last.length, kills: f['g.kills'] ?? 0, income: (f['g.income'] ?? 0) + (f['g.oilsales'] ?? 0), dmg: f['g.dmg'] ?? 0, lost: f['g.lost'] ?? 0, dur: m.dur };
  });
}

/** What can be chosen in the filter bar, taken from the rows. */
export function options(rows) {
  const set = (k) => [...new Set(rows.map((m) => m[k]).filter(Boolean))].sort();
  return { facs: set('fac'), oppFacs: set('oppFac'), vers: [...new Set(rows.map((m) => m.ver).filter((v) => v != null))].sort((a, b) => b - a), bots: [...new Set(rows.filter((m) => m.kind.startsWith('bot')).map((m) => m.kind))].sort() };
}
