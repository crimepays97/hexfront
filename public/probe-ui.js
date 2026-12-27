// probe-ui.js - what the player sees of the mode Classic (probe.js): the row under the score (act and next crate), the label at the crate, the words at the end of
// a match. Symbols, numbers and pictures; the words stand in the hover (title) and for screen readers. Display only; nothing here runs without b.probe.
import { PROBE, actOf, nextActIn, pointsMult } from './probe.js';
import { goalOf } from './houses.js';
import { DT } from './sim.js';
import { CARD_ICON } from './rt-cards.js';
import { icon } from './tablet-icons.js';
import { statIcon } from './stat-icons.js';
import { sceneUrl } from './hotbar.js';
import { CUP, clock } from './situation-ui.js';

const T = {
  de: { act: 'Akt', pts: 'Punkte', from: 'in', drop: 'Abwurf', lies: 'Kiste', free: 'frei', mine: 'du holst sie', foe: 'Gegner holt sie', both: 'umkämpft', gone: 'weg in',
    actT: ['', 'Punkte × 1,5', 'Punkte × 3'],
    warn: 'Versorgungsabwurf in 80 Sekunden', got: 'Abwurf erobert', lost: 'Gegner hat den Abwurf', none: 'Kiste verloren',
    points: 'Siegpunkte', strike: 'Taktikschlag gratis (bis {v} $)', oil: 'Öl', chips: 'Chips', scrap: 'Schrott',
    swingL: 'Minute {m}: In 40 Sekunden {n} Häuser verloren.', swingW: 'Minute {m}: In 40 Sekunden {n} Häuser geholt.', nearL: 'Es fehlten {p} Punkte.', nearW: 'Nur {p} Punkte Vorsprung.', today: 'Heute {a} : {b}' },
  en: { act: 'Act', pts: 'Points', from: 'in', drop: 'Drop', lies: 'Crate', free: 'free', mine: 'you are taking it', foe: 'enemy is taking it', both: 'contested', gone: 'gone in',
    actT: ['', 'Points × 1.5', 'Points × 3'],
    warn: 'Supply drop in 80 seconds', got: 'Drop captured', lost: 'Enemy captured the drop', none: 'Crate lost',
    points: 'victory points', strike: 'Free tactical strike (up to ${v})', oil: 'oil', chips: 'chips', scrap: 'scrap',
    swingL: 'Minute {m}: {n} houses lost within 40 seconds.', swingW: 'Minute {m}: {n} houses taken within 40 seconds.', nearL: 'You were {p} points short.', nearW: 'Only {p} points ahead.', today: 'Today {a} : {b}' },
};
export const probeText = (lang) => T[lang] ?? T.en;
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k]);
const dec = (n, lang) => String(n).replace('.', lang === 'de' ? ',' : '.');

/** What is in the crate, for the player with this faction. `mult`: the factor of the act in which it is taken. */
export function lootName(key, lang, fac, mult = 1, cardName = null) {
  const t = probeText(lang), L = PROBE.loot, n = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), cash = lang === 'de' ? n(L.money.n) + ' $' : '$' + n(L.money.n);
  if (key === 'points') return n(Math.round(L.points.n * mult)) + ' ' + t.points;
  if (key === 'supply') return n(L.supply.oil) + ' ' + t.oil + ', ' + (fac === 'freedom' ? n(L.supply.scrap) + ' ' + t.scrap : n(L.supply.chips) + ' ' + t.chips);
  if (key === 'strike') return fill(t.strike, { v: n(L.strike.n) });
  return (key === 'tank' && L.tank[fac] && cardName?.(L.tank[fac], lang)) || cash;
}

