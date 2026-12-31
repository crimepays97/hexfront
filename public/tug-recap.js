// tug-recap.js - what the end screen of "Tauziehen" tells (new rules, b.tug.v2): the front over time with its turning point and one strong move per side.
// Display data only: b.recap and b.stat[..].by are read by no rule and are not part of the check sum (tug-sum.js), so both browsers play as without them.
import { UNITS } from './sim.js';

/** rtAdvance takes a sample every RECAP_TICKS ticks (5 s). */
export const RECAP_TICKS = 300;
const BACK = 4; // samples (20 s) the turning point looks back
const EDGE = 0.03; // this far over the middle counts as leading

/** The middle between the two foremost ground units, 0 (house of side 0) to 1; `last` while nobody is out. */
function frontOf(b, last) {
  let a = -Infinity, c = Infinity;
  for (const u of b.units) {
    if (u.dead || u.born === undefined || UNITS[u.t].air) continue;
    if (u.team === 0) a = Math.max(a, u.x); else c = Math.min(c, u.x);
  }
  if (a === -Infinity && c === Infinity) return last;
  return Math.max(0, Math.min(1, ((a === -Infinity ? 0 : a) + (c === Infinity ? b.w : c)) / 2 / b.w));
}
const sample = (b, last) => ({ tick: b.tick, f: frontOf(b, last), lost: [...b.tug.lost], tier: [...b.tug.tier], keep: (b.tug.keep ?? []).map((k) => k.level), fire: b.tug.trench.map((x) => x.until) });
/** A new array every time: copies and previews of the state share the old one. */
export function noteRecap(b) {
  const list = (b.recap ?? []).filter((s) => s.tick < b.tick);
  b.recap = [...list, sample(b, list.at(-1)?.f ?? 0.5)];
}
/** The samples up to now, the current state at the end. */
export function samplesOf(b) {
  const list = (b.recap ?? []).filter((s) => s.tick < b.tick);
  return [...list, sample(b, list.at(-1)?.f ?? 0.5)];
}

/** Where the match turned: the last time the winner took the lead and kept it; else their biggest push. null: nothing to show. `winner` null: a draw. */
export function turningPoint(list, winner) {
  let lead = null, at = -1;
  for (let i = 0; i < list.length; i++) {
    const now = list[i].f > 0.5 + EDGE ? 0 : list[i].f < 0.5 - EDGE ? 1 : null;
    if (now === null || now === lead) continue;
    if (winner !== null) at = now === winner && lead !== null ? i : -1;
    lead = now;
  }
  if (at >= 0) return { i: at, from: Math.max(0, at - BACK), kind: 'lead', team: winner };
  let best = 0.1, push = null;
  for (let i = 1; i < list.length; i++) {
    const from = Math.max(0, i - BACK), gain = list[i].f - list[from].f;
    const team = winner ?? (gain >= 0 ? 0 : 1), d = team === 0 ? gain : -gain;
    if (d > best) { best = d; push = { i, from, kind: 'push', team }; }
  }
  return push;
}

/** The strongest thing a side did, from the counted hits: { src: card key | 'trench' | 'keep' | 'brk', kills, dmg } or { src, sent }; null when it did nothing. */
export function strongMove(b, team) {
  const sum = new Map();
  for (const [id, s] of Object.entries(b.stat)) {
    const m = /^(trench|keep|brk)([01])$/.exec(id);
    const [side, src] = m ? [+m[2], m[1]] : s.by ?? [];
    if (side !== team) continue;
    const o = sum.get(src) ?? { src, kills: 0, dmg: 0 };
    o.kills += s.kills; o.dmg += s.dmg;
    sum.set(src, o);
  }
  const best = [...sum.values()].sort((p, q) => q.kills - p.kills || q.dmg - p.dmg)[0];
  if (best && (best.kills > 0 || best.dmg >= 1)) return { ...best, dmg: Math.round(best.dmg) };
  const [src, sent] = Object.entries(b.st?.spawned?.[team] ?? {}).sort((p, q) => q[1] - p[1])[0] ?? [];
  return sent ? { src, sent } : null;
}

