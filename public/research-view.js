// research-view.js - the research tree of the head quarters: a big window that opens when the own head quarters (or the research centre) is clicked.
// Pure HTML-string functions plus the line drawing (SVG over the tree), like yard.js. ctx = { lang, faction, research, study, money, live, lab, airLv, radar }.
import { FACTIONS, logoSvg } from './factions.js';
import { BRANCHES, NEEDS_BUILD, buildBlock, nodesOf, researchBlock, forkOther, researchCost, researchTime } from './research-tree.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (n, lang) => `${Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')} $`;
const T = {
  de: { title: 'Forschung', hq: 'Hauptgebäude', close: 'Schließen', done: 'erforscht', req: 'braucht', fork: 'Weiche', or: 'oder', lock: 'gesperrt', noAir: 'Flugplatz fehlt (Gebäude-Menü, 250.000 $)', noSat: 'Satellitenstation fehlt (Gebäude-Menü)', branchHint: 'Von oben nach unten erforschen: jede Stufe baut auf der vorigen auf.', allHint: 'Für alle Fraktionen', tierSub: ['Grundlagen', 'Aufbauend', 'Spitze'], legend: { ready: 'bereit', done: 'erforscht', locked: 'noch gesperrt' }, noMeth: 'Drogenlabor fehlt (Gebäude-Menü, 2.000.000 $)', noFact: (n) => (n > 1 ? `Waffenfabrik Stufe ${n} nötig (Gebäude-Menü)` : 'Waffenfabrik fehlt (Gebäude-Menü, 250.000 $)'), air: 'braucht 3 Landeplätze am Flugplatz', poor: 'zu wenig Geld', go: 'Erforschen', sec: 's', tier: ['Stufe I', 'Stufe II', 'Stufe III'],
    hint: 'Eine Weiche ist endgültig: von den zwei Spitzen mit „Weiche“ kann nur eine erforscht werden.', radio: 'Funkaufklärung: Taktiken des Gegners', none: 'noch nichts bekannt', cd: 's Abklingzeit', ready: 'bereit', tact: { strike: 'Luftschlag', emp: 'EMP', gunship: 'Gunship', nuke: 'Atombombe' } },
  en: { title: 'Research', hq: 'Head quarters', close: 'Close', done: 'researched', req: 'needs', fork: 'Fork', or: 'or', lock: 'locked', noAir: 'Airfield missing (building menu, 250,000 $)', noSat: 'Satellite station missing (building menu)', branchHint: 'Research from top to bottom: every tier builds on the one before.', allHint: 'For every faction', tierSub: ['Basics', 'Advanced', 'Top'], legend: { ready: 'ready', done: 'researched', locked: 'still locked' }, noMeth: 'Drug lab missing (building menu, 2,000,000 $)', noFact: (n) => (n > 1 ? `Weapons factory level ${n} needed (building menu)` : 'Weapons factory missing (building menu, $400,000)'), air: 'needs 3 landing places at the airfield', poor: 'not enough money', go: 'Research', sec: 's', tier: ['Tier I', 'Tier II', 'Tier III'],
    hint: 'A fork is final: of the two tops marked “Fork” only one can be researched.', radio: 'Signals intelligence: enemy tactics', none: 'nothing known yet', cd: 's cooldown', ready: 'ready', tact: { strike: 'Air strike', emp: 'EMP', gunship: 'Gunship', nuke: 'Nuke' } },
};
export const researchText = (lang) => (lang === 'de' ? T.de : T.en);

/** State of one node: done | busy | fork | req | air | nolab | poor | ready. */
export function nodeState(nd, ctx) {
  if (ctx.research?.[nd.k]) return 'done';
  if (ctx.study?.[nd.k] !== undefined) return 'busy';
  const why = researchBlock(nd.k, ctx.faction, ctx.research, ctx.study);
  if (why) return why;
  const bb = buildBlock(nd.k, ctx.faction, { fact: ctx.factLv || 0, air: ctx.air ? 1 : 0, meth: ctx.meth ? 1 : 0, sat: ctx.sat ? 1 : 0 }); // the weapons factory / the airfield must stand
  if (bb) return bb;
  if (ctx.money < researchCost(nd.k, ctx.faction)) return 'poor';
  return 'ready';
}

function nodeHtml(nd, ctx, t) {
  const l = ctx.lang === 'de' ? 0 : 1, st = nodeState(nd, ctx), cost = researchCost(nd.k, ctx.faction), secs = researchTime(nd.k, ctx.faction) / 60;
  const left = ctx.study?.[nd.k], pct = left !== undefined ? Math.round(100 * (1 - left / (secs * 60))) : 0;
  const other = nd.fork ? forkOther(nd.k, ctx.faction) : null;
  const note = st === 'req' ? `${t.req}: ${nd.req.filter((k) => !ctx.research?.[k]).map((k) => nodesOf(ctx.faction).find((o) => o.k === k)?.nm[l] ?? k).join(', ')}` : st === 'fork' ? `${t.lock}: ${other?.nm[l] ?? ''}` : st === 'air' ? t.air : st === 'airf' ? t.noAir : st === 'meth' ? t.noMeth : st === 'sat' ? t.noSat : st === 'fact' ? t.noFact(NEEDS_BUILD[nd.k][1]) : st === 'poor' ? t.poor : '';
  const off = st !== 'ready' || !ctx.live;
  return `<button type="button" class="rv-n rv-${st}${nd.fork ? ' rv-top' : ''}" data-act="res:${nd.k}" data-k="${nd.k}" data-req="${nd.req.join(',')}" data-fork="${other ? other.k : ''}"${off ? ' disabled' : ''} title="${esc(nd.wh[l])}">` +
    `${nd.fork ? `<span class="rv-tier"><em>${t.fork}${other ? ` ${t.or} ${esc(other.nm[l])}` : ''}</em></span>` : ''}` +
    `<b>${esc(nd.nm[l])}</b><span class="rv-what">${esc(nd.wh[l])}</span>` +
    (st === 'done' ? `<i class="rv-cost">✓ ${t.done}</i>` : st === 'busy' ? `<i class="rv-cost">${Math.ceil(left / 60)} ${t.sec}</i><u style="width:${pct}%"></u>` : `<i class="rv-cost">${money(cost, ctx.lang)}</i>`) +
    (note ? `<small class="rv-note">${esc(note)}</small>` : '') + `</button>`;
}

/** The whole tree of the faction as HTML. */
export function researchTree(ctx) {
  const t = researchText(ctx.lang), l = ctx.lang === 'de' ? 0 : 1, nodes = nodesOf(ctx.faction).filter((nd) => !nd.hide), f = FACTIONS[ctx.faction];
  const fname = f ? (f[ctx.lang === 'de' ? 'de' : 'en']?.name ?? ctx.faction) : '';
  const brs = (BRANCHES[ctx.faction] ?? []).filter(([id]) => nodes.some((nd) => nd.br === id));
  const heads = brs.map(([, de, en], i) => `<h4 style="grid-column:${i + 2};grid-row:1"><b>${esc(l ? en : de)}</b></h4>`).join('');
  const tierCells = [1, 2, 3].map((tier) => `<div class="rv-tl" style="grid-column:1;grid-row:${tier + 1}"><b>${t.tier[tier - 1]}</b><small>${t.tierSub[tier - 1]}</small></div>` + brs.map(([id], i) => `<div class="rv-cell" style="grid-column:${i + 2};grid-row:${tier + 1}">${nodes.filter((nd) => nd.br === id && nd.t === tier).map((nd) => nodeHtml(nd, ctx, t)).join('')}</div>`).join('')).join('');
  const rows = `<section class="rv-tree" style="grid-template-columns:120px repeat(${brs.length},minmax(0,1fr))"><div class="rv-corner"></div>${heads}${tierCells}</section>`;
  const common = nodes.filter((nd) => nd.br === 'all');
  const radar = ctx.research?.radio && ctx.radar ? `<div class="rv-radio"><b>${t.radio}</b>${ctx.radar.length ? ctx.radar.map((r) => `<span>${esc(t.tact[r.key] ?? r.key)} · ${r.cd > 0 ? `${r.cd} ${t.cd}` : t.ready}</span>`).join('') : `<span>${t.none}</span>`}</div>` : '';
  return `<div class="rv-head">${logoSvg(ctx.faction)}<div><b>${esc(fname)}</b><span>${t.hq} · ${t.title}</span></div><i class="rv-money">${money(ctx.money, ctx.lang)}</i><button type="button" class="rv-x" data-act="close" aria-label="${t.close}">×</button></div>` +
    `<div class="rv-body" id="rvBody"><svg class="rv-lines" aria-hidden="true"></svg>${common.length ? `<section class="rv-all"><h4><b>${l ? 'General' : 'Allgemein'}</b><small>${t.allHint}</small></h4><div class="rv-strip" style="grid-template-columns:repeat(${Math.max(1, common.length)},minmax(0,1fr))">${common.map((nd) => nodeHtml(nd, ctx, t)).join('')}</div></section>` : ''}<h3 class="rv-fh">${esc(fname)} <small>${t.branchHint}</small></h3>${rows}</div>` +
    `<div class="rv-foot"><span class="rv-leg"><i class="lg-ready"></i>${t.legend.ready}<i class="lg-done"></i>${t.legend.done}<i class="lg-lock"></i>${t.legend.locked}</span><span>${t.hint}</span>${radar}</div>`;
}

/** Draws the lines from every node to its preconditions (SVG over the tree). Call after the HTML is in the page. */
export function drawLines(root) {
  const body = root.querySelector('.rv-body'), svg = root.querySelector('.rv-lines');
  if (!body || !svg) return;
  const b = body.getBoundingClientRect(), sx = body.scrollLeft, sy = body.scrollTop;
  const at = (el, side) => { const r = el.getBoundingClientRect(); return [(side === 'r' ? r.right : r.left) - b.left + sx, r.top + r.height / 2 - b.top + sy]; };
  const el = (k) => body.querySelector(`.rv-n[data-k="${k}"]`);
  let d = '', fk = '';
  for (const n of body.querySelectorAll('.rv-n')) {
    for (const k of (n.dataset.req || '').split(',').filter(Boolean)) {
      const from = el(k); if (!from) continue;
      const fr = from.getBoundingClientRect(), tr = n.getBoundingClientRect(), done = from.classList.contains('rv-done');
      const x0 = fr.left + fr.width / 2 - b.left + sx, y0 = fr.bottom - b.top + sy, x1 = tr.left + tr.width / 2 - b.left + sx, y1 = tr.top - b.top + sy, my = (y0 + y1) / 2;
      const gy = (from.closest('.rv-cell')?.getBoundingClientRect().bottom ?? fr.bottom) - b.top + sy + 8; /* other column: along the gap under the source row, then straight down in the target column */
      if (y1 < y0 + 4) { /* same row: side to side */ const [a0, b0] = at(from, fr.left < tr.left ? 'r' : 'l'), [a1, b1] = at(n, fr.left < tr.left ? 'l' : 'r'), mx = (a0 + a1) / 2; d += `<path d="M${a0},${b0} C${mx},${b0} ${mx},${b1} ${a1},${b1}" class="${done ? 'on' : ''}"/>`; continue; }
      d += Math.abs(x0 - x1) < 6 ? `<path d="M${x0},${y0} L${x1},${y1}" class="${done ? 'on' : ''}"/>` : `<path d="M${x0},${y0} L${x0},${gy} L${x1},${gy} L${x1},${y1}" class="${done ? 'on' : ''}" stroke-linejoin="round"/>`;
    }
    if (n.dataset.fork && n.dataset.k < n.dataset.fork) { const o = el(n.dataset.fork); if (o) { const nr = n.getBoundingClientRect(), orr = o.getBoundingClientRect(); if (Math.abs(nr.left - orr.left) < 4) { const [x0, y0] = at(n, 'l'), [x1, y1] = at(o, 'l'); fk += `<path d="M${x0},${y0} C${x0 - 30},${y0} ${x1 - 30},${y1} ${x1},${y1}" class="fk"/>`; } else { const [a, c] = nr.left < orr.left ? [n, o] : [o, n], [x0, y0] = at(a, 'r'), [x1, y1] = at(c, 'l'), mx = (x0 + x1) / 2; fk += `<path d="M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}" class="fk"/>`; } } }
  }
  svg.setAttribute('width', body.scrollWidth); svg.setAttribute('height', body.scrollHeight);
  svg.innerHTML = d + fk;
}

/** Click inside the tree -> action for the server, { type: 'close' } or null. */
export function researchClick(ctx, act) {
  if (act === 'close') return { type: 'close' };
  if (!ctx.live || !act?.startsWith('res:')) return null;
  const nd = nodesOf(ctx.faction).find((n) => n.k === act.slice(4));
  return nd && nodeState(nd, ctx) === 'ready' ? { type: 'research', key: nd.k } : null;
}