/** The same as symbols and numbers; the tank as its picture. */
export function lootMark(key, lang, fac, mult = 1) {
  const L = PROBE.loot, n = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), cash = (v) => (lang === 'de' ? n(v) + ' $' : '$' + n(v)), tank = L.tank[fac];
  if (key === 'points') return `<b>+${n(Math.round(L.points.n * mult))}</b>${CUP}`;
  if (key === 'supply') return `${statIcon('oil')}<b>+${n(L.supply.oil)}</b>` + (fac === 'freedom' ? `${statIcon('scrap')}<b>+${n(L.supply.scrap)}</b>` : `${statIcon('chips')}<b>+${n(L.supply.chips)}</b>`);
  if (key === 'strike') return `${icon(CARD_ICON.strike, { size: 15 })}<b>−${cash(L.strike.n)}</b>`;
  if (key === 'tank' && tank) return `<span class="lm-u" style="background-image:url(${sceneUrl(tank)})"></span>`;
  return `<b>+${cash(L.money.n)}</b>`;
}

let row = null, tag = null;
const put = (el, h) => { if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } };
const CRATE = () => icon('storage', { size: 15 });

/** The picture of what is in the crate (action scenes that are there already). */
export const lootScene = (key, fac) => (key === 'tank' && PROBE.loot.tank[fac] ? sceneUrl(PROBE.loot.tank[fac]) : `/img/sit/${{ money: 'market', tank: 'market', points: 'last', strike: 'third', supply: 'salvage' }[key]}.webp`);
let dropCard = null;
/** The new "Classic": the next crate in its own small card at the right edge, not in the score box. Before it is announced only the countdown; then the picture,
 *  what is inside, the time and how far a side has taken it. */
/** Where the crate of this moment stands: d (null: not announced yet), down (it lies there), left (seconds until the landing, or until it is gone), who ('' me foe both), part (0..1, the bar of the timer). */
export function dropState(b, me = 0) {
  const D = PROBE.drop, d = b.drop ?? null, k = Math.max(0, Math.ceil((b.tick * DT / 60 - D.first) / D.every)), wait = d ? (d.at - b.tick) * DT : (D.first + k * D.every) * 60 - b.tick * DT, down = !!d && b.tick >= d.at;
  const left = down ? D.stay - (b.tick - d.at) * DT : wait, who = d ? whose(b, d, me) : '';
  return { d, down, left, who, part: down ? (who ? Math.min(1, d.cs / D.hold) : Math.max(0, left / D.stay)) : Math.min(1, Math.max(0, 1 - wait / (60 * (k || b.tick * DT > D.first * 60 ? D.every : D.first)))) };
}
/** Who is at the crate that lies there, in words. */
export const crateLine = (b, me, lang) => { const s = crateState(b, b.drop, me, probeText(lang)); return s.charAt(0).toUpperCase() + s.slice(1); };
/** The timer of the supply crate in the new "Classic": a small plate that hangs under the score box (Bene 27.12.2026, before a card at the right edge). The details stand in the info window (match-info.js). */
function dropPanel(b, { lang, me, fac, cardName }) {
  if (!dropCard) {
    const box = document.getElementById('scorebox'); if (!box) return;
    dropCard = document.createElement('div'); dropCard.id = 'dropCard'; dropCard.setAttribute('role', 'img');
    dropCard.innerHTML = '<i class="dc-pic"></i><span></span><i class="dc-bar"><u></u></i>';
    box.append(dropCard);
  }
  const t = probeText(lang), { d, down, left, who, part } = dropState(b, me), pic = d ? `url(${lootScene(d.key, fac)})` : '', p = dropCard.firstChild;
  if (p.dataset.pic !== pic) { p.style.backgroundImage = pic; p.dataset.pic = pic; }
  dropCard.dataset.pick = d ? d.key : ''; dropCard.dataset.who = who; dropCard.dataset.down = down ? '1' : ''; dropCard.dataset.soon = !down && left <= 30 ? '1' : '';
  put(dropCard.children[1], CRATE() + `<b>${clock(left)}</b>` + (d ? `<em>${lootMark(d.key, lang, fac, 1)}</em>` : ''));
  dropCard.setAttribute('aria-label', (down ? `${t.lies}: ${crateState(b, d, me, t)}` : `${t.drop} ${t.from} ${clock(left)}`) + (d ? ' · ' + lootName(d.key, lang, fac, 1, cardName) : ''));
  dropCard.lastChild.firstChild.style.width = Math.round(part * 1000) / 10 + '%';
}