const W = {
  de: { you: 'Du', move: (who) => (who === null ? 'Dein starker Zug' : `Starker Zug · ${who}`), trench: 'Brandgraben', keep: 'Wallwerk', brk: 'Mauerbrecher',
    kills: (n) => `${n} Gegner ausgeschaltet`, dmg: (n) => `${n} Schaden`, sent: (n) => `${n} ins Feld geschickt`,
    curve: 'Verlauf: wer vorne lag', up: 'Du vorne', down: (who) => `${who} vorne`,
    lead: (who) => (who === null ? 'Du hast die Führung übernommen und nicht mehr abgegeben.' : `Führung übernommen und nicht mehr abgegeben: ${who}.`),
    push: (who) => (who === null ? 'Dein größter Vorstoß.' : `Größter Vorstoß: ${who}.`),
    lost: (mine, who, theirs) => `Verluste in den 20 s davor: du ${mine} $, ${who} ${theirs} $.`,
    fire: (who) => (who === null ? 'Kurz davor hattest du den Brandgraben gezündet.' : `Kurz davor, ${who}: Brandgraben gezündet.`),
    tier: (who, n) => (who === null ? `Kurz davor hattest du Stufe ${n} freigekauft.` : `Kurz davor, ${who}: Stufe ${n} freigekauft.`),
    built: (who, n) => (who === null ? `Kurz davor war dein Haus auf Stufe ${n} ausgebaut.` : `Kurz davor, ${who}: Haus auf Stufe ${n} ausgebaut.`) },
  en: { you: 'You', move: (who) => (who === null ? 'Your strong move' : `${who}'s strong move`), trench: 'Fire trench', keep: 'Ramparts', brk: 'Wall breaker',
    kills: (n) => `${n} ${n === '1' ? 'enemy' : 'enemies'} taken out`, dmg: (n) => `${n} damage`, sent: (n) => `${n} sent into the field`,
    curve: 'Course of the match: who was ahead', up: 'You ahead', down: (who) => `${who} ahead`,
    lead: (who) => (who === null ? 'You took the lead and kept it.' : `${who} took the lead and kept it.`),
    push: (who) => (who === null ? 'Your biggest push.' : `${who}'s biggest push.`),
    lost: (mine, who, theirs) => `Losses in the 20 s before: you $${mine}, ${who} $${theirs}.`,
    fire: (who) => (who === null ? 'Shortly before, you had lit your fire trench.' : `Shortly before, ${who} had lit the fire trench.`),
    tier: (who, n) => (who === null ? `Shortly before, you had unlocked tier ${n}.` : `Shortly before, ${who} had unlocked tier ${n}.`),
    built: (who, n) => (who === null ? `Shortly before, your house had reached stage ${n}.` : `Shortly before, ${who}'s house had reached stage ${n}.`) },
};

/** The line under the mark: time, who turned it, what the samples show for the 20 s before. */
export function turnText(list, turn, team, foe, lang) {
  const t = W[lang], a = list[turn.from], b = list[turn.i], s = turn.team, who = s === team ? null : foe;
  const sec = Math.floor(b.tick / 60), money = (side) => Math.round(b.lost[side] - a.lost[side]).toLocaleString(lang);
  const lit = b.fire[s] > a.fire[s] ? t.fire(who) : '';
  const extra = lit || (b.tier[s] > a.tier[s] ? t.tier(who, b.tier[s]) : (b.keep[s] ?? 0) > (a.keep[s] ?? 0) ? t.built(who, b.keep[s]) : '');
  return [`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} · ${t[turn.kind](who)}`, t.lost(money(team), foe, money(1 - team)), extra].filter(Boolean).join(' ');
}

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The part of the end screen below the buttons. name(src): the name of a card; colors: of the viewer's side and the other one. */
export function recapHtml(b, { team, winner, foe, lang, name, colors }) {
  const t = W[lang], list = samplesOf(b), end = list.at(-1).tick || 1, turn = turningPoint(list, winner);
  const x = (s) => ((s.tick / end) * 300).toFixed(1), y = (s) => ((1 - (team ? 1 - s.f : s.f)) * 80).toFixed(1);
  const line = [`0,40`, ...list.map((s) => `${x(s)},${y(s)}`)].join(' ');
  const moves = [team, 1 - team].map((side) => {
    const m = strongMove(b, side);
    if (!m) return '';
    const n = (v) => v.toLocaleString(lang), what = m.src === 'trench' || m.src === 'keep' || m.src === 'brk' ? t[m.src] : name(m.src);
    const did = m.sent ? t.sent(n(m.sent)) : m.kills ? t.kills(n(m.kills)) : t.dmg(n(m.dmg));
    return `<li data-side="${side}" style="border-color:${colors[side === team ? 0 : 1]}"><small>${esc(t.move(side === team ? null : foe))}</small><b>${esc(what)}</b><span>${esc(did)}</span></li>`;
  }).join('');
  const mark = turn ? `<line class="tg-mark" x1="${x(list[turn.i])}" x2="${x(list[turn.i])}" y1="0" y2="80"/>` : '';
  return (moves ? `<ol class="tg-moves">${moves}</ol>` : '')
    + `<figure class="tg-curve"><figcaption>${t.curve}</figcaption><div><svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="${t.curve}">`
    + `<rect width="300" height="40" style="fill:${colors[0]}"/><rect y="40" width="300" height="40" style="fill:${colors[1]}"/><line x1="0" x2="300" y1="40" y2="40"/><polyline points="${line}"/>${mark}</svg>`
    + `<small class="tg-up-side">${t.up}</small><small class="tg-down-side">${esc(t.down(foe))}</small></div>`
    + (turn ? `<p class="tg-turn"><i></i>${esc(turnText(list, turn, team, foe, lang))}</p>` : '') + '</figure>';
}

const COUNT = { de: ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs'], en: ['', '', 'two', 'three', 'four', 'five', 'six'] };
/** "Ada 7 : 6 Bob · Bob has won the last two"; pair: { w: [wins of seat 0, of seat 1], last: seat, run } from the room. */
export function pairLine(pair, names, team, lang) {
  if (!pair) return '';
  const n = (s) => names[s] || (lang === 'de' ? 'Gegner' : 'Opponent'), who = n(pair.last), k = COUNT[lang][pair.run] ?? pair.run;
  const run = lang === 'de' ? (pair.run > 1 ? `${who} hat die letzten ${k} gewonnen` : `${who} hat die letzte Partie gewonnen`) : (pair.run > 1 ? `${who} has won the last ${k}` : `${who} won the last match`);
  return `${n(team)} ${pair.w[team]} : ${pair.w[1 - team]} ${n(1 - team)} · ${run}`;
}
