// op-view.js - the page of the mode "Operation" (docs/features/operation.md): choice of the factions, planning, the running round, results. The rules are in op.js, the map in op-map.js;
// the picture is the stage of the map editor (map-view3d.js, unit-stage.js). The player always has the west side (team 0), the computer the east.
import { SHOW } from './unit-stage.js';
import { tally } from './duel-sim.js';
import { cardName, TIER } from './rt-cards.js';
import { FACTIONS, PLAYABLE_IDS, logoSvg } from './factions.js';
import { revealRadius } from './sim.js';
import { buildFogGrid } from './fog.js';
import { current } from './colors.js';
import { createMapScene } from './map-view3d.js';
import { GOALS, startOf } from './op-map.js';
import { unitStats } from './unit-stats.js';
import { giftChips, unitPic, icon } from './op-icons.js';
import * as OPS from './op.js';
import { STRIKE, EMP } from './sim.js';
import { researchTree, researchClick, drawLines, mountModel } from './research-view.js';
import { createCardModel } from './card-model.js';

const { OP, LAST } = OPS, ABC = ['A', 'B', 'C'];
const T = {
  de: {
    title: 'Operation', sub: 'Fünf Runden, drei Trupps, am Ende die Schlacht um die Zitadelle.', mine: 'Deine Fraktion', foe: 'Gegner (Bot)', start: 'Operation starten', close: 'Verlassen', sure: 'Wirklich verlassen?', load: 'Karte wird aufgebaut …',
    round: (n) => `Runde ${n} von 5`, final: 'Finale', plan: 'Planung', ready: 'Bereit', end: 'Zug beenden', endHint: 'Den Rest des Kampfes sofort ausrechnen. Das Ergebnis ist dasselbe wie beim Zusehen.', lab: 'Forschung', labHint: 'Forschung im Hauptgebäude: aus dem Budget, wirkt sofort und bis zum Ende', squad: 'Trupp', units: (n) => `${n} ${n === 1 ? 'Einheit' : 'Einheiten'}`, goal: 'Ziel', none: 'kein Ziel', spot: 'Punkt auf der Karte', hold: 'Halten', go: 'Weiter', turn: 'Umlenken', turnHint: 'Klicke auf das neue Ziel.',
    from: 'Start', base: 'Basis', tier: (r) => `ab Runde ${r}`, strikes: (n) => `Taktikschläge: ${n}`, strikeHint: 'Klicke auf das Ziel des Schlags.', turns: (n) => `Umlenken: noch ${n}×`,
    gifts: 'Diese Runde', nextGifts: 'Nächste Runde', free: 'niemand', holder: 'Gehalten von', hold3: (s) => `${s} s allein halten`, both: 'Halten bringt Boni', hintMove: 'Klick: Ziel', hintBuy: 'Karte: kaufen', hintSell: 'Rechtsklick: zurück', nothing: 'nichts', reserves: 'Reserven fürs Finale', next: 'Zur Planung', again: 'Neue Operation', menu: 'Zum Hauptmenü',
    won: 'Runde gewonnen', lost: 'Runde verloren', draw: 'Keiner hat die Runde gewonnen', wonS: 'Du bekommst eine Reserve fürs Finale.', lostS: 'Der Gegner bekommt eine Reserve fürs Finale.', drawS: 'Niemand bekommt eine Reserve.', held: 'Ziel gehalten', heldFirst: (s) => `Ziel gehalten · wer zuerst ${s} s hat, gewinnt`, left: 'Überlebende', you: 'Du', enemy: 'Gegner',
    win: 'Sieg', lose: 'Niederlage', even: 'Unentschieden', winS: { held: 'Du hast die Zitadelle gehalten.', time: 'Du hast die Zitadelle länger gehalten.', alone: 'Der Gegner hat keine Truppen mehr.', power: 'Deine Truppen sind am Ende stärker.' }, loseS: { held: 'Der Gegner hat die Zitadelle gehalten.', time: 'Der Gegner hat die Zitadelle länger gehalten.', alone: 'Du hast keine Truppen mehr.', power: 'Die Truppen des Gegners sind am Ende stärker.' },
    bought: 'Eingesetzt', kills: 'Abschüsse', dmg: 'Schaden', opens: 'öffnet im Finale', fav: (f) => `Lieblingsziel von ${f}`, secs: (s) => `${s} s allein halten`, pause: 'Pause', speed: 'Tempo', wave: 'Reserve trifft ein', eWave: 'Reserve des Gegners trifft ein',
    err: { money: 'Nicht genug Geld.', cap: `Höchstens ${OP.cap} Einheiten.`, tier: 'Dieses Tier ist noch gesperrt.', turns: 'Du hast in dieser Runde schon umgelenkt.', used: 'Kein Taktikschlag mehr übrig.', bad: 'Dorthin kommt niemand.', none: 'Davon hast du in diesem Trupp nichts neu gekauft.' },
    g: { money: (v) => `+${v} $`, free: (v) => `Gratis: ${v}`, heal: (v) => `Überlebende +${v} % Leben`, radio: 'Zeigt die Ziele der gegnerischen Trupps', depot: 'Neue Einheiten können hier starten', off: (v) => `Fahrzeuge ${v} % billiger`, strikes: 'Ein Taktikschlag mehr', cheap: (v) => `Taktikschlag ${v} % billiger` },
  },
  en: {
    title: 'Operation', sub: 'Five rounds, three squads, and at the end the battle for the citadel.', mine: 'Your faction', foe: 'Opponent (bot)', start: 'Start operation', close: 'Leave', sure: 'Really leave?', load: 'Building the map …',
    round: (n) => `Round ${n} of 5`, final: 'Final battle', plan: 'Planning', ready: 'Ready', end: 'End turn', endHint: 'Compute the rest of the fight at once. The result is the same as when watching.', lab: 'Research', labHint: 'Research in the head quarters: paid from the budget, at work at once and to the end', squad: 'Squad', units: (n) => `${n} ${n === 1 ? 'unit' : 'units'}`, goal: 'Goal', none: 'no goal', spot: 'Point on the map', hold: 'Hold', go: 'Go on', turn: 'Redirect', turnHint: 'Click the new goal.',
    from: 'Start', base: 'Base', tier: (r) => `from round ${r}`, strikes: (n) => `Tactical strikes: ${n}`, strikeHint: 'Click the target of the strike.', turns: (n) => `Redirects left: ${n}`,
    gifts: 'This round', nextGifts: 'Next round', free: 'nobody', holder: 'Held by', hold3: (s) => `hold alone for ${s} s`, both: 'Holding brings bonuses', hintMove: 'Click: goal', hintBuy: 'Card: buy', hintSell: 'Right click: back', nothing: 'nothing', reserves: 'Reserves for the final battle', next: 'To the planning', again: 'New operation', menu: 'To the main menu',
    won: 'Round won', lost: 'Round lost', draw: 'Nobody won the round', wonS: 'You get a reserve for the final battle.', lostS: 'The opponent gets a reserve for the final battle.', drawS: 'Nobody gets a reserve.', held: 'Goal held', heldFirst: (s) => `Goal held · first to ${s} s wins`, left: 'Survivors', you: 'You', enemy: 'Opponent',
    win: 'Victory', lose: 'Defeat', even: 'Draw', winS: { held: 'You held the citadel.', time: 'You held the citadel longer.', alone: 'The opponent has no troops left.', power: 'Your troops are stronger in the end.' }, loseS: { held: 'The opponent held the citadel.', time: 'The opponent held the citadel longer.', alone: 'You have no troops left.', power: 'The troops of the opponent are stronger in the end.' },
    bought: 'Fielded', kills: 'Kills', dmg: 'Damage', opens: 'opens in the final battle', fav: (f) => `Favourite of ${f}`, secs: (s) => `hold alone for ${s} s`, pause: 'Pause', speed: 'Speed', wave: 'Your reserve arrives', eWave: 'A reserve of the opponent arrives',
    err: { money: 'Not enough money.', cap: `At most ${OP.cap} units.`, tier: 'This tier is still locked.', turns: 'You have already redirected in this round.', used: 'No tactical strike left.', bad: 'Nobody can get there.', none: 'You bought none of these for this squad.' },
    g: { money: (v) => `+$${v}`, free: (v) => `Free: ${v}`, heal: (v) => `Survivors +${v} % health`, radio: 'Shows the goals of the enemy squads', depot: 'New units may start here', off: (v) => `Vehicles ${v} % cheaper`, strikes: 'One more tactical strike', cheap: (v) => `Tactical strike ${v} % cheaper` },
  },
};
const PLACES = { hospital: ['Krankenhaus', 'Hospital'], market: ['Supermarkt', 'Supermarket'], depot: ['Logistikzentrum', 'Logistics centre'], police: ['Polizeiwache', 'Police station'], factory: ['Fabrik', 'Factory'], foundry: ['Gießerei', 'Foundry'], inn: ['Karawanserei', 'Caravanserai'], fuel: ['Tankstelle', 'Filling station'], relay: ['Funkstation', 'Relay station'], cityhall: ['Rathaus', 'Town hall'], scrapyard: ['Schrottplatz', 'Scrapyard'] };