let gotBox = null, gotT = 0;
/** The new "Classic": a crate was taken, by the own side or by the enemy. A card under the score with the picture of what was inside, for both sides. */
export function dropGot(e, { lang, me, fac, cardName }) {
  const t = probeText(lang), own = e.team === me, head = own ? t.got : t.lost;
  if (!gotBox) { gotBox = document.createElement('div'); gotBox.id = 'dropGot'; gotBox.setAttribute('role', 'status'); gotBox.innerHTML = '<b></b><span></span>'; document.body.append(gotBox); }
  clearTimeout(gotT); gotBox.className = own ? 'me' : 'foe'; gotBox.style.backgroundImage = `url(${lootScene(e.key, fac)})`;
  gotBox.firstChild.textContent = head; gotBox.lastChild.innerHTML = lootMark(e.key, lang, fac, 1);
  gotBox.setAttribute('aria-label', head + ': ' + lootName(e.key, lang, fac, 1, cardName)); void gotBox.offsetWidth; gotBox.classList.add('on');
  gotT = setTimeout(() => gotBox.classList.remove('on'), 4500);
}

/** The row at the foot of the score box: factor and next act on the left, the next crate on the right. */
export function probeRow(b, { lang, me, fac, cardName, show }) {
  document.getElementById('scorebox')?.classList.toggle('sc-alt', !!b?.alt); // the small score box of the new "Classic" (console.css)
  if (dropCard) dropCard.hidden = !(b?.alt && show);
  const on = !!b?.probe && !b.alt && show;
  if (b?.alt && show) dropPanel(b, { lang, me, fac, cardName });
  if (!row) {
    if (!on) return;
    const box = document.getElementById('scorebox'); if (!box) return;
    row = document.createElement('div'); row.id = 'scProbe'; row.innerHTML = '<span></span><span></span>'; box.append(row);
  }
  row.hidden = !on; if (!on) return;
  const t = probeText(lang), i = actOf(b.tick), next = nextActIn(b.tick), d = b.drop, m = PROBE.acts[i].mult, up = next === null ? '' : dec(PROBE.acts[i + 1].mult, lang);
  put(row.firstChild, `${CUP}<b>× ${dec(m, lang)}</b>` + (up ? `<i>${clock(next)} ▸ × ${up}</i>` : ''));
  row.firstChild.title = `${t.act} ${i + 1} · ${t.pts} × ${dec(m, lang)}` + (up ? ` · × ${up} ${t.from} ${clock(next)}` : '');
  row.dataset.act = i + 1; row.dataset.soon = next !== null && next <= 30 ? '1' : '';
  const D = PROBE.drop, k = Math.max(0, Math.ceil((b.tick * DT / 60 - D.first) / D.every)), wait = d ? (d.at - b.tick) * DT : (D.first + k * D.every) * 60 - b.tick * DT, mult = d ? pointsMult(b, Math.max(b.tick, d.at)) : 1;
  put(row.lastChild, (d ? `<em>${lootMark(d.key, lang, fac, mult)}</em>` : '') + CRATE() + (wait > 0 ? `<i>${clock(wait)}</i>` : '<u></u>'));
  row.lastChild.title = (wait > 0 ? `${t.drop} ${t.from} ${clock(wait)}` : `${t.lies}: ${crateState(b, d, me, t)}`) + (d ? ' · ' + lootName(d.key, lang, fac, mult, cardName) : '');
  row.dataset.who = d ? whose(b, d, me) : '';
}
const crateState = (b, d, me, t) => (d.both ? t.both : d.ct < 0 ? `${t.gone} ${clock(PROBE.drop.stay - (b.tick - d.at) * DT)}` : d.ct === me ? t.mine : t.foe);
const whose = (b, d, me) => (b.tick < d.at ? '' : d.both ? 'both' : d.ct < 0 ? '' : d.ct === me ? 'me' : 'foe');

