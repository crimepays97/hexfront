// research-view.js - the research tree of the head quarters: a big window that opens when the own head quarters (or the research centre) is clicked.
// Pure HTML-string functions plus the line drawing (SVG over the tree), like yard.js. ctx = { lang, faction, research, study, money, live, lab, airLv, radar }.
import { pinBtn } from './trade-win.js';
import { FACTIONS, logoSvg } from './factions.js';
import { statIcon } from './stat-icons.js';
import { statSources, WEAPONS, UNITS, SCRAP, MINE } from './sim.js';
import { TUN } from './tunnel.js';
import { hpFactor } from './rt.js';
import { cardName, RECRUIT } from './rt-cards.js';
import { detailHtml, mountModel } from './research-detail.js';
export { mountModel };

/** Single research cards with their own picture: textures/research/card-<key>.jpg (add the key here together with the file). */
const CARD_BG = new Set(['opec', 'lazarett', 'thermo']);
import { BRANCHES, MAX_STUDY, NEEDS_BUILD, bonusHtml, buildBlock, nodesOf, researchBlock, forkOther, researchCost, researchTime } from './research-tree.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (n, lang) => `${Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')} $`;
const T = {
  de: { bld: { head: 'Gebäude', fact: (n) => `Fahrzeugfabrik Stufe ${n}`, airf: (n) => `Flugplatz Stufe ${n}`, meth: () => 'Drogenlabor', sat: () => 'Satellitenstation' }, title: 'Forschung', hq: 'Hauptgebäude', close: 'Schließen', done: 'erforscht', req: 'braucht', fork: 'Weiche', or: 'oder', lock: 'gesperrt', noAir: 'Flugplatz Stufe 3 fehlt (Gebäude-Menü)', noSat: 'Satellitenstation fehlt (Gebäude-Menü)', wait: 'Schon zwei Forschungen laufen', forkTitle: 'Entscheidung', forkSub: 'Nur EINE dieser beiden Forschungen ist möglich. Wer eine erforscht, sperrt die andere für immer.', forkOr: 'ODER', forkNeeds: 'Voraussetzung', branchHint: 'Von oben nach unten erforschen: jede Stufe baut auf der vorigen auf.', allHint: 'Für alle Fraktionen', tierSub: ['Grundlagen', 'Aufbauend', 'Spitze'], legend: { ready: 'bereit', done: 'erforscht', locked: 'noch gesperrt' }, noMeth: 'Drogenlabor fehlt (Gebäude-Menü, 2.000.000 $)', noFact: (n) => (n > 1 ? `Fahrzeugfabrik Stufe ${n} nötig (Gebäude-Menü)` : 'Fahrzeugfabrik fehlt (Gebäude-Menü, 250.000 $)'), air: 'braucht 3 Landeplätze am Flugplatz', poor: 'zu wenig Geld', go: 'Erforschen', sec: 's', tier: ['Stufe I', 'Stufe I', 'Stufe II'], // the two upper rows count as one tier, the decision below as the second (Bene 23.12.2026)
    radio: 'Funkaufklärung: Taktiken des Gegners', none: 'noch nichts bekannt', cd: 's Abklingzeit', ready: 'bereit', used: 'verbraucht', tact: { strike: 'Luftschlag', emp: 'EMP', gunship: 'Gunship', nuke: 'Atombombe' } },
  en: { bld: { head: 'Building', fact: (n) => `Vehicle factory level ${n}`, airf: (n) => `Airfield level ${n}`, meth: () => 'Drug lab', sat: () => 'Satellite station' }, title: 'Research', hq: 'Head quarters', close: 'Close', done: 'researched', req: 'needs', fork: 'Fork', or: 'or', lock: 'locked', noAir: 'Airfield level 3 missing (building menu)', noSat: 'Satellite station missing (building menu)', wait: 'Two researches are already running', forkTitle: 'Decision', forkSub: 'Only ONE of these two researches is possible. Researching one locks the other for good.', forkOr: 'OR', forkNeeds: 'Requires', branchHint: 'Research from top to bottom: every tier builds on the one before.', allHint: 'For every faction', tierSub: ['Basics', 'Advanced', 'Top'], legend: { ready: 'ready', done: 'researched', locked: 'still locked' }, noMeth: 'Drug lab missing (building menu, 2,000,000 $)', noFact: (n) => (n > 1 ? `Vehicle factory level ${n} needed (building menu)` : 'Vehicle factory missing (building menu, $400,000)'), air: 'needs 3 landing places at the airfield', poor: 'not enough money', go: 'Research', sec: 's', tier: ['Tier I', 'Tier I', 'Tier II'],
    radio: 'Signals intelligence: enemy tactics', none: 'nothing known yet', cd: 's cooldown', ready: 'ready', used: 'used up', tact: { strike: 'Air strike', emp: 'EMP', gunship: 'Gunship', nuke: 'Nuke' } },
};
export const researchText = (lang) => (lang === 'de' ? T.de : T.en);

/** Test of a short card (Bene 23.12.2026, V659): the unit the research changes and its changes as symbols, the words only on hover. Research -> unit card. */
export const SYMBOL_CARDS = { schule: 'rsn', kav: 'gur', drill: 'gue', recruit: 'gue', recycling: 'gue', stuetz: 'tun', spreng: 'pkr' }; // the picture on the card (all three rebel columns, V663)
const SYMBOL_PICS = { recruit: ['gue', 'rkt', 'tec', 'dhe'] }; // every unit is meant: four small pictures
const SYMBOL_TITLE = { recruit: ['Alle Einheitenkarten', 'All unit cards'], recycling: ['Infanterie und Wracks', 'Infantry and wrecks'], spreng: ['Fahrzeugwracks', 'Vehicle wrecks'] };
const STAT_NAME = { range: ['Reichweite', 'Range'], dmg: ['Schaden', 'Damage'], hp: ['Leben', 'Health'], speed: ['Tempo', 'Speed'], rate: ['Schüsse je Sekunde', 'Shots per second'] };

/** What the research `k` changes on the soldier `unit`, from the values of the game: [symbol, short, before, after]. */
export function symbolStats(k, unit, lang = 'de') {
  const num = (n) => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), off = Math.round((1 - RECRUIT) * 100), pct = (n) => `${num(n)} %`;
  // researches that change no soldier: [symbol, short, before (null = new), after, [name de, en]]
  if (k === 'recruit') return [['money', `−${off} %`, pct(100), pct(100 - off), ['Geld je Karte', 'Money per card']], ['scrap', `−${off} %`, pct(100), pct(100 - off), ['Schrott je Karte', 'Scrap per card']]];
  if (k === 'recycling') return [['scrap', `+${num(SCRAP.passive)}/s`, `${num(SCRAP.passive)}/s`, `${num(SCRAP.passive * 2)}/s`, ['Schrott je Infanterist', 'Scrap per infantryman']], ['veh', '+25 %', pct(100), pct(125), ['Schrott aus Wracks', 'Scrap from wrecks']]];
  if (k === 'stuetz') { const hp = UNITS.tun.hp, up = Math.round(hp * hpFactor({ stuetz: 1 }, { t: 'tun', card: 'tun' })); return [['hp', `+${num(up - hp)}`, hp, up, ['Leben Eingang', 'Entrance health']], ['speed', '+50 %', TUN.dig, TUN.dig * 1.5, ['Graben je Sekunde', 'Dug per second']]]; }
  if (k === 'spreng') return [['dmg', num(MINE.dm), null, MINE.dm, ['Schaden, einmal je Wrack', 'Damage, once per wreck']], ['splash', num(MINE.r), null, MINE.r, ['Auslöser und Radius', 'Trigger and radius']]];
  const base = WEAPONS[unit], rs = statSources().RSTAT[unit]?.find(([r]) => r === k)?.[1] ?? {}, hp = hpFactor({ [k]: 1 }, { card: unit }), out = [];
  const add = (key, after, was, pct) => out.push([key, pct ? `+${Math.round((after / was - 1) * 100)} %` : `+${Math.round(after - was)}`, Math.round(was), Math.round(after)]);
  if (hp > 1) add('hp', base.hp * hp, base.hp, false);
  if (rs.r) add('range', base.r + rs.r, base.r, false);
  if (rs.dm) add('dmg', base.d * rs.dm, base.d, true);
  if (rs.sm) add('speed', base.s * rs.sm, base.s, true);
  if (rs.cdm) out.push(['rate', `+${Math.round((1 / rs.cdm - 1) * 100)} %`, Math.round(10 / base.cd) / 10, Math.round(10 / (base.cd * rs.cdm)) / 10]); // fire rate: shots per second, one decimal
  return out;
}

function symbolHtml(nd, ctx, t, st, note) {
  const l = ctx.lang === 'de' ? 0 : 1, unit = SYMBOL_CARDS[nd.k], stats = symbolStats(nd.k, unit, ctx.lang), num = (n) => (typeof n === 'string' ? n : n.toLocaleString(l ? 'en-US' : 'de-DE')), secs = researchTime(nd.k, ctx.faction) / 60;
  const pics = SYMBOL_PICS[nd.k], pic = (u) => `background-image:url(/img/card/${u}.webp)`;
  const face = pics ? `<span class="rv-unit rv-unit4">${pics.map((u) => `<i style="${pic(u)}"></i>`).join('')}</span>` : `<span class="rv-unit" style="${pic(unit)}"></span>`;
  const card = `<span class="rv-sym">${face}<span class="rv-stats">${stats.map(([key, short]) => `<span class="rv-stat">${statIcon(key, 21)}<em>${short}</em></span>`).join('')}</span></span>`;
  const more = `<span class="rv-more" aria-hidden="true"><strong>${esc(SYMBOL_TITLE[nd.k]?.[l] ?? cardName(unit, l ? 'en' : 'de'))}</strong>${stats.map(([key, , was, now, name]) => `<span>${statIcon(key, 14)}${(name ?? STAT_NAME[key])[l]}<em>${was === null ? num(now) : `${num(was)} → ${num(now)}`}</em></span>`).join('')}<span>${l ? 'Research time' : 'Forschungszeit'}<em>${secs} s</em></span>${note ? `<small>${esc(note)}</small>` : ''}</span>`;
  return { card, more, label: `${nd.nm[l]}: ${nd.wh[l].replace(/\n/g, ', ')}` };
}

/** State of one node: done | busy | fork | req | air | nolab | poor | ready. */
export function nodeState(nd, ctx) {
  if (ctx.research?.[nd.k]) return 'done';
  if (ctx.study?.[nd.k] !== undefined) return 'busy';
  const why = researchBlock(nd.k, ctx.faction, ctx.research, ctx.study);
  if (why) return why;
  if (ctx.study && Object.keys(ctx.study).length >= MAX_STUDY) return 'wait'; // two at a time (Bene 23.12.2026)
  const bb = buildBlock(nd.k, ctx.faction, { fact: ctx.factLv || 0, air: ctx.air ? 1 + (ctx.airLv || 0) : 0, meth: ctx.meth ? 1 : 0, sat: ctx.sat ? 1 : 0 }); // the vehicle factory / the airfield must stand
  if (bb) return bb;
  if (ctx.money < researchCost(nd.k, ctx.faction)) return 'poor';
  return 'ready';
}

function nodeHtml(nd, ctx, t) {
  const l = ctx.lang === 'de' ? 0 : 1, st = nodeState(nd, ctx), cost = researchCost(nd.k, ctx.faction), secs = researchTime(nd.k, ctx.faction) / 60;
  const left = ctx.study?.[nd.k], pct = left !== undefined ? Math.round(100 * (1 - left / (secs * 60))) : 0;
  const other = nd.fork ? forkOther(nd.k, ctx.faction) : null;
  const note = st === 'req' ? `${t.req}: ${nd.req.filter((k) => !ctx.research?.[k]).map((k) => nodesOf(ctx.faction).find((o) => o.k === k)?.nm[l] ?? k).join(', ')}` : st === 'fork' ? `${t.lock}: ${other?.nm[l] ?? ''}` : st === 'air' ? t.air : st === 'poor' ? t.poor : st === 'wait' ? t.wait : '';
  const sym = SYMBOL_CARDS[nd.k] ? symbolHtml(nd, ctx, t, st, note) : null;
  const bk = buildBlock(nd.k, ctx.faction, { fact: 0, air: 0, meth: 0, sat: 0 }); // which building the research needs at all ('' none); met: it stands in a match (the main menu has no match: no mark)
  const bm = bk && (!ctx.live ? '' : buildBlock(nd.k, ctx.faction, { fact: ctx.factLv || 0, air: ctx.air ? 1 + (ctx.airLv || 0) : 0, meth: ctx.meth ? 1 : 0, sat: ctx.sat ? 1 : 0 }) ? 'no' : 'ok');
  const bi = bk ? `<i class="${bm === 'ok' ? 'ok' : ''}">${bm === 'ok' ? '✓ ' : bm === 'no' ? '○ ' : ''}${esc(t.bld[bk](NEEDS_BUILD[nd.k][1]))}</i>` : '';
  return `<button type="button" class="rv-n rv-${st}${nd.fork ? ' rv-top' : ''}${sym ? ' rv-symc' : ''}" ${nd.fork ? ` style="--bg:url(/textures/research/fork-${nd.k}.jpg)"` : CARD_BG.has(nd.k) ? ` style="--cbg:url(/textures/research/card-${nd.k}.jpg)"` : ''} data-act="open:${nd.k}" data-k="${nd.k}" data-req="${nd.req.join(',')}" data-fork="${other ? other.k : ''}" ${sym ? `aria-label="${esc(sym.label)}"` : `title="${esc(nd.wh[l])}"`}>` +
    `${nd.fork ? `<span class="rv-tier"><em>${t.tier[nd.t - 1]}</em></span>` : ''}` +
    `<b>${esc(nd.nm[l])}</b>${sym ? sym.card : `<span class="rv-what">${bonusHtml(nd.wh[l])}</span>`}` +
    (st === 'done' ? `<i class="rv-cost">✓ ${t.done}</i>` : st === 'busy' ? `<i class="rv-cost">${Math.ceil(left / 60)} ${t.sec}</i><u style="width:${pct}%"></u>` : `<i class="rv-cost">${money(cost, ctx.lang)}</i>`) +
    (nd.fork && st !== 'done' ? `<span class="rv-needs"><small>${t.forkNeeds}:</small>${nd.req.length ? nd.req.map((k) => `<i class="${ctx.research?.[k] ? 'ok' : ''}">${ctx.research?.[k] ? '✓' : '○'} ${esc(nodesOf(ctx.faction).find((o) => o.k === k)?.nm[l] ?? k)}</i>`).join('') : `<i class="ok">–</i>`}${bi}</span>` : '') +
    (bk && !nd.fork && st !== 'done' ? `<span class="rv-needs"><small>${t.bld.head}:</small>${bi}</span>` : '') +
    (sym ? sym.more : note && !(nd.fork && st === 'req') ? `<small class="rv-note">${esc(note)}</small>` : '') + `</button>`;
}

/** The detail view of the open research (ctx.open), placed over its column or, for the decision, over the two cards. */
function openHtml(nd, ctx, t, brs, style, cls) {
  const l = ctx.lang === 'de' ? 0 : 1, st = nodeState(nd, ctx), all = nodesOf(ctx.faction), name = (k) => all.find((o) => o.k === k)?.nm[l] ?? k;
  const other = nd.fork ? forkOther(nd.k, ctx.faction) : null, bk = buildBlock(nd.k, ctx.faction, { fact: 0, air: 0, meth: 0, sat: 0 });
  const needs = nd.req.map((k) => [!!ctx.research?.[k], name(k)]);
  if (bk) needs.push([!buildBlock(nd.k, ctx.faction, { fact: ctx.factLv || 0, air: ctx.air ? 1 + (ctx.airLv || 0) : 0, meth: ctx.meth ? 1 : 0, sat: ctx.sat ? 1 : 0 }), t.bld[bk](NEEDS_BUILD[nd.k][1])]);
  const note = st === 'req' || st === 'air' || st === 'fact' || st === 'airf' || st === 'meth' || st === 'sat' ? '' : st === 'fork' ? `${t.lock}: ${other?.nm[l] ?? ''}` : st === 'poor' ? t.poor : st === 'wait' ? t.wait : '';
  const br = brs.find(([id]) => id === nd.br);
  return detailHtml(nd, ctx, { st, note, needs, opens: all.filter((o) => !o.hide && o.req.includes(nd.k)).map((o) => o.nm[l]), locks: other && st !== 'fork' && st !== 'done' ? other.nm[l] : '',
    cost: money(researchCost(nd.k, ctx.faction), ctx.lang), secs: researchTime(nd.k, ctx.faction) / 60, left: ctx.study?.[nd.k], tier: t.tier[nd.t - 1], branch: nd.fork ? t.forkTitle : br ? br[l + 1] : '', style, cls });
}

/** The whole tree of the faction as HTML. */
export function researchTree(ctx) {
  const t = researchText(ctx.lang), l = ctx.lang === 'de' ? 0 : 1, all = nodesOf(ctx.faction).filter((nd) => !nd.hide), nodes = all.filter((nd) => !nd.fork), forks = all.filter((nd) => nd.fork), f = FACTIONS[ctx.faction];
  const fname = f ? (f[ctx.lang === 'de' ? 'de' : 'en']?.name ?? ctx.faction) : '';
  const brs = (BRANCHES[ctx.faction] ?? []).filter(([id]) => nodes.some((nd) => nd.br === id));
  const heads = brs.map(([, de, en], i) => `<h4 style="grid-column:${i + 2};grid-row:1"><b>${esc(l ? en : de)}</b></h4>`).join('');
  const tiers = [1, 2, 3].filter((tier) => nodes.some((nd) => nd.t === tier && nd.br !== 'all'));
  const tierCells = tiers.map((tier, ti) => (ti ? '' : `<div class="rv-tl" style="grid-column:1;grid-row:2 / span ${tiers.length}"><b>${t.tier[tier - 1]}</b></div>`) + brs.map(([id], i) => `<div class="rv-cell rv-cell-${id}" style="grid-column:${i + 2};grid-row:${ti + 2}">${nodes.filter((nd) => nd.br === id && nd.t === tier).map((nd) => nodeHtml(nd, ctx, t)).join('')}</div>`).join('')).join('');
  const nTiers = [1, 2, 3].filter((tier) => nodes.some((nd) => nd.t === tier && nd.br !== 'all')).length, colBg = brs.map((_, i) => `<div class="rv-colbg rv-colbg${i % 2} rv-bg-${brs[i][0]}" style="grid-column:${i + 2};grid-row:1 / span ${nTiers + 1};--bg:url(/textures/research/${brs[i][0]}.jpg)"></div>`).join('');
  const open = ctx.open ? all.find((nd) => nd.k === ctx.open) : null, col = open && !open.fork ? brs.findIndex(([id]) => id === open.br) : -1;
  const inCol = col >= 0 ? openHtml(open, ctx, t, brs, `grid-column:${col + 2};grid-row:1 / span ${nTiers + 1}`, '') : '';
  const rows = `<section class="rv-tree${inCol ? ' rv-open' : ''}" data-fac="${ctx.faction}" style="grid-template-columns:120px repeat(${brs.length},minmax(0,1fr))"><div class="rv-corner"></div>${colBg}${heads}${tierCells}${inCol}</section>`;
  const common = nodes.filter((nd) => nd.br === 'all');
  const forkTier = t.tier[Math.max(...forks.map((nd) => nd.t || 3)) - 1];
  const inFork = open?.fork ? openHtml(open, ctx, t, brs, '', ' rv-d-fork') : '';
  const forkBox = forks.length ? `<div class="rv-fork-wrap${inFork ? ' rv-open' : ''}" data-fac="${ctx.faction}"><div class="rv-tl rv-fork-tl"><b>${forkTier}</b><small>${t.forkTitle}</small></div><section class="rv-fork-box" style="--bg:url(/textures/research/fork-${ctx.faction}.jpg)"><h3><span>⚖</span> ${forkTier} · ${t.forkTitle}<small>${t.forkSub}</small></h3><div class="rv-fork-row">${forks.map((nd, i) => (i ? `<div class="rv-or"><b>${t.forkOr}</b></div>` : '') + nodeHtml(nd, ctx, t)).join('')}</div></section>${inFork}</div>` : '';
  const radar = ctx.research?.radio && ctx.radar ? `<div class="rv-radio"><b>${t.radio}</b>${ctx.radar.length ? ctx.radar.map((r) => `<span>${esc(t.tact[r.key] ?? r.key)} · ${r.no ? t[r.no] : r.cd > 0 ? `${r.cd} ${t.cd}` : t.ready}</span>`).join('') : `<span>${t.none}</span>`}</div>` : '';
  return `<div class="rv-head">${logoSvg(ctx.faction)}<div><b>${esc(fname)}</b><span>${t.hq} · ${t.title}</span></div><i class="rv-money">${money(ctx.money, ctx.lang)}</i>${ctx.canPin ? pinBtn(ctx) : ''}<button type="button" class="rv-x" data-act="close" aria-label="${t.close}">×</button></div>` +
    `<div class="rv-body" id="rvBody"><svg class="rv-lines" aria-hidden="true"></svg>${common.length ? `<section class="rv-all"><h4><b>${l ? 'General' : 'Allgemein'}</b><small>${t.allHint}</small></h4><div class="rv-strip" style="grid-template-columns:repeat(${Math.max(1, common.length)},minmax(0,1fr))">${common.map((nd) => nodeHtml(nd, ctx, t)).join('')}</div></section>` : ''}${rows}${forkBox}</div>` +
    `<div class="rv-foot"><span class="rv-leg"><i class="lg-ready"></i>${t.legend.ready}<i class="lg-done"></i>${t.legend.done}<i class="lg-lock"></i>${t.legend.locked}</span>${radar}</div>`;
}

/** Draws the lines from every node to its preconditions (SVG over the tree). Call after the HTML is in the page. */
export function drawLines(root) {
  const body = root.querySelector('.rv-body'), svg = root.querySelector('.rv-lines');
  if (!body || !svg) return;
  const b = body.getBoundingClientRect(), sx = body.scrollLeft, sy = body.scrollTop;
  const at = (el, side) => { const r = el.getBoundingClientRect(); return [(side === 'r' ? r.right : r.left) - b.left + sx, r.top + r.height / 2 - b.top + sy]; };
  const el = (k) => body.querySelector(`.rv-n[data-k="${k}"]`);
  let d = '', fk = '';
  const fcards = [...body.querySelectorAll('.rv-fork-box .rv-n')], stacked = fcards.length > 1 && Math.abs(fcards[0].getBoundingClientRect().left - fcards[1].getBoundingClientRect().left) < 4;
  for (const n of body.querySelectorAll('.rv-n')) {
    for (const k of (n.dataset.req || '').split(',').filter(Boolean)) {
      const from = el(k); if (!from) continue;
      const fr = from.getBoundingClientRect(), tr = n.getBoundingClientRect(), done = from.classList.contains('rv-done');
      if (n.closest('.rv-fork-box')) { /* tier III decision: from the bottom of each precondition, along the gap under the tree, down to the top edge of the decision box above its card (the card lists the same needs as text) */
        const tb = (body.querySelector('.rv-tree')?.getBoundingClientRect().bottom ?? fr.bottom) - b.top + sy, bt = n.closest('.rv-fork-box').getBoundingClientRect().top - b.top + sy;
        const ci = [...n.parentElement.querySelectorAll('.rv-n')].indexOf(n), req = (n.dataset.req || '').split(',').filter(Boolean), ri = req.indexOf(k);
        const fx0 = fr.left + fr.width / 2 - b.left + sx, fy0 = fr.bottom - b.top + sy, fx1 = tr.left + tr.width / 2 - b.left + sx + (stacked ? (ci ? 90 : -90) : 0), ym = tb + (bt - tb) * (0.3 + 0.4 * ci);
        const cls = `${done ? 'on' : ''} fkreq`;
        d += `<path d="M${fx0},${fy0} L${fx0},${ym} L${fx1},${ym} L${fx1},${bt}" class="${cls}" data-to="${n.dataset.k}" stroke-linejoin="round"/><circle cx="${fx1}" cy="${bt}" r="4" class="${cls}" data-to="${n.dataset.k}"/>`;
        continue;
      }
      const x0 = fr.left + fr.width / 2 - b.left + sx, y0 = fr.bottom - b.top + sy, x1 = tr.left + tr.width / 2 - b.left + sx, y1 = tr.top - b.top + sy, my = (y0 + y1) / 2;
      const gy = (from.closest('.rv-cell')?.getBoundingClientRect().bottom ?? fr.bottom) - b.top + sy + 8; /* other column: along the gap under the source row, then straight down in the target column */
      if (y1 < y0 + 4) { /* same row: side to side */ const [a0, b0] = at(from, fr.left < tr.left ? 'r' : 'l'), [a1, b1] = at(n, fr.left < tr.left ? 'l' : 'r'), mx = (a0 + a1) / 2; d += `<path d="M${a0},${b0} C${mx},${b0} ${mx},${b1} ${a1},${b1}" class="${done ? 'on' : ''}"/>`; continue; }
      d += Math.abs(x0 - x1) < 6 ? `<path d="M${x0},${y0} L${x1},${y1}" class="${done ? 'on' : ''}"/>` : `<path d="M${x0},${y0} L${x0},${gy} L${x1},${gy} L${x1},${y1}" class="${done ? 'on' : ''}" stroke-linejoin="round"/>`;
    }
    if (n.dataset.fork && n.dataset.k < n.dataset.fork) { const o = el(n.dataset.fork); if (o) { const nr = n.getBoundingClientRect(), orr = o.getBoundingClientRect(); if (Math.abs(nr.left - orr.left) < 4) { const [x0, y0] = at(n, 'l'), [x1, y1] = at(o, 'l'); fk += `<path d="M${x0},${y0} C${x0 - 30},${y0} ${x1 - 30},${y1} ${x1},${y1}" class="fk"/>`; } else { const [a, c] = nr.left < orr.left ? [n, o] : [o, n], [x0, y0] = at(a, 'r'), [x1, y1] = at(c, 'l'), mx = (x0 + x1) / 2; fk += `<path d="M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}" class="fk"/>`; } } }
  }
  svg.setAttribute('width', body.scrollWidth); svg.setAttribute('height', body.scrollHeight);
  svg.innerHTML = d + fk;
  /* hovering a decision card lights up the lines that lead to it */
  for (const n of body.querySelectorAll('.rv-fork-box .rv-n')) {
    const set = (on) => svg.querySelectorAll(`[data-to="${n.dataset.k}"]`).forEach((p) => p.classList.toggle('hl', on));
    n.onmouseenter = () => set(true); n.onmouseleave = () => set(false);
  }
}

/** Click inside the tree -> action for the server, { type: 'close' } or null. */
export function researchClick(ctx, act) {
  if (act === 'close') return { type: 'close' };
  if (act?.startsWith('open:')) return { type: 'open', key: act.slice(5) };
  if (act?.startsWith('unit:')) return { type: 'unit', key: act.slice(5) };
  if (!ctx.live || !act?.startsWith('res:')) return null;
  const nd = nodesOf(ctx.faction).find((n) => n.k === act.slice(4));
  return nd && nodeState(nd, ctx) === 'ready' ? { type: 'research', key: nd.k } : null;
}