/** Opens the mode over the main menu; done() after closing. */
export function openOperation(lang, done) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], loc = l === 'de' ? 'de-DE' : 'en-US', num = (v) => Math.round(v).toLocaleString(loc), short = (v) => (v >= 1e6 ? (v / 1e6).toLocaleString(loc, { maximumFractionDigits: 2 }) + 'M' : num(v / 1000) + 'k'), plain = (k) => cardName(k, l).replace(/\u00ad/g, ''), facName = (f) => FACTIONS[f][l].name;
  const clock = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, place = (key) => PLACES[key][l === 'de' ? 0 : 1], view = SHOW.view, keys = new Set();
  let M = null, scene = null, fly = null, follow = null, sq = 0, tool = null, paused = false, speed = 1, skip = false, pointer = null, heldWhat = '', facs = ['aegis', 'krasny'], phase = '', resT = 0, noteT = 0, wavesSeen = 0, fogT = 0, sig = ''; const fogMem = { m: null }, seen = new Map();
  try { const s = JSON.parse(localStorage.getItem('wf_op')); if (Array.isArray(s) && s.length === 2 && s.every((f) => PLAYABLE_IDS.includes(f))) facs = s; } catch { /* first time */ }

  const el = document.createElement('div'); el.id = 'op'; el.lang = l; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  el.style.setProperty('--c0', current.own); el.style.setProperty('--c1', current.enemy);
  el.innerHTML = `<svg class="op-svg" aria-hidden="true"></svg><div class="op-marks"></div>
<header class="op-top" hidden><div class="op-h"><b class="op-r"></b><span class="op-g"></span></div><div class="op-bars"><i class="op-b0"></i><time></time><i class="op-b1"></i></div><div class="op-what"></div><div class="op-own"></div></header>
<nav class="op-nav"><button type="button" data-act="close">✕ ${t.close}</button><span class="op-run" hidden><button type="button" data-act="pause" aria-label="${t.pause}">⏸</button>${[1, 2, 4].map((s) => `<button type="button" data-speed="${s}" aria-label="${t.speed} ${s}">${s}×</button>`).join('')}</span></nav>
<section class="op-sq" hidden></section><section class="op-info" hidden></section><footer class="op-foot" hidden></footer><div class="op-note" role="status" hidden></div><div class="op-pop" hidden></div><div class="op-box"></div>`;
  const $ = (s) => el.querySelector(s), btn = (act, label, cls = '', more = '') => `<button type="button" data-act="${act}" class="${cls}" ${more}>${label}</button>`;
  const say = (s) => { $('.op-note').textContent = s; $('.op-note').hidden = !s; clearTimeout(noteT); if (s) noteT = setTimeout(() => say(''), 3200); }, tell = (e) => { if (e) say(t.err[e] ?? t.err.bad); return !e; };

  /** What a building gives: pictures (op-icons.js), the words of t.g only on pointing at them. */
  const chips = (gift) => giftChips(gift, facs[0], { short, plain, num, g: t.g });
  const bpic = (key, cls = '') => `<span class="op-bp ${cls}" style="background-image:url(/img/op/${key}.webp)"></span>`;
  const sideOf = (i) => { const o = M.b.hz.own[i]; return o < 0 ? 'free' : String(o); };
  /** One card of a building that is held: its picture and what it gives. */
  const giftCard = (k, cls = '') => `<figure class="op-gc ${cls}" data-go="${k.id}">${bpic(k.key, 'op-wide')}<figcaption><b>${place(k.key)}</b><span class="op-chips">${chips(OPS.giftOf(k, facs[cls === 'op-theirs' ? 1 : 0]))}</span></figcaption></figure>`;
  /** Nothing held yet: hold a building, get its gift — told in pictures. */
  const howTo = () => `<div class="op-how" title="${t.both}">${bpic('market')}${icon('arrow')}<span class="op-pen" data-own="0"></span>${icon('arrow')}<span class="op-chips">${chips(OPS.GIFTS.market)}</span></div>`;
  const held = (team) => M.keys.filter((_, i) => M.b.hz.own[i] === team);
  const goalName = (to) => { if (!to) return t.none; const k = M.keys.find((q) => q.id === to.id), g = GOALS.find((q) => q.id === to.id); return k ? place(k.key) : g ? g[l] : t.spot; };

  // ---- the choice before the match ----
  function choice() {
    const row = (side, label) => `<div class="op-fr"><span>${label}</span>${PLAYABLE_IDS.map((f) => `<button type="button" data-fac="${f}" data-side="${side}" aria-pressed="${facs[side] === f}">${logoSvg(f)}<b>${facName(f)}</b></button>`).join('')}</div>`;
    $('.op-box').hidden = false; $('.op-box').className = 'op-box op-first'; $('.op-box').innerHTML = `<h2>${t.title}</h2><p>${t.sub}</p>${row(0, t.mine)}${row(1, t.foe)}<div class="op-go">${btn('start', t.start, 'op-hot')}</div>`;
  }
  function start() {
    try { localStorage.setItem('wf_op', JSON.stringify(facs)); } catch { /* private */ }
    $('.op-box').innerHTML = `<h2>${t.load}</h2>`;
    setTimeout(() => { // one picture for the words
      if (!el.isConnected) return; M = OPS.newMatch(facs, { seed: (Math.random() * 1e6) | 0, bots: [1] }); scene ??= createMapScene(() => M.map); scene.sync('all'); scene.grid(false); SHOW.scene = scene; SHOW.startDuel(M.f); SHOW.duel.aimed = true; SHOW.duel.follow = (id) => { follow = id; view.d = want = Math.min(view.d, 2200); };
      seen.clear(); fogMem.m = null; phase = ''; paused = false; sq = 0; tool = null; wavesSeen = 0; view.lim = [-200, M.map.w + 200, -200, M.map.h + 200]; view.max = 19500; home(); document.body.classList.add('stage'); $('.op-box').hidden = true; el.focus({ preventScroll: true });
    }, 60);
  }
  const home = () => { Object.assign(view, { x: M.map.w * 0.33, y: M.map.h / 2, yaw: 0, pitch: 0.95, d: 10000, shift: 0 }); want = view.d; fly = null; };
  /** Glides to a point of the map; d: distance of the camera. */
  const lookAt = (x, y, d = view.d) => { fly = { x, y, d }; delete view.grab; };
  /** Chooses a squad and brings it into the middle of the picture; an empty one: the place where its new units appear. */
  function pickSquad(i) {
    sq = i; follow = null; const u = OPS.alive(M, 0, i), c = mid(i);
    if (c) { const spread = u.reduce((a, q) => Math.max(a, Math.hypot(q.x - c.x, (q.y - c.y) * 1.6)), 0); lookAt(c.x, c.y, Math.max(2400, Math.min(6000, 2200 + spread * 2))); }
    else { const from = M.keys.find((k) => k.id === M.b.op.squads[0][i].from), a = from ? from.to : startOf(0, i); lookAt(a.x, a.y, 3000); }
  }
  /** The unit that was clicked shows the window and the range of a match (game.js); null: none. */
  function choose(u) { SHOW.duel.sel = u ? u.id : null; follow = null; if (!u) unitStats(null); }

  // ---- panels: made anew only when something they show has changed ----
  function panels() {
    const S = M.b.op.squads[0], plan = M.phase === 'plan', fight = M.phase === 'fight', g = M.gifts[0], squads = S.map((_, i) => OPS.alive(M, 0, i)), own = M.keys.map((_, i) => M.b.hz.own[i]);
    const now = JSON.stringify([M.phase, M.round, sq, tool, squads.map((u) => u.length), own, S.map((s) => [s.to?.id, s.hold, s.from]), M.money[0], M.turns[0], M.strikes[0], M.wins, M.buyN, paused, speed, skip]); if (now === sig) return; sig = now;
    $('.op-top').hidden = $('.op-sq').hidden = $('.op-foot').hidden = false; $('.op-run').hidden = !fight; $('[data-act=pause]').setAttribute('aria-pressed', String(paused)); for (const b of el.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(+b.dataset.speed === speed));
    $('.op-r').textContent = (M.round === LAST ? t.final : t.round(M.round + 1)) + (plan ? ' · ' + t.plan : ''); $('.op-g').textContent = OPS.goalOfRound(M)[l];
    // every building that counts: mine on the left, free in the middle, the enemy's on the right
    const order = [0, -1, 1].flatMap((o) => M.keys.filter((_, i) => own[i] === o));
    $('.op-own').innerHTML = `<b class="op-n0">${own.filter((o) => o === 0).length}</b>${order.map((k) => { const i = M.keys.indexOf(k); return `<button type="button" data-go="${k.id}" data-own="${sideOf(i)}" aria-label="${place(k.key)}">${bpic(k.key)}</button>`; }).join('')}<b class="op-n1">${own.filter((o) => o === 1).length}</b>`;
    $('.op-sq').innerHTML = S.map((s, i) => `<div class="op-s" data-sq="${i}" aria-current="${i === sq}"><div class="op-sn"><button type="button" data-sq="${i}" aria-label="${t.squad} ${ABC[i]}: ${t.units(squads[i].length)}"><b>${ABC[i]}</b></button><span class="op-comp">${composition(squads[i])}</span></div><p class="op-goalrow" title="${t.goal}">${icon('flag')}${goalPic(s.to)}<b>${goalName(s.to)}</b></p>${plan && g.depots.length ? `<p class="op-from">${icon('spawn')}${[null, ...g.depots].map((d, j) => `<button type="button" data-from="${d ?? ''}" data-sq="${i}" aria-pressed="${(s.from ?? null) === d}">${d ? place('depot') + (g.depots.length > 1 ? ' ' + j : '') : t.base}</button>`).join('')}</p>` : ''}${fight ? `<p class="op-from"><button type="button" data-hold="${i}" aria-pressed="${s.hold}">${s.hold ? '▶ ' + t.go : '■ ' + t.hold}</button><button type="button" data-turn="${i}" ${M.turns[0] > 0 ? '' : 'disabled'} aria-pressed="${tool?.turn === i}">${t.turn}</button></p>` : ''}</div>`).join('') + (fight ? `<p class="op-t">${t.turns(M.turns[0])}</p>` : '');
    if (plan) {
      const cnt = (k) => M.bought.filter((q) => q.team === 0 && q.squad === sq && q.k === k).length;
      $('.op-foot').innerHTML = `<div class="op-m"><b>${num(M.money[0])} $</b><span>${t.squad} ${ABC[sq]}</span><button type="button" class="op-lab-b" data-act="lab" title="${t.labHint}">${icon('flask')}${t.lab}</button></div><div class="op-cards">${OPS.opCards(facs[0]).map((k) => { const sale = OPS.onSale(k, M.round), p = OPS.priceFor(M, 0, k), c = cnt(k); return `<button type="button" class="op-c" data-card="${k}" ${sale ? '' : 'disabled'} data-poor="${p > M.money[0]}" title="${plain(k)} · Tier ${TIER[k]}"><i style="background-image:url(/img/card/${k}.webp)"></i><em>${'I'.repeat(TIER[k] < 4 ? TIER[k] : 0) || 'IV'}</em><span>${plain(k)}</span><small>${sale ? short(p) : t.tier(OP.tier.findIndex((v) => v >= TIER[k]) + 1)}</small>${c ? `<b>${c}</b>` : ''}</button>`; }).join('')}</div>${btn('ready', t.ready, 'op-hot')}`;
    } else if (fight) $('.op-foot').innerHTML = `<div class="op-m"><b>${num(M.money[0])} $</b><span>${t.strikes(M.strikes[0])}</span></div><div class="op-cards">${OPS.OP_TACS.map((k) => { const p = OPS.strikePrice(M, 0, k); return `<button type="button" class="op-c" data-tac="${k}" ${M.strikes[0] > 0 ? '' : 'disabled'} data-poor="${p > M.money[0]}" aria-pressed="${tool?.strike === k}"><i style="background-image:url(/img/card/${k}.webp)"></i><span>${plain(k)}</span><small>${short(p)}</small></button>`; }).join('')}</div><button type="button" class="op-hot" data-act="skip" title="${t.endHint}" ${skip ? 'disabled' : ''}>${t.end}</button>`;
    else $('.op-foot').hidden = true;
    // the right side: what helps in this round, and while it runs what the next one will bring
    const mine = plan ? M.keys.filter((k) => g.from.includes(k.id)) : held(0), pips = (team) => `<span class="op-pips" data-own="${team}" title="${team ? t.enemy : t.you}: ${M.wins[team]}">${Array.from({ length: 4 }, (_, i) => `<i${i < M.wins[team] ? ' class="on"' : ''}></i>`).join('')}</span>`;
    $('.op-info').hidden = !(plan || (fight && M.round !== LAST));
    $('.op-info').innerHTML = `<h3>${plan ? t.gifts : icon('arrow') + t.nextGifts}</h3>${mine.length ? `<div class="op-gcs">${mine.map((k) => giftCard(k)).join('')}</div>` : howTo()}` + (plan ? `<h3 title="${t.reserves}">${icon('box')}${t.final}</h3><p class="op-res">${pips(0)}${pips(1)}</p><p class="op-help"><span title="${t.hintMove}"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>${icon('click')}${icon('flag')}</span><span title="${t.hintBuy}">${icon('mouse', 'op-left')}${icon('plus')}</span><span title="${t.hintSell}">${icon('mouse', 'op-right')}${icon('undo')}</span></p>` : '');
    marks();
  }
  /** The men of a squad as pictures with their number. */
  const composition = (us) => { const m = new Map(); for (const u of us) m.set(u.card, (m.get(u.card) ?? 0) + 1); return m.size ? [...m].map(([k, n]) => unitPic(k, k === 'rek' ? Math.ceil(n / 3) : n, plain(k))).join('') : '<span class="op-u op-empty"></span>'; };
  const goalPic = (to) => { const k = to && M.keys.find((q) => q.id === to.id); return k ? bpic(k.key) : ''; };
  function result() {
    const r = M.result, w = r.winner; resT = 20; tool = null;
    const mine = held(0), theirs = held(1);
    $('.op-box').className = 'op-box op-first'; $('.op-box').hidden = false; $('.op-info').hidden = true;
    $('.op-box').innerHTML = `<h2 style="color:var(--c${w ?? 'n'})">${w === 0 ? t.won : w === 1 ? t.lost : t.draw}</h2><p>${w === 0 ? t.wonS : w === 1 ? t.lostS : t.drawS}</p><table><tr><th></th><th>${t.you}</th><th>${t.enemy}</th></tr><tr><td>${t.held}</td><td>${num(r.hold[0])} s</td><td>${num(r.hold[1])} s</td></tr><tr><td>${t.left}</td><td>${r.left[0]}</td><td>${r.left[1]}</td></tr><tr><td>${t.reserves}</td><td>${M.wins[0]}</td><td>${M.wins[1]}</td></tr></table><h3>${icon('arrow')}${t.nextGifts}</h3>${mine.length ? `<div class="op-gcs op-big">${mine.map((k) => giftCard(k)).join('')}</div>` : howTo()}${theirs.length ? `<h3 class="op-them-h">${t.enemy}</h3><div class="op-gcs op-small">${theirs.map((k) => giftCard(k, 'op-theirs')).join('')}</div>` : ''}<div class="op-go">${btn('next', t.next, 'op-hot')}</div>`;
  }
  function over() { say('');
    const o = M.over, w = o.winner, s = tally(M.f).map((q) => Object.values(q).reduce((a, c) => ({ n: a.n + c.n, alive: a.alive + c.alive, kills: a.kills + c.kills, dmg: a.dmg + c.dmg }), { n: 0, alive: 0, kills: 0, dmg: 0 })), tr = (label, f) => `<tr><td>${label}</td><td>${f(0)}</td><td>${f(1)}</td></tr>`;
    $('.op-box').className = 'op-box'; $('.op-box').hidden = false; $('.op-sq').hidden = true;
    $('.op-box').innerHTML = `<h2 style="color:var(--c${w ?? 'n'})">${w === 0 ? t.win : w === 1 ? t.lose : t.even}</h2><p>${w === null ? '' : (w === 0 ? t.winS : t.loseS)[o.why] ?? ''}</p><table><tr><th></th><th>${t.you}</th><th>${t.enemy}</th></tr>${tr(t.held, (i) => num(M.hold[i]) + ' s')}${tr(t.bought, (i) => s[i].n)}${tr(t.left, (i) => s[i].alive)}${tr(t.kills, (i) => num(s[i].kills))}${tr(t.dmg, (i) => num(s[i].dmg))}</table><div class="op-go">${btn('again', t.again, 'op-hot')}${btn('close', t.menu)}</div>`;
  }

  // ---- the head quarters: the research tree, as in Classic (op.js research: paid from the budget, at work at once) ----
  const tree = document.createElement('div'); tree.className = 'um-rtree op-tree'; tree.hidden = true; tree.style.setProperty('--off', JSON.stringify(l === 'en' ? 'no effect here' : 'hier ohne Wirkung')); tree.innerHTML = '<div class="rv-win"></div>'; let treeOpen = '', treeUnit = '', treeKey = '', treeCM = null;
  const hqAt = () => M.map.items.find((i) => i.a === 'hq' && i.team === 0);
  const treeCtx = () => ({ open: treeOpen, unit: treeUnit, lang: l, faction: M.facs[0], research: M.res[0], study: {}, money: M.money[0], live: M.phase === 'plan', off: OPS.OP_NO_RESEARCH, why: (k) => OPS.researchWhy(M, 0, k), noBuild: true, instant: true, air: true, airLv: 3, factLv: 3, meth: true, sat: true, radar: [] });
  function drawTree(force) {
    if (tree.hidden) return; if (!M || M.phase !== 'plan') return closeTree(); const c = treeCtx(), key = JSON.stringify([c.open, c.unit, c.research, c.money]); if (!force && key === treeKey) return; treeKey = key;
    const w = tree.firstChild, top = w.querySelector('.rv-body')?.scrollTop || 0; w.innerHTML = researchTree(c); const body = w.querySelector('.rv-body'); if (body) body.scrollTop = top; drawLines(w); if (w.querySelector('.rv-model')) mountModel(w, (treeCM ??= createCardModel())); else treeCM?.hide();
  }
  function openTree() { if (!M || M.phase !== 'plan') return; tool = null; popup(null); choose(null); treeOpen = treeUnit = ''; tree.hidden = false; drawTree(true); setTimeout(() => drawTree(true), 400); }
  function closeTree() { tree.hidden = true; treeCM?.hide(); }
  tree.addEventListener('click', (e) => {
    e.stopPropagation(); if (e.target === tree) return closeTree(); const hit = e.target.closest('[data-act]'); if (!hit || !M) return; const a = researchClick(treeCtx(), hit.dataset.act); if (!a) return;
    if (a.type === 'close') closeTree(); else if (a.type === 'open') { treeOpen = a.key; treeUnit = ''; drawTree(true); } else if (a.type === 'unit') { treeUnit = a.key; drawTree(true); } else { tell(OPS.research(M, 0, a.key)); sig = ''; drawTree(true); }
    el.focus({ preventScroll: true });
  });
  for (const q of ['pointerdown', 'pointerup', 'wheel', 'contextmenu']) tree.addEventListener(q, (e) => { e.stopPropagation(); if (q === 'contextmenu') e.preventDefault(); });
  el.append(tree);

  // ---- marks over the map ----
  let tags = [];
  function marks() {
    const g = OPS.goalOfRound(M), end = GOALS[LAST], S = M.b.op.squads, list = [], fog = !M.b.gnss[0];
    if (g !== end) list.push({ x: end.x, y: end.y, z: 260, cls: 'op-end', html: `<b>${end[l]}</b><small>${t.opens}</small>`, to: null });
    list.push({ x: g.x, y: g.y, z: 200, cls: 'op-goal', html: `<b>${g[l]}</b>`, to: 'goal' });
    M.keys.forEach((k, i) => list.push({ x: k.to.x, y: k.to.y, z: 120, cls: 'op-key' + (k.fac ? ' op-fav' : ''), key: i, html: `<i class="op-pen"></i><span class="op-card">${bpic(k.key)}<span class="op-chips">${chips(OPS.giftOf(k, facs[0]))}</span>${k.fac ? icon('star', 'op-star') : ''}</span>` }));
    ABC.forEach((a, i) => list.push({ squad: i, z: 90, cls: 'op-tag', html: `<b>${a}</b>` })); if (M.gifts[0].radio && fog && M.phase === 'plan') ABC.forEach((a, i) => S[1][i].to && list.push({ x: S[1][i].to.x + 130 * (i - 1), y: S[1][i].to.y, z: 20, cls: 'op-foe', html: `<b>◎ ${a}</b>` }));
    const hq = M.phase === 'plan' && hqAt(); if (hq) list.push({ x: hq.x, y: hq.y, z: 200, cls: 'op-lab', html: `<button type="button" data-oplab title="${t.lab}">${icon('flask')}<b>${t.lab}</b><i>${Object.keys(M.res[0]).length || ''}</i></button>`, to: 'lab' });
    $('.op-marks').innerHTML = list.map((m, i) => `<div class="${m.cls}" data-m="${i}">${m.html}</div>`).join(''); tags = list.map((m, i) => ({ ...m, o: $('.op-marks').children[i], at: '' }));
  }
  const mid = (i) => { const u = OPS.alive(M, 0, i); if (!u.length) return null; let best = null, bd = Infinity; const mx = u.reduce((a, q) => a + q.x, 0) / u.length, my = u.reduce((a, q) => a + q.y, 0) / u.length; for (const q of u) { const d = Math.hypot(q.x - mx, q.y - my); if (d < bd) { bd = d; best = q; } } return best; };
  const ring = (x, y, r) => { const p = []; for (let i = 0; i < 48; i++) { const q = scene.px(x + r * Math.cos((i * Math.PI) / 24), y + r * Math.sin((i * Math.PI) / 24)); if (!q) return ''; p.push(q.map((v) => v.toFixed(1)).join()); } return p.join(' '); };
  /** Pointing at a building: its picture large, who holds it, what it gives. */
  function popup(id, at) {
    const o = $('.op-pop'), i = M ? M.keys.findIndex((k) => k.id === id) : -1; if (i < 0) { o.hidden = true; o.dataset.id = ''; return; }
    const k = M.keys[i], own = M.b.hz.own[i];
    o.dataset.id = id; o.innerHTML = `${bpic(k.key, 'op-hero')}<div><b>${place(k.key)}</b><p class="op-holder" data-own="${sideOf(i)}" title="${t.holder}"><i class="op-pen" data-own="${sideOf(i)}"></i>${own < 0 ? t.free : own ? t.enemy : t.you}<span title="${t.hold3(k.secs)}">${icon('clock')}${k.secs} s</span></p><span class="op-chips">${chips(OPS.giftOf(k, facs[0]))}</span>${k.fac ? `<p class="op-favline" title="${t.fav(facName(k.fac))}">${icon('star', 'op-star')}${logoSvg(k.fac)}</p>` : ''}</div>`;
    o.hidden = false; const w = o.offsetWidth, h = o.offsetHeight, left = at.right + 10 + w > innerWidth ? at.left - 10 - w : at.right + 10;
    const under = at.top < 130; // from the strip in the head it opens below, so the head stays readable
    o.style.left = Math.max(6, Math.min(innerWidth - w - 6, under ? at.left + at.width / 2 - w / 2 : left)) + 'px'; o.style.top = (under ? at.bottom + 12 : Math.max(6, Math.min(innerHeight - h - 6, at.top + at.height / 2 - h / 2))) + 'px';
  }
  el.addEventListener('pointerover', (e) => {
    const go = e.target.closest('[data-go]'), m = e.target.closest('[data-m]'), k = m && tags[+m.dataset.m]?.key; if (cam) return;
    if (go) popup(go.dataset.go, go.getBoundingClientRect()); else if (k !== undefined && k !== null && m) popup(M.keys[k].id, m.getBoundingClientRect()); else if (!$('.op-pop').hidden) popup(null);
  });
  function overlay() {
    const g = OPS.goalOfRound(M), v = M.inZone, col = M.phase !== 'fight' || v[0] === v[1] ? '#ffd98a' : v[0] > v[1] ? 'var(--c0)' : 'var(--c1)', p = M.phase === 'over' ? '' : ring(g.x, g.y, g.r); let h = p ? `<polygon points="${p}" style="--z:${col}" class="op-zone"/>` : '';
    M.b.op.squads[0].forEach((s, i) => { const u = mid(i); if (!u || !s.to || M.phase === 'over') return; const a = scene.px(u.x, u.y), b = scene.px(s.to.x, s.to.y); if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 30) h += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="op-way${i === sq ? ' op-on' : ''}"/>`; });
    $('.op-svg').innerHTML = h;
    for (const m of tags) {
      const w = m.squad !== undefined ? mid(m.squad) : m, q = w && scene.px(w.x, w.y, m.z); if (m.key !== undefined) { const o = M.b.hz.own[m.key], side = sideOf(m.key); if (m.o.dataset.own !== side) m.o.dataset.own = side; scene.tint(M.keys[m.key].item, o < 0 ? null : o ? current.enemy : current.own); } if (m.squad !== undefined) m.o.dataset.on = m.squad === sq;
      const at = q ? `translate(-50%,-100%) translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)` : ''; m.o.style.display = q ? '' : 'none'; if (q) m.o.style.transform = at;
    }
  }
  function hud() { const c = M.phase === 'plan' ? M.left : M.phase === 'fight' ? M.left : 0, full = M.round === LAST ? OP.win : Math.max(30, M.hold[0], M.hold[1]); $('time').textContent = clock(c); $('.op-b0').style.setProperty('--v', M.hold[0] / full); $('.op-b1').style.setProperty('--v', M.hold[1] / full); $('.op-b0').textContent = num(M.hold[0]) + ' s'; $('.op-b1').textContent = num(M.hold[1]) + ' s';
    const what = icon('flag') + (M.round === LAST ? t.heldFirst(OP.win) : t.held); if (what !== heldWhat) $('.op-what').innerHTML = heldWhat = what; } // what the seconds on both sides count
  /** What the player does not see: enemies his units do not see are not drawn, the ground there lies under a veil. */
  function veil(now) {
    const b = M.b, fog = !b.gnss[0] && M.phase !== 'over' && !(b.clear && M.phase === 'fight'); /* without fog only the plan of the enemy stays secret */ for (const u of b.units) if (u.team === 1) { if (!u.hid) seen.set(u.id, now); u.unseen = fog && !!u.hid && !(M.phase === 'fight' && now - (seen.get(u.id) ?? -1e9) < 500); }
    if (!fog || b.clear) { scene.fog(null); return; } if (now - fogT < 300) return;
    scene.fog(buildFogGrid(b.city, b.units.filter((u) => u.team === 0 && !u.dead && !u.home).map((u) => [u.x, u.y, revealRadius(u, b.city)]), b.w, b.ch, fogMem, Math.min(0.5, (now - fogT) / 1000))); fogT = now;
  }

  // ---- once a picture: camera, clock, change of the phase ----
  let want = 9000, alive = true, lastF = performance.now();
  function step() {
    if (!alive) return; requestAnimationFrame(step); const now = performance.now(), dt = Math.min(0.1, (now - lastF) / 1000); lastF = now; if (!M || SHOW.b !== M.b) return;
    const fu = follow !== null && M.b.units.find((u) => u.id === follow && !u.dead && !u.home && !u.unseen); if (follow !== null && !fu) follow = null; if (fu) fly = { x: fu.x, y: fu.y, d: want };
    if (fly) { const k = 1 - Math.exp(-dt * 7); view.x += (fly.x - view.x) * k; view.y += (fly.y - view.y) * k; view.d += (fly.d - view.d) * k; want = view.d; if (fu) want = fly.d; else if (Math.hypot(fly.x - view.x, fly.y - view.y) < 8 && Math.abs(fly.d - view.d) < 8) fly = null; }
    else if (Math.abs(want - view.d) > 1) view.d += (want - view.d) * (1 - Math.exp(-dt * 14)); else if (view.grab?.wheel) delete view.grab;
    const on = (...k) => k.some((q) => keys.has(q)), x = on('d', 'arrowright') - on('a', 'arrowleft'), y = on('s', 'arrowdown') - on('w', 'arrowup'), q = on('e') - on('q');
    if (x || y || q) { fly = null; follow = null; }
    if (x || y) { const v = view.d * 0.9 * dt, c = Math.cos(view.yaw), s = Math.sin(view.yaw); delete view.grab; view.x = Math.max(view.lim[0], Math.min(view.lim[1], view.x + (x * c + y * s) * v)); view.y = Math.max(view.lim[2], Math.min(view.lim[3], view.y + (y * c - x * s) * v)); }
    if (q) view.yaw += q * dt * 1.6;
    if (M.phase === 'plan') { M.left -= dt; if (M.left <= 0) OPS.begin(M); } else if (M.phase === 'result' && phase === 'result' && (resT -= dt) <= 0) next();
    if (skip && M.phase !== 'fight') skip = false;
    if (skip) for (const until = performance.now() + 25; M.phase === 'fight' && performance.now() < until;) OPS.stepMatch(M, []); // "end turn": the rest of the fight, computed without being shown; the same ticks, so the same result
    SHOW.duel.running = M.phase === 'fight' && !paused && !skip; SHOW.duel.speed = speed;
    if (phase !== M.phase) { phase = M.phase; tool = null; popup(null); if (phase === 'result') result(); else if (phase === 'over') over(); else $('.op-box').hidden = true; }
    const waves = M.log.filter((e) => e.k === 'wave'); if (waves.length > wavesSeen) { wavesSeen = waves.length; say(waves.at(-1).team ? t.eWave : t.wave); }
    const at = tool?.strike && pointer && M.phase === 'fight' && scene.at(pointer[0], pointer[1]); SHOW.duel.aim = at ? { x: at[0], y: at[1], r: tool.strike === 'emp' ? EMP.r : STRIKE.r } : null; // the circle of Classic under the pointer
    veil(now); panels(); hud(); overlay(); drawTree();
  }
  const next = () => { OPS.nextPlan(M); };

  // ---- what the player does ----
  function target(to) { if (!M || !to) return tell('bad'); const i = tool?.turn ?? sq; if (M.phase === 'plan') tell(OPS.order(M, 0, i, to)); else if (M.phase === 'fight' && tool?.turn !== undefined) { if (tell(OPS.order(M, 0, i, to))) tool = null; } }
  function clickMap(p) {
    if (tool?.strike) { if (tell(OPS.strike(M, 0, tool.strike, p[0], p[1]))) tool = null; return; }
    if (M.phase === 'fight' && tool?.turn === undefined) return; target(OPS.targetAt(M, p[0], p[1]));
  }
  const close = () => { alive = false; clearTimeout(noteT); unitStats(null); removeEventListener('keyup', up); if (M) { SHOW.stop(); delete view.grab; document.body.classList.remove('stage'); requestAnimationFrame(() => requestAnimationFrame(() => { SHOW.scene = null; scene?.dispose(); })); } el.remove(); done?.(); };
  const leave = (b) => { if (!M || M.phase === 'over' || b.dataset.sure) return close(); b.dataset.sure = 1; const was = b.textContent; b.textContent = t.sure; setTimeout(() => { delete b.dataset.sure; b.textContent = was; }, 3000); };
  const again = () => { closeTree(); SHOW.stop(); unitStats(null); popup(null); M = null; sig = ''; for (const q of ['.op-top', '.op-sq', '.op-info', '.op-foot', '.op-run']) $(q).hidden = true; $('.op-marks').innerHTML = $('.op-svg').innerHTML = ''; tags = []; choice(); };
  el.addEventListener('click', (e) => {
    const m = e.target.closest('[data-m]'); if (m && M) { const q = tags[+m.dataset.m]; if (tool?.strike) { const p = scene.at(e.clientX, e.clientY); if (p) clickMap(p); } else if (q.to === 'lab') openTree(); else if (q.key !== undefined) target(M.keys[q.key].to); else if (q.squad !== undefined) pickSquad(q.squad); else if (q.to === 'goal') target(OPS.targetAt(M, q.x, q.y)); return; }
    const go = e.target.closest('[data-go]'); if (go && M) { const k = M.keys.find((q) => q.id === go.dataset.go); follow = null; if (M.phase !== 'result') lookAt(k.to.x, k.to.y, 3200); return; }
    const b = e.target.closest('button'); if (!b) { const card = e.target.closest('.op-s'); if (card && M) pickSquad(+card.dataset.sq); return; } const d = b.dataset;
    if (d.act === 'close') leave(b); else if (d.act === 'start') start(); else if (d.act === 'lab') return openTree(); else if (d.act === 'ready') OPS.begin(M); else if (d.act === 'next') next(); else if (d.act === 'again') again(); else if (d.act === 'pause') paused = !paused; else if (d.act === 'skip') { skip = true; tool = null; }
    else if (d.fac) { facs[+d.side] = d.fac; choice(); } else if (d.speed) speed = +d.speed;
    else if (d.hold) OPS.setHold(M, 0, +d.hold, !M.b.op.squads[0][+d.hold].hold); else if (d.turn) { sq = +d.turn; tool = tool?.turn === sq ? null : { turn: sq }; if (tool) say(t.turnHint); }
    else if (d.from !== undefined) OPS.setFrom(M, 0, +d.sq, d.from || null); else if (d.sq !== undefined) pickSquad(+d.sq);
    else if (d.card) tell(OPS.buy(M, 0, sq, d.card)); else if (d.tac) { if (d.tac === 'gunship') tell(OPS.strike(M, 0, 'gunship', 0, 0)); else { tool = tool?.strike === d.tac ? null : { strike: d.tac }; if (tool) say(t.strikeHint); } }
    if (M) el.focus({ preventScroll: true });
  });
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); const c = e.target.closest('[data-card]'); if (c) tell(OPS.sell(M, 0, sq, c.dataset.card)); });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation(); const k = e.key.toLowerCase(); if (!M || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
    else if (k >= '1' && k <= '3') pickSquad(+k - 1); else if (k === 'escape') { if (!tree.hidden) return closeTree(); tool = null; if (SHOW.duel.sel != null) choose(null); } else if (k === 'h' && M.phase === 'fight') OPS.setHold(M, 0, sq, !M.b.op.squads[0][sq].hold); else if (k === ' ' && M.phase === 'fight') { e.preventDefault(); paused = !paused; }
  });
  const up = (e) => keys.delete(e.key.toLowerCase()); addEventListener('keyup', up);

  // ---- mouse on the map: click = goal, drag = move, middle or shift + right = turn ----
  const ndc = (e) => ({ cx: (e.clientX / innerWidth) * 2 - 1, cy: 1 - (e.clientY / innerHeight) * 2 }), free = (e) => M && (e.target === el || e.target.closest('.op-svg')); let cam = null, down = null;
  el.addEventListener('pointerdown', (e) => {
    if (!free(e)) return; el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); fly = null; follow = null; popup(null); const p = scene.at(e.clientX, e.clientY); want = view.d; delete view.grab; down = { x: e.clientX, y: e.clientY, p, b: e.button, far: false };
    if (e.button === 1 || (e.button === 2 && e.shiftKey)) { e.preventDefault(); cam = 'turn'; } else { cam = 'pan'; if (p) view.grab = { ...ndc(e), x: p[0], y: p[1] }; }
  });
  el.addEventListener('pointermove', (e) => {
    pointer = e.target.closest('button, .op-top, .op-sq, .op-info, .op-foot, .op-box') && !e.target.closest('[data-m]') ? null : [e.clientX, e.clientY];
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.far = true;
    if (cam === 'turn') { view.yaw -= e.movementX * 0.006; view.pitch = Math.max(0.3, Math.min(1.52, view.pitch + e.movementY * 0.005)); } else if (cam === 'pan' && view.grab && down?.far) Object.assign(view.grab, ndc(e));
  });
  el.addEventListener('pointerup', () => {
    const d = down; cam = down = null; delete view.grab; if (!d || d.far || d.b !== 0 || !M) return;
    const u = !tool && SHOW.pick?.(d.x, d.y); if (u) { choose(u.id === SHOW.duel.sel ? null : u); if (u.team === 0 && u.sq !== undefined) sq = u.sq; return; } // a unit: its values, as in Classic
    if (!tool && SHOW.duel.sel != null) return choose(null); // the first click beside it only closes them
    const hq = M.phase === 'plan' && !tool && d.p && hqAt(); if (hq && Math.hypot(d.p[0] - hq.x, d.p[1] - hq.y) < 420) return openTree(); // the building itself opens its window too
    if (d.p) clickMap(d.p);
  });
  el.addEventListener('pointercancel', () => { cam = down = null; delete view.grab; });
  el.addEventListener('wheel', (e) => { if (!free(e) && !e.target.closest('.op-marks')) return; e.preventDefault(); fly = null; follow = null; popup(null); const p = scene.at(e.clientX, e.clientY); want = Math.max(300, Math.min(view.max, want * (e.deltaY > 0 ? 1.16 : 0.86))); if (p && !cam) view.grab = { ...ndc(e), x: p[0], y: p[1], wheel: true }; }, { passive: false });

  document.body.append(el); choice(); step(); el.querySelector('[data-act=start]').focus({ preventScroll: true });
  if (typeof window !== 'undefined') window.__op = { get M() { return M; }, view, get scene() { return scene; }, OPS, look(o) { Object.assign(view, o); want = view.d; } }; // for developers and tests
}
