// match-info.js - what the info window shows in the new "Classic" while the mouse is over the score box, over the timer of the supply crate under it, or over the badge of a player
// (Bene 27.12.2026). Same kind of sheet as money-info.js. Only what the player may know: nothing about the enemy's money, units or free points.
import { DT } from './sim.js';
import { zoomStyle } from './avatars.js';
import { RT } from './rt.js';
import { HOUSE, goalOf } from './houses.js';
import { KO, koLeft } from './ko.js';
import { LOOT, PROBE, pointsMult } from './probe.js';
import { sitPay } from './situation.js';
import { commander } from './type-levels.js';
import { DIFF_TXT, FACTIONS, LORE, logoSvg } from './factions.js';
import { crateLine, dropState, lootName, lootScene } from './probe-ui.js';
import { FACE } from './commander-ui.js';
import { sceneUrl } from './hotbar.js';
import { clock } from './situation-ui.js';

const T = {
  de: {
    score: 'Punktestand', you: 'Du', foe: 'Gegner', goal: 'Ziel', pay: 'Nächste Auszahlung', ps: (n) => `${n} Häuser`, more: (p, m) => `ab ${p} % der Häuser × ${m}`, left: 'Restzeit', played: 'Spielzeit', half: (p, m) => `über ${p} % der Häuser + ${m} % Einkommen`, win: 'Sieg bei diesem Stand', lose: 'Niederlage bei diesem Stand', never: 'offen',
    ko: 'K.O.', koHow: `alle Häuser ${KO.secs} s halten`,
    crate: 'Versorgungskiste', next: 'Landet in', lies: 'Liegt noch', in: 'Inhalt', can: 'Mögliche Inhalte', how: 'Erobern', howT: `${PROBE.drop.hold} s allein dort stehen`, then: 'Danach alle', min: 'min', stay: 'Bleibt liegen', know: `Ort und Inhalt siehst du ${PROBE.drop.warn} s vor der Landung.`,
    cmd: 'Commander', cmdMax: 'höchste Stufe', xp: 'Erfahrung', diff: 'Fraktion zu spielen', rec: 'Gegen Spieler', bots: 'Gegen Bots', rate: 'Siegquote', wl: (w, l) => `${w} S · ${l} N`, form: 'Letzte Spiele', rank: 'Rang', place: (n, r) => `Platz ${n} · ${r}`, need: (n) => `noch ${n} Spiele`, fav: 'Meist gespielt', vs: 'Direkter Vergleich', today: 'Heute in diesem Raum',
    guest: 'Spielt ohne Konto, darum gibt es keine Bilanz.', noGames: 'Noch keine gewerteten Spiele.', bot: 'Computergegner', lv: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer', veryhard: 'Sehr schwer' }, W: 'S', L: 'N', self: 'Das bist du', opp: 'Dein Gegner', wait: 'Bilanz wird geladen …',
  },
  en: {
    score: 'Score', you: 'You', foe: 'Enemy', goal: 'Goal', pay: 'Next payout', ps: (n) => `${n} houses`, more: (p, m) => `above ${p} % of the houses × ${m}`, left: 'Time left', played: 'Match time', half: (p, m) => `above ${p} % of the houses + ${m} % income`, win: 'Win at this rate', lose: 'Defeat at this rate', never: 'open',
    ko: 'K.O.', koHow: `hold every house for ${KO.secs} s`,
    crate: 'Supply crate', next: 'Lands in', lies: 'Gone in', in: 'Content', can: 'Possible contents', how: 'Capture', howT: `stand there alone for ${PROBE.drop.hold} s`, then: 'After that every', min: 'min', stay: 'Stays for', know: `You see place and content ${PROBE.drop.warn} s before the landing.`,
    cmd: 'Commander', cmdMax: 'highest level', xp: 'Experience', diff: 'Faction to play', rec: 'Against players', bots: 'Against bots', rate: 'Win rate', wl: (w, l) => `${w} W · ${l} L`, form: 'Last matches', rank: 'Rank', place: (n, r) => `Place ${n} · ${r}`, need: (n) => `${n} matches to go`, fav: 'Most played', vs: 'Head to head', today: 'Today in this room',
    guest: 'Plays without an account, so there is no record.', noGames: 'No counted matches yet.', bot: 'Computer opponent', lv: { easy: 'Easy', medium: 'Medium', hard: 'Hard', veryhard: 'Very hard' }, W: 'W', L: 'L', self: 'This is you', opp: 'Your opponent', wait: 'Loading the record …',
  },
};
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const row = (k, v, c = '') => `<div class="ct-row${c ? ' ' + c : ''}"><span>${k}</span><b>${v}</b></div>`, head = (k, v = '') => `<div class="mi-h"><span>${k}</span><b>${v}</b></div>`;
const kit = (lang) => { const l = lang === 'de' ? 'de' : 'en', loc = l === 'de' ? 'de-DE' : 'en-US'; return { l, t: T[l], num: (v, d = 0) => v.toLocaleString(loc, { maximumFractionDigits: d }) }; };

