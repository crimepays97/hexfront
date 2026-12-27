// tally.js - the briefing at the end of a match, as an intelligence analyst would show it: the simulation is uncovered (the world turns
// into untextured models, sim-view.js), the field is read sector by sector, every living unit is taken up as an object with its value,
// and the assessment below adds it up - the winner first, then the loser. strength() in rt.js does the arithmetic.
// A canvas over the field carries the markers, three panels the text; the camera may still be moved.
import { FH, FW } from './field-view.js';
import { goalOf } from './houses.js';
import { RT, SCORE, front, strength } from './rt.js';
import { cardName } from './rt-cards.js';
import { FACTIONS, logoSvg } from './factions.js';

const TXT = {
  de: { ofGoal: 'von', title: 'LAGEBRIEFING', op: 'Operation No Man’s Table', file: 'Akte', class: 'STRENG VERTRAULICH', feed: 'Objekterfassung', assess: 'Bewertung Kampfkraft', winner: 'Sieger', loser: 'Unterlegen', reveal: 'Simulation wird aufgedeckt', scan: 'Erfasse Verbände', done: 'Auswertung abgeschlossen', front: 'FRONT', through: 'DURCHBRUCH', town: 'STADT (Kontrolle)', bonus: 'Siegbonus', ko: 'K.O.-Bonus', tier: 'Tier', total: 'Kampfkraft', skip: 'Überspringen (Esc)', sector: 'SEKTOR', end: 'Ziel', unit: 'Obj.', verdict: (n, r) => `Befund: Überlegenheit ${n}${r ? ` im Verhältnis ${r} : 1` : ''}`, even: 'Befund: Kräfte ausgeglichen', col: ['ID', 'Objekt', 'Sektor', 'Wert'], houses: 'Häuser', result: 'Ergebnis der Auswertung', draw: 'Unentschieden', points: 'Punkte' },
  en: { ofGoal: 'of', title: 'SITUATION BRIEFING', op: 'Operation No Man’s Table', file: 'File', class: 'TOP SECRET', feed: 'Objects acquired', assess: 'Combat strength assessment', winner: 'Victor', loser: 'Defeated', reveal: 'Uncovering the simulation', scan: 'Acquiring forces', done: 'Assessment complete', front: 'FRONT', through: 'BREAKTHROUGH', town: 'TOWN (control)', bonus: 'Victory bonus', ko: 'K.O. bonus', tier: 'Tier', total: 'Combat strength', skip: 'Skip (Esc)', sector: 'SECTOR', end: 'Goal', unit: 'obj.', verdict: (n, r) => `Finding: ${n} superior${r ? ` at ${r} : 1` : ''}`, even: 'Finding: forces level', col: ['ID', 'Object', 'Sector', 'Value'], houses: 'houses', result: 'Result of the assessment', draw: 'Draw', points: 'Points' },
};
const REVEAL = 1.7, INTRO = 0.7, SWEEP = 4.6, BONUS = 1.1, HOLD = 1.1, CROWN_SHOW = 4.2, FINAL = 6.2, FEED = 11; // seconds; rows of the feed
const INK = '#dbe6ee', MUTED = '#71838f', HAIR = 'rgba(150,180,200,.22)', CYAN = '#6fd0ff', ALERT = '#ff5c4d';
const SANS = "'Inter','Segoe UI',system-ui,sans-serif", MONO = "'Cascadia Mono',Consolas,'SF Mono',Menlo,monospace";
export const CSS = `
body.briefing #console,body.briefing #menubtn,body.briefing #viewbtn,body.briefing #bars,body.briefing #tools,body.briefing #helpBtn{visibility:hidden}
.bf{position:fixed;z-index:46;box-sizing:border-box;color:${INK};background:rgba(9,14,19,.86);border:1px solid ${HAIR};backdrop-filter:blur(6px);animation:bfIn .5s ease-out both}
/* two classes and two elements: stronger than the pixel type the desert look puts on everything */
html body .bf.bf,html body .bf.bf *{font-family:${SANS} !important;text-shadow:none !important;-webkit-font-smoothing:antialiased;text-transform:none}
html body .bf.bf .mono{font-family:${MONO} !important;font-variant-numeric:tabular-nums}
html body .bf.bf .cap,html body .bf.bf th,html body .bf.bf .cls,html body .bf.bf .who span{text-transform:uppercase}
.bf .cap{font-size:10px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${MUTED}}
@keyframes bfIn{from{opacity:0;clip-path:inset(0 100% 0 0)}to{opacity:1;clip-path:inset(0 0 0 0)}}
#bfHead{left:16px;top:16px;padding:12px 16px;min-width:270px;border-left:2px solid ${CYAN}}
#bfHead b{display:block;font-size:19px;font-weight:600;letter-spacing:.2em}
#bfHead .cls{display:inline-block;margin:6px 0 2px;padding:1px 7px;font-size:10px;font-weight:700;letter-spacing:.18em;color:#0a0f14;background:${ALERT}}
#bfHead .st{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px}
#bfHead .st::before{content:'';width:6px;height:6px;background:${CYAN};animation:bfBlink 1s steps(2) infinite}
@keyframes bfBlink{50%{opacity:.15}}
#bfFeed{right:16px;top:16px;width:320px;padding:10px 14px 12px}
#bfFeed table,#bfMain table{width:100%;border-collapse:collapse}
#bfFeed th{text-align:left;font-size:10px;font-weight:500;color:${MUTED};padding:6px 0 3px;border-bottom:1px solid ${HAIR}}
#bfFeed td{font-size:12px;padding:2px 0;border-bottom:1px solid rgba(150,180,200,.09);white-space:nowrap}
#bfFeed td:last-child,#bfFeed th:last-child{text-align:right}
#bfFeed i{display:inline-block;width:6px;height:6px;margin-right:6px}
#bfMain{left:50%;bottom:16px;transform:translateX(-50%);width:min(720px,calc(100vw - 32px));padding:10px 18px 12px}
#bfMain .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}
#bfMain button{font-size:11px;color:${MUTED};background:none;border:1px solid ${HAIR};padding:2px 10px;cursor:pointer}
#bfMain button:hover{color:${INK};border-color:${CYAN}}
#bfMain td{padding:2px 0;width:38%;font-size:13px}
#bfMain th{width:24%;font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${MUTED};text-align:center}
#bfMain td:first-child{text-align:right}
#bfMain td small{font-size:11px;color:${MUTED};margin:0 10px}
#bfMain .who td{font-size:15px;font-weight:600;padding-bottom:4px;border-bottom:1px solid ${HAIR}}
#bfMain .who td span{display:block;font-size:10px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}
#bfMain .row td{color:${MUTED}}
#bfMain .row td.on{color:${INK}}
#bfMain .sum td,#bfMain .sum th{border-top:1px solid ${HAIR};padding-top:4px}
#bfMain .sum td{font-size:34px;font-weight:300;line-height:1.1}
#bfMain .bar{display:flex;height:3px;margin-top:8px;gap:2px}
#bfMain .bar i{display:block;height:100%;width:50%;transition:width 1.1s cubic-bezier(.2,.8,.2,1)}
#bfMain .verdict{height:18px;margin-top:8px;font-size:12px;text-align:center;color:${CYAN}}
@media (max-width:1100px){#bfFeed{display:none}}
/* the winner, once the scanner has added everything up: a target lock in the middle of the screen */
#bfWin{left:50%;top:40%;transform:translate(-50%,-50%);z-index:47;min-width:min(440px,calc(100vw - 32px));padding:22px 46px 20px;text-align:center;background:rgba(7,11,15,.92);overflow:hidden}
#bfWin::before{content:'';position:absolute;inset:6px;pointer-events:none;background:linear-gradient(var(--c),var(--c)) 0 0/22px 2px,linear-gradient(var(--c),var(--c)) 0 0/2px 22px,linear-gradient(var(--c),var(--c)) 100% 0/22px 2px,linear-gradient(var(--c),var(--c)) 100% 0/2px 22px,linear-gradient(var(--c),var(--c)) 0 100%/22px 2px,linear-gradient(var(--c),var(--c)) 0 100%/2px 22px,linear-gradient(var(--c),var(--c)) 100% 100%/22px 2px,linear-gradient(var(--c),var(--c)) 100% 100%/2px 22px;background-repeat:no-repeat}
#bfWin::after{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:${CYAN};opacity:0;animation:bfScan 1.1s .1s linear}
@keyframes bfScan{0%{top:0;opacity:.9}100%{top:100%;opacity:.2}}
#bfWin .fc-logo{display:block;width:54px;height:54px;margin:10px auto 0;color:var(--c);filter:drop-shadow(0 0 1px rgba(255,255,255,.8))}
html body .bf.bf#bfWin b{display:block;margin-top:8px;font-size:42px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;line-height:1.1}
#bfWin .tag{display:inline-block;margin-top:10px;padding:2px 12px;font-size:12px;font-weight:700;letter-spacing:.3em;text-transform:uppercase;color:#0a0f14;background:${CYAN}}
#bfWin .sub{margin-top:10px;font-size:12px;color:${MUTED}}
#bfWin .ratio{display:flex;height:8px;margin:10px auto 0;max-width:340px;background:rgba(150,180,200,.16)}
#bfWin .ratio i{display:block;height:100%}
#bfWin .rule{height:2px;margin-top:8px;background:var(--c)}
`;