/** The label over the place of the crate, every frame. Off the screen it stays at the edge, so that the player finds the place. */
export function dropTag(b, { lang, me, fac, cardName, show, project, w, h }) {
  const d = b?.probe && show ? b.drop : null;
  if (!tag) { if (!d) return; tag = document.createElement('div'); tag.id = 'dropTag'; tag.innerHTML = '<span></span><i><u></u></i>'; document.body.append(tag); }
  tag.classList.toggle('on', !!d); if (!d) return;
  const t = probeText(lang), down = b.tick >= d.at, p = project(d.x, d.y, 70), behind = p[2] !== undefined && Math.abs(p[2]) > 1, mult = pointsMult(b, Math.max(b.tick, d.at)), left = down ? PROBE.drop.stay - (b.tick - d.at) * DT : (d.at - b.tick) * DT;
  let x = behind ? w - p[0] : p[0], y = behind ? h : p[1];
  const cx = Math.max(80, Math.min(w - 80, x)), cy = Math.max(170, Math.min(h - 230, y));
  tag.dataset.edge = cx !== x || cy !== y ? '1' : '';
  tag.style.transform = `translate(${Math.round(cx)}px,${Math.round(cy)}px) translate(-50%,-100%)`;
  put(tag.firstChild, lootMark(d.key, lang, fac, mult) + (down && left > 30 ? '' : `<i>${clock(left)}</i>`));
  tag.setAttribute('aria-label', lootName(d.key, lang, fac, mult, cardName) + ' · ' + (down ? crateState(b, d, me, t) : `${t.drop} ${t.from} ${clock(left)}`));
  tag.dataset.who = whose(b, d, me);
  tag.lastChild.firstChild.style.width = (down ? Math.min(100, (100 * d.cs) / PROBE.drop.hold) : 0) + '%';
}

/** The minute that decided the match: the 40 s in which the houses moved most towards the winner, or null when nothing like that happened. */
export function turningPoint(series, winner) {
  if (winner !== 0 && winner !== 1) return null;
  let best = null;
  const s = (series ?? []).filter((q) => q.houses);
  for (let i = 0, j = 0; i < s.length; i++) {
    while (s[i].t - s[j].t > 40 / DT) j++;
    const got = s[i].houses[winner] - s[j].houses[winner], lost = s[j].houses[1 - winner] - s[i].houses[1 - winner];
    if (got + lost > (best?.v ?? 0)) best = { v: got + lost, got, lost, t: s[j].t };
  }
  return best && Math.max(best.got, best.lost) >= 5 ? best : null; // fewer houses change hands all the time
}

/** The lines above the figures at the end: { swing, near, today }, each '' when there is nothing true to say. */
export function endLines(b, { lang, me, winner, wins }) {
  const t = probeText(lang), won = winner === me, p = turningPoint(b.series, winner), n = p ? (won ? p.got : p.lost) : 0, gap = Math.ceil(Math.abs(b.town[0] - b.town[1]));
  const ahead = winner !== null && b.town[winner] > b.town[1 - winner];
  return {
    swing: n >= 5 ? fill(won ? t.swingW : t.swingL, { m: Math.max(1, Math.ceil(p.t * DT / 60)), n }) : '',
    near: ahead && gap > 0 && gap <= goalOf(b) * 0.1 ? fill(won ? t.nearW : t.nearL, { p: gap }) : '', // only when it really was close: within a tenth of the goal
    today: wins && wins[0] + wins[1] > 1 ? fill(t.today, { a: wins[me], b: wins[1 - me] }) : '',
  };
}

/** The picture note for an event of the crate (sitNote in situation-ui.js); null for none. */
export function dropNote(e, { lang, me, fac, mult, cardName }) {
  const t = probeText(lang), mark = lootMark(e.key, lang, fac, mult), what = lootName(e.key, lang, fac, mult, cardName);
  if (e.k === "dropwarn") return { key: "drop", mark: mark + "<i>" + clock(PROBE.drop.warn) + "</i>", say: t.warn + ": " + what, ms: 3200 };
  if (e.k === "dropget") return { key: "drop", mark, side: e.team === me ? "me" : "foe", say: (e.team === me ? t.got : t.lost) + ": " + what, ms: 2400 };
  return null;
}