/** Points a side gets at the next tick of the 20 s ticker with the houses it holds now (the sum in houseStep). */
export const payOf = (b, t) => ((b.hz?.v ?? b.hz?.n)?.[t] ?? 0) * HOUSE.pts * HOUSE.every * (b.hz?.mult?.[t] ?? 1) * pointsMult(b) * sitPay(b);
/** Seconds until the next payout. */
export const payIn20 = (b) => { const n = Math.round(HOUSE.every / DT); return Math.ceil((n - (b.tick % n)) * DT); };
/** Who reaches the goal first if the houses stay as they are, and in how many seconds; null when nobody does before the time is up. */
export function outlook(b) {
  const every = HOUSE.every, first = payIn20(b), goal = goalOf(b), left = b.alt ? 1e9 : (RT.timeLimit - b.tick) * DT; // the new "Classic" has no time limit
  const secs = [0, 1].map((t) => { const p = b.hz?.mult?.[t] === undefined ? 0 : ((b.hz.v ?? b.hz.n)[t] * HOUSE.pts * every * b.hz.mult[t] * pointsMult(b)); return p > 0 ? first + Math.max(0, Math.ceil((goal - b.town[t]) / p) - 1) * every : Infinity; });
  const team = secs[0] === secs[1] ? -1 : secs[0] < secs[1] ? 0 : 1;
  return team < 0 || secs[team] > left ? null : { team, secs: secs[team] };
}
export function scoreInfo(b, me, lang) {
  const { t, num } = kit(lang), foe = 1 - me, n = b.hz?.n ?? [0, 0], o = outlook(b), k = koLeft(b); // who holds the square stands at its statue (sit-info.js)
  const [hi, lo] = HOUSE.bonus, own = 'mi-own', his = 'mi-his';
  return { card: 'score', title: t.score, lang, sheet: head(t.goal, num(goalOf(b))) + row(t.you, num(Math.floor(b.town[me])), own) + row(t.foe, num(Math.floor(b.town[foe])), his) +
    head(t.pay, `${payIn20(b)} s`) + row(`${t.you} (${t.ps(n[me])})`, `+ ${num(payOf(b, me))}`, own) + row(`${t.foe} (${t.ps(n[foe])})`, `+ ${num(payOf(b, foe))}`, his) +
    (b.alt ? `<div class="mi-sub"><span>${t.half(50, num(RT.bonus * 100))}</span></div>` : `<div class="mi-sub"><span>${t.more(lo[0] * 100, num(lo[1], 1))}, ${t.more(hi[0] * 100, num(hi[1], 1)).replace(/^\D+/, '').replace(/ (der Häuser|of the houses)/, '')}</span></div>`) + // the new "Classic": income instead of points (halfOf in houses.js)
    (b.alt ? head(t.played, clock(b.tick * DT)) : head(t.left, clock(Math.max(0, (RT.timeLimit - b.tick) * DT)))) + row(o && o.team !== me ? t.lose : t.win, o ? clock(o.secs) : t.never) + row(t.ko, k ? clock(k.secs) : t.koHow, k ? (k.team === me ? own : his) : '') };
}
export function dropInfo(b, me, lang, { fac, cardName }) {
  const { l, t } = kit(lang), s = dropState(b, me), d = s.d, D = PROBE.drop, who = s.who, name = (k) => lootName(k, l, fac, 1, cardName);
  const rest = row(t.how, t.howT) + row(t.stay, `${D.stay} s`) + row(t.then, `${D.every} ${t.min}`);
  if (!d) return { card: 'drop0', title: t.crate, lang, sheet: row(t.next, clock(s.left)) + rest + head(t.can) + LOOT.map((k) => `<div class="mi-sub"><span>${name(k)}</span></div>`).join('') + `<p class="mi-p">${t.know}</p>` };
  return { card: 'drop1', title: t.crate, lang, sheet: `<div class="mi-pic" style="background-image:url(${lootScene(d.key, fac)})"></div>` + (who ? `<div class="mi-who${who === 'me' ? ' mi-me' : who === 'foe' ? ' mi-foe' : ''}">${crateLine(b, me, l)}</div>` : '') + row(s.down ? t.lies : t.next, clock(s.left)) + `<div class="ct-row mi-wide"><span>${t.in}</span><b>${name(d.key)}</b></div>` + rest };
}
/** p: the seat; s: { names, bots, botLv, avatars, accounts, cards, series } of the session. */
export function playerInfo(b, me, p, lang, s) {
  const { l, t, num } = kit(lang), own = p === me, f = b.factions?.[p], F = FACTIONS[f], c = commander(b, p), bot = !!s.bots?.[p], r = s.cards?.[p] ?? null, cry = (w, n) => (w + n ? `${num((100 * w) / (w + n))} %` : '–');
  const pic = s.avatars?.[p] || sceneUrl(FACE[f] ?? 'ak'), color = f === 'cartel' ? '#e4e6ea' : F?.color;
  let html = `<div class="mi-top"><i><s style="background-image:url(${esc(pic)});${zoomStyle(pic)}"></s></i><div><div class="mi-who ${own ? 'mi-me' : 'mi-foe'}">${own ? t.self : t.opp}</div>${F ? `<div class="mi-fac" style="--fc:${color}">${logoSvg(f)}<b>${esc(F[l].name)}</b></div>` : ''}<div class="mi-dim">${t.diff}: ${DIFF_TXT[l][LORE[f]?.diff] ?? '–'}</div></div></div>`;
  html += row(t.cmd, `${l === 'de' ? 'Stufe' : 'Level'} ${c.lv}`) + (own ? row(t.xp, c.next === null ? t.cmdMax : `${num(c.xp)} / ${num(c.next)}`) : '');
  const day = s.series && s.series[0] + s.series[1] > 0 ? row(t.today, `${s.series[p]} : ${s.series[1 - p]}`) : '';
  if (bot) html += head(t.bot, t.lv[s.botLv?.[p]] ?? '') + day;
  else if (!s.accounts?.[p]) html += day + `<p class="mi-p">${t.guest}</p>`;
  else if (!r) html += day + `<p class="mi-p">${t.wait}</p>`;
  else {
    const games = r.w + r.l + r.bw + r.bl;
    if (r.w + r.l) html += head(t.rec, cry(r.w, r.l)) + row(t.wl(r.w, r.l), `<u class="mi-bar"><s style="width:${Math.round((100 * r.w) / (r.w + r.l))}%"></s></u>`);
    if (r.bw + r.bl) html += row(t.bots, `${t.wl(r.bw, r.bl)} · ${cry(r.bw, r.bl)}`);
    if (r.form?.length) html += row(t.form, r.form.map((w) => `<em class="${w ? 'w' : 'l'}">${w ? t.W : t.L}</em>`).join(''), 'mi-form');
    if (r.games) html += row(t.rank, r.place ? t.place(r.place, num(r.rating)) : t.need(r.need));
    if (r.fav && FACTIONS[r.fav]) html += row(t.fav, esc(FACTIONS[r.fav][l].name));
    if (r.vs && r.vs[0] + r.vs[1]) html += row(t.vs, `${r.vs[0]} : ${r.vs[1]}`);
    html += day + (games ? '' : `<p class="mi-p">${t.noGames}</p>`);
  }
  return { card: 'pl' + p, title: esc(s.names?.[p] || (bot ? t.bot : own ? t.you : t.foe)), lang, sheet: html };
}
/** What the mouse is over: 'me' / 'foe' (a badge or a name), 'drop', 'score' or null. */
export function matchHover(doc = document) {
  const box = doc.getElementById('scorebox'); if (!box || !box.matches(':hover')) return null;
  const e = box.querySelector('.cm-b:hover,.sc-nm:hover'); if (e) return e.classList.contains('foe') ? 'foe' : 'me';
  return box.querySelector('#dropCard:hover') ? 'drop' : 'score';
}
