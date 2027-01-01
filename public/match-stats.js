// match-stats.js - Kennzahlen eines Matches aus dem Stand der Simulation (rt.js, b.st). Reine Rechnung, ohne DOM und ohne Netz.
// Das Ergebnis ist eine flache Tabelle { Schluessel: Zahl } je Seite. Beide Browser rechnen sie aus demselben Log und kommen auf
// dieselben Zahlen; der Server zaehlt sie nur, wenn beide Meldungen gleich sind (src/game-room.ts, src/stats.ts).
//
// Schluessel:
//   g.time   Matchdauer in Sekunden          g.income  Geld durch Einnahmen         g.oilsales  Geld durch Oel-Verkauf
//   g.spent  Geld ausgegeben                 g.workers Arbeiter eingestellt          g.oilmade   Oel gefoerdert
//   g.oilsold Oel verkauft                   g.oilused Oel verbraucht                g.dmg       Schaden gesamt
//   g.kills  Abschuesse gesamt               g.lost    eigene Einheiten verloren     g.units     Einheiten gespawnt
//   g.forts  Befestigungen gebaut            g.strikes Luftschlaege                  g.builds    Gebaeude (Hof)
//   g.smug   bezahlte Lieferungen              g.smugpay Umsatz der Schmuggler        g.extorted  Geld erpresst (nur Kartell)
//   b.<karte> bestellt (netto)   s.<karte> an der Kaserne erschienen   f.<karte> Befestigung gesetzt
//   k.<karte> Abschuesse   d.<karte> Schaden   l.<karte> verloren
//   m.* (nur in der Summe: Hoechstwert eines Matches, kein Zaehler)
import { startOf, RT, own } from './rt.js';
import { spentOf } from './ledger.js';
import { isTacNew } from './tac-new.js';
import { UNIT_CARDS, FORT_CARDS } from './rt-cards.js';

const CARDS = new Set([...UNIT_CARDS, ...FORT_CARDS, 'mgx']);
const r = (v) => Math.round(v);

/** Flat statistics of one player at the current state of the match (one against one: of a side). */
export function flatStats(b, team) {
  const st = b.st;
  const out = {};
  const add = (k, v) => { v = r(v); if (v) out[k] = (out[k] ?? 0) + v; };
  // totals per card: what already left the match plus what is still in it
  const by = {};
  for (const [k, c] of Object.entries(st.byCard[team] ?? {})) by[k] = { ...c };
  for (const u of b.units) {
    if (own(u) !== team || !u.card) continue;
    const c = (by[u.card] ??= { dmg: 0, kills: 0, lost: 0 });
    const s = b.stat[u.id];
    if (s) { c.dmg += s.dmg; c.kills += s.kills; }
    if (u.dead && !u.home) c.lost += 1;
  }
  let dmg = 0, kills = 0, lost = 0;
  for (const [k, c] of Object.entries(by)) {
    if (!CARDS.has(k) || k === 'mgx') continue;
    add('k.' + k, c.kills); add('d.' + k, c.dmg); add('l.' + k, c.lost);
    dmg += c.dmg; kills += c.kills; lost += c.lost;
  }
  let units = 0, forts = 0, builds = 0;
  for (const [k, n] of Object.entries(st.bought[team] ?? {})) add('b.' + k, Math.max(0, n));
  for (const [k, n] of Object.entries(st.spawned[team] ?? {})) { add('s.' + k, n); units += n; }
  for (const [k, n] of Object.entries(st.placed[team] ?? {})) {
    if (k === 'emp' || k === 'gunship' || k === 'nuke' || isTacNew(k)) continue;
    if (k === 'strike') add('g.strikes', n);
    else if (FORT_CARDS.includes(k)) { add('f.' + k, n); forts += n; }
    else builds += n;
  }
  add('g.time', b.tick / 60);
  add('g.income', st.income[team]);
  add('g.oilsales', st.oilSales[team]);
  // spent = start money + all income + cheat money - what is left (refunds are already in what is left)
  add('g.spent', spentOf(b, team, startOf(b)));
  add('g.workers', st.hired[team]);
  add('g.smug', st.smug?.[team] ?? 0); add('g.smugpay', st.smugPay?.[team] ?? 0); add('g.extorted', st.extorted?.[team] ?? 0); // the Cartel: smugglers through, their takings, money extorted
  add('g.oilmade', st.oilMade[team]);
  add('g.oilsold', st.oilSold[team]);
  add('g.oilused', st.oilUsed[team]);
  add('g.dmg', dmg); add('g.kills', kills); add('g.lost', lost);
  add('g.units', units); add('g.forts', forts); add('g.builds', builds);
  return out;
}

/** Both teams of a match: [flat team 0, flat team 1]. */
export const matchStats = (b) => [0, 1].map((side) => {
  const flat = flatStats(b, side);
  if (b.duo) for (const [k, v] of Object.entries(flatStats(b, side + 2))) if (k !== 'g.time') flat[k] = (flat[k] ?? 0) + v; // two against two: the partners together
  return flat;
});

/** Keys whose total is the highest value of one match, not the sum. */
const MAX_KEYS = ['g.dmg', 'g.kills', 'g.income', 'g.units', 'g.oilmade', 'g.lost'];

/** Adds the flat statistics of one match to the running totals (sums, and m.<key> = best single match). */
export function addTotals(total, flat) {
  const t = { ...total };
  for (const [k, v] of Object.entries(flat)) {
    if (!Number.isFinite(v) || v < 0) continue;
    t[k] = (t[k] ?? 0) + v;
    if (MAX_KEYS.includes(k)) t['m.' + k.slice(2)] = Math.max(t['m.' + k.slice(2)] ?? 0, v);
  }
  return t;
}

/** What the server accepts as statistics of one seat: a flat table of known-looking keys and sane numbers. Anything else is dropped. */
export function cleanFlat(x) {
  const out = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(x)) {
    if (++n > 120) break;
    if (!/^[gbsfkdl]\.[a-z0-9]{1,12}$/.test(k)) continue;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e12) continue;
    out[k] = Math.round(v);
  }
  return out;
}

/** The same table as text with sorted keys: two browsers agree when the texts are equal. */
export const canon = (flat) => JSON.stringify(Object.keys(flat).sort().map((k) => [k, flat[k]]));