/** o: { b, lang, names: [a, b], colors: [a, b], project(x, y, z) -> [sx, sy], sim(reveal), focus(x, y, zoom), sound(kind, k), onDone() }. */
export function runTally(o) {
  const b = o.b, t = TXT[o.lang] || TXT.en;
  const num = (v) => v.toLocaleString(o.lang === 'de' ? 'de' : 'en', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const num0 = (v) => Math.floor(v).toLocaleString(o.lang === 'de' ? 'de' : 'en');
  const s = strength(b), lead = front(b), winner = b.winner ?? 0;
  const teams = [winner, 1 - winner].map((team) => {
    const units = [...s.units[team]].sort((x, y) => x.d - y.d);
    // the house complexes this side holds at the end, in the order the reading line reaches them: the town points are counted up over them
    const hz = b.hz, houses = (hz?.ids ?? []).map((_, k) => k).filter((k) => hz.own[k] === team).map((k) => { const [x0, x1, y0, y1] = hz.bb[k]; return { k, x: (x0 + x1) / 2, y: (y0 + y1) / 2, d: team === 0 ? (x0 + x1) / 2 : FW - (x0 + x1) / 2, at: null }; }).sort((p, r) => p.d - r.d);
    const reach = Math.max(lead[team], units.length ? units[units.length - 1].d : 0, houses.length ? houses[houses.length - 1].d : 0, FW / 3);
    return { team, units, houses, seen: 0, counted: 0, reach, dur: units.length || houses.length || s.town[team] ? SWEEP : 1.2, done: 0, sum: 0, bonus: s.bonus[team], town: s.town[team], townPaid: false, paid: false, rows: {} };
  });
  const ROWS = ['1', '2', '3', '4', 'x', 'c', 'b'];
  const label = (r) => (r === 'x' ? t.through : r === 'c' ? t.town : r === 'b' ? (b.koWin != null ? t.ko : t.bonus) : `${t.tier} ${['', 'I', 'II', 'III', 'IV'][+r]}`);
  const sector = (u) => (u.through ? t.end : 'ABC'[SCORE.thirds.indexOf(u.f)]);
  const nameOfUnit = (u) => cardName(u.key, o.lang).replace(/\u00ad/g, '');

  const style = document.createElement('style'); style.textContent = CSS;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:45;pointer-events:none';
  const panel = (id, html) => { const e = document.createElement('div'); e.id = id; e.className = 'bf'; e.innerHTML = html; return e; };
  const head = panel('bfHead', `<span class="cap">${t.op}</span><b>${t.title}</b><span class="cls">${t.class}</span><div class="cap mono">${t.file} NMT-${String(b.tick).padStart(6, '0')}</div><div class="st" data-st></div>`);
  const feed = panel('bfFeed', `<div class="cap">${t.feed}</div><table><thead><tr>${t.col.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody></tbody></table>`);
  const cell = (i, r) => `<td class="mono" data-c="${i}${r}">–</td>`;
  const main = panel('bfMain', `<div class="hd"><span class="cap">${t.assess}</span><button type="button">${t.skip}</button></div><table>` +
    `<tr class="who">${[0, 1].map((i) => `<td><span style="color:${o.colors[teams[i].team]}">${i ? t.loser : t.winner}</span><em data-nm="${i}" style="font-style:normal"></em></td>`).join('<th></th>')}</tr>` +
    ROWS.map((r) => `<tr class="row">${cell(0, r)}<th>${label(r)}</th>${cell(1, r)}</tr>`).join('') +
    `<tr class="sum"><td class="mono" data-sum="0">${num(0)}</td><th>${t.total}</th><td class="mono" data-sum="1">${num(0)}</td></tr></table>` +
    `<div class="bar">${[0, 1].map((i) => `<i data-bar="${i}" style="background:${o.colors[teams[i].team]}"></i>`).join('')}</div><div class="verdict" data-verdict></div>`);
  teams.forEach((tm, i) => { main.querySelector(`[data-nm="${i}"]`).textContent = o.names[tm.team]; });
  const q = (sel) => main.querySelector(sel), status = head.querySelector('[data-st]'), body = feed.querySelector('tbody');
  document.head.append(style); document.body.append(cv, head, feed, main); document.body.classList.add('briefing');
  const g = cv.getContext('2d');

  let clock = 0, last = null, raf = 0, over = false, phase = 0, finalPlayed = false, heard = -1, heardReveal = false, objects = 0;
  const span = (tm) => INTRO + tm.dur + (tm.town ? BONUS : 0) + (tm.bonus ? BONUS : 0) + HOLD;
  const locks = [];
  let crowned = null, crownedAt = 0, crownGone = false;
  /** Names the winner of the match (b.winner, not the higher combat strength) in the middle of the screen. */
  function crown() {
    const team = b.winner, draw = team !== 0 && team !== 1, fac = draw ? null : b.factions?.[team], colour = draw ? CYAN : o.colors[team];
    crowned = panel('bfWin', `<span class="cap">${t.result}</span>${FACTIONS[fac] ? logoSvg(fac) : ''}<b></b><span class="tag">${draw ? t.draw : t.winner}</span><div class="rule"></div><div class="sub mono">${t.points} ${Math.floor(b.town[0])} : ${Math.floor(b.town[1])}${FACTIONS[fac] ? ` · ${FACTIONS[fac][o.lang === 'de' ? 'de' : 'en'].name}` : ''}</div>`);
    crowned.style.setProperty('--c', colour);
    crowned.querySelector('b').textContent = draw ? `${o.names[0]} · ${o.names[1]}` : o.names[team];
    const a = draw ? 0 : team, goal = num0(goalOf(b)), pa = Math.min(100, (100 * b.town[a]) / (goalOf(b))), pc = Math.min(100 - pa, (100 * b.town[1 - a]) / (goalOf(b))); // the winner's points first
    crowned.querySelector('.sub').textContent = `${t.points} ${num0(b.town[a])} : ${num0(b.town[1 - a])} ${t.ofGoal} ${goal}${FACTIONS[fac] ? ` · ${FACTIONS[fac][o.lang === 'de' ? 'de' : 'en'].name}` : ''}`;
    const bar = document.createElement('div'); bar.className = 'ratio'; bar.innerHTML = `<i style="width:${pa}%;background:${draw ? o.colors[0] : o.colors[team]}"></i><i style="width:${pc}%;background:${draw ? o.colors[1] : o.colors[1 - team]}"></i>`; crowned.querySelector('.sub').after(bar);
    document.body.append(crowned);
    o.sound('total', 1);
    crownedAt = clock;
  }

  function stop() {
    if (over) return;
    over = true; cancelAnimationFrame(raf); o.sim(0);
    for (const e of [cv, head, feed, main, style, crowned]) e?.remove();
    document.body.classList.remove('briefing'); removeEventListener('keydown', key, true);
  }
  function finish(skipped) { if (over) return; stop(); o.onDone(skipped); }
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(true); } };
  addEventListener('keydown', key, true);
  q('button').onclick = () => finish(true);

  function book(i, r, count, value, unit = t.unit) {
    const c = q(`[data-c="${i}${r}"]`);
    c.classList.add('on');
    c.innerHTML = count ? `<small>${count} ${unit}</small>${num(value)}` : num(value);
    q(`[data-sum="${i}"]`).textContent = num(teams[i].sum);
  }
  function lock(tm, i) {
    const u = tm.units[tm.done++], r = u.through ? 'x' : String(u.pts), row = (tm.rows[r] ??= { n: 0, v: 0 });
    const id = `E-${String(++objects).padStart(3, '0')}`;
    row.n++; row.v += u.val; tm.sum += u.val;
    book(i, r, row.n, row.v);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="mono"><i style="background:${o.colors[tm.team]}"></i>${id}</td><td></td><td class="mono">${sector(u)} ×${num(u.f)}</td><td class="mono"${u.through ? ` style="color:${ALERT}"` : ''}>+${num(u.val)}</td>`;
    tr.children[1].textContent = nameOfUnit(u);
    body.prepend(tr);
    while (body.children.length > FEED) body.lastChild.remove();
    locks.push({ u, id, at: clock, colour: u.through ? ALERT : o.colors[tm.team], i });
    if (u.through) o.sound('through', 1);
    else if (clock - heard > 0.08) { heard = clock; o.sound('count', u.f / 2); }
  }

  /** Books town points up to `target` (of this side's total), with the number of houses seen so far. */
  function town(tm, i, target) {
    tm.sum += target - tm.counted; tm.counted = target;
    book(i, 'c', tm.seen, tm.counted, t.houses);
  }
  /** The buildings of a held complex, outlined in the holder's colour once the reading line has passed; the value pops up over it. */
  function holding(tm, h) {
    const age = clock - h.at, k = Math.min(1, age / 0.35), colour = o.colors[tm.team];
    for (const id of b.hz.mem[h.k]) {
      const c = b.city[id], grow = 14 + 60 * (1 - k);
      path([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => P(c.x + sx * (c.hw + grow), c.y + sy * (c.hh + grow), 4)));
      g.closePath(); g.globalAlpha = 0.3 * k; g.fillStyle = colour; g.fill(); g.globalAlpha = k; g.strokeStyle = colour; g.lineWidth = 2; g.stroke();
    }
    if (age < 0.9) { const p = P(h.x, h.y, 60); g.globalAlpha = Math.min(1, (0.9 - age) / 0.3); write(`+${num(tm.town / tm.houses.length)}`, p[0], p[1] - 14 * k, colour, 11, 'center'); }
    g.globalAlpha = 1;
  }
  const P = (x, y, z = 2) => o.project(x, y, z);
  function path(pts) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); }
  const across = (x) => Array.from({ length: 13 }, (_, i) => P(x, (FH * i) / 12));
  function line(x, colour, width, dash = []) { path(across(x)); g.strokeStyle = colour; g.lineWidth = width; g.setLineDash(dash); g.stroke(); g.setLineDash([]); }
  function write(str, x, y, colour, size = 11, align = 'left', face = MONO, box = true) {
    g.font = `500 ${size}px ${face}`; g.textAlign = align; g.textBaseline = 'middle';
    if (box) { const w = g.measureText(str).width + 10, left = align === 'center' ? x - w / 2 : x - 5; g.fillStyle = 'rgba(7,11,15,.82)'; g.fillRect(left, y - size * 0.75, w, size * 1.5); }
    g.fillStyle = colour; g.fillText(str, x, y + 0.5);
  }
  /** The sectors as that team sees them, the reading line, its foremost unit. */
  function field(tm, at) {
    const X = (d) => (tm.team === 0 ? d : FW - d), open = Math.min(1, at / INTRO);
    for (let i = 0; i < 3; i++) {
      const a = P(X((FW * i) / 3), 0), z = P(X((FW * (i + 1)) / 3), 0), mid = (a[0] + z[0]) / 2, y = Math.min(a[1], z[1]) - 26;
      g.globalAlpha = open;
      g.strokeStyle = 'rgba(219,230,238,.55)'; g.lineWidth = 1; g.beginPath();
      g.moveTo(a[0] + (z[0] > a[0] ? 5 : -5), y + 14); g.lineTo(a[0] + (z[0] > a[0] ? 5 : -5), y + 8); g.lineTo(z[0] - (z[0] > a[0] ? 5 : -5), y + 8); g.lineTo(z[0] - (z[0] > a[0] ? 5 : -5), y + 14); g.stroke();
      write(`${t.sector} ${'ABC'[i]}  ×${num(SCORE.thirds[i])}`, mid, y - 3, i === 2 ? CYAN : INK, 11, 'center');
      g.globalAlpha = 1;
    }
    for (const d of [FW / 3, (FW * 2) / 3]) line(X(d), `rgba(219,230,238,${0.45 * open})`, 1, [2, 5]);
    const swept = Math.max(0, Math.min(1, (at - INTRO) / tm.dur)) * tm.reach;
    if (at >= INTRO && at < INTRO + tm.dur) {
      path([...across(X(Math.max(0, swept - 520))), ...across(X(swept)).reverse()]); g.closePath();
      g.fillStyle = 'rgba(111,208,255,.09)'; g.fill();
      line(X(swept), CYAN, 1.5);
      const p = P(X(swept), FH);
      write(`${String(Math.min(100, Math.round((100 * swept) / (FW - RT.zone)))).padStart(2, '0')} %`, p[0], p[1] + 14, CYAN, 11, 'center');
    }
    if (lead[tm.team] > 0 && swept >= lead[tm.team] - 1) {
      line(X(lead[tm.team]), o.colors[tm.team], 1.5, [10, 4]);
      const p = P(X(lead[tm.team]), FH);
      write(`${t.front} ${Math.round(100 * Math.min(1, lead[tm.team] / (FW - RT.zone)))} %`, p[0], p[1] + 30, o.colors[tm.team], 11, 'center');
    }
    return swept;
  }
  /** A square round the object, a hairline to its number and value. */
  function marker(l) {
    const age = clock - l.at, p = o.project(l.u.x, l.u.y, l.u.air ? 90 : 0), current = l.i === phase;
    const k = Math.min(1, age / 0.3), r = 9 + 22 * (1 - k) * (1 - k), up = 30 + (l.id.charCodeAt(l.id.length - 1) % 3) * 13; // three heights: neighbours do not cover each other
    g.globalAlpha = current || phase >= teams.length ? 1 : 0.4;
    g.strokeStyle = l.colour; g.lineWidth = 1.2; g.strokeRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
    g.fillStyle = l.colour; g.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3);
    if (current && age < 2.2) {
      g.globalAlpha = Math.min(1, (2.2 - age) / 0.3) * k;
      g.beginPath(); g.moveTo(p[0] + r, p[1] - r); g.lineTo(p[0] + r + 8, p[1] - up); g.lineTo(p[0] + r + 14, p[1] - up); g.strokeStyle = 'rgba(219,230,238,.6)'; g.lineWidth = 1; g.stroke();
      write(`${l.id}  +${num(l.u.val)}`, p[0] + r + 19, p[1] - up, INK);
    }
    if (l.u.through && current) {
      g.globalAlpha = 0.5 + 0.5 * Math.cos(clock * 6);
      g.strokeStyle = ALERT; g.lineWidth = 1; g.strokeRect(p[0] - r - 6, p[1] - r - 6, 2 * r + 12, 2 * r + 12);
      g.globalAlpha = 1;
      write(`${t.through}  +${num(l.u.val)}`, p[0], p[1] + r + 20, ALERT, 13, 'center');
    }
    g.globalAlpha = 1;
  }

  function frame(ms) {
    if (over) return;
    const dt = last === null ? 0 : Math.min(0.1, (ms - last) / 1000);
    last = ms; clock += dt;
    const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const ease = Math.min(1, clock / REVEAL), reveal = ease * ease * (3 - 2 * ease);
    o.sim(Math.max(0.001, reveal));
    if (!crowned && !crownGone) crown(); // the winner by points is named at once, before the rest runs (Bene 19.12.2026)
    else if (crowned && clock - crownedAt > CROWN_SHOW) { crowned.remove(); crowned = null; crownGone = true; }
    if (!heardReveal && clock > 0) { heardReveal = true; o.sound('reveal', 1); } // after the first draw, which has the edges to work out
    if (reveal < 1) { // the edge of the wipe
      const x = w * reveal;
      g.fillStyle = 'rgba(111,208,255,.14)'; g.fillRect(x - 40, 0, 40, h);
      g.fillStyle = CYAN; g.fillRect(x - 1, 0, 2, h);
      status.textContent = t.reveal;
    }
    let start = REVEAL;
    for (let i = 0; i < phase; i++) start += span(teams[i]);
    if (clock >= REVEAL) {
      if (phase < teams.length) {
        const tm = teams[phase], at = clock - start;
        status.textContent = `${t.scan}: ${o.names[tm.team]}`;
        const swept = field(tm, at);
        const x = Math.max(0.27 * FW, Math.min(0.73 * FW, tm.team === 0 ? swept : FW - swept)); // the camera goes along with the reading line, close enough to see the models
        o.focus(x, FH / 2, 1.8);
        while (at >= INTRO && tm.done < tm.units.length && swept >= tm.units[tm.done].d - 0.5) lock(tm, phase);
        while (at >= INTRO && tm.seen < tm.houses.length && swept >= tm.houses[tm.seen].d - 0.5) {
          tm.houses[tm.seen++].at = clock;
          town(tm, phase, (tm.town * tm.seen) / tm.houses.length);
          if (clock - heard > 0.08) { heard = clock; o.sound('count', 0.6); }
        }
        // no house held at the end, but points earned earlier: they run up with the reading line
        if (tm.town && !tm.houses.length && !tm.townPaid && at >= INTRO) town(tm, phase, tm.town * Math.min(1, (at - INTRO) / tm.dur));
        if (tm.town && !tm.townPaid && at >= INTRO + tm.dur + 0.3) { tm.townPaid = true; town(tm, phase, tm.town); o.sound('bonus', 1); }
        if (tm.bonus && !tm.paid && at >= INTRO + tm.dur + (tm.town ? BONUS : 0) + 0.3) { tm.paid = true; tm.sum += tm.bonus; book(phase, 'b', 0, tm.bonus); o.sound('bonus', 1); }
        if (at >= span(tm)) phase++;
      } else {
        if (!finalPlayed) {
          finalPlayed = true; o.focus(FW / 2, FH / 2, 1); o.sound('total', 1); status.textContent = t.done;
          const [a, c] = [teams[0].sum, teams[1].sum], sum = a + c, top = a >= c ? 0 : 1, low = Math.min(a, c);
          teams.forEach((tm, i) => { q(`[data-bar="${i}"]`).style.width = `${sum ? (100 * tm.sum) / sum : 50}%`; });
          q('[data-verdict]').textContent = a === c ? t.even : t.verdict(o.names[teams[top].team], low ? num(Math.max(a, c) / low) : '');
        }
        if (clock - start >= FINAL) return finish();
      }
    }
    for (const tm of teams) for (const h of tm.houses) if (h.at !== null) holding(tm, h);
    for (const l of locks) marker(l);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { stop };
}
