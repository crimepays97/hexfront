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
import { GOALS } from './op-map.js';
import * as OPS from './op.js';

const { OP, LAST } = OPS, ABC = ['A', 'B', 'C'];
const T = {
  de: {
    title: 'Operation', sub: 'Fünf Runden, drei Trupps, am Ende die Schlacht um die Zitadelle.', mine: 'Deine Fraktion', foe: 'Gegner (Bot)', start: 'Operation starten', close: 'Verlassen', sure: 'Wirklich verlassen?', load: 'Karte wird aufgebaut …',
    round: (n) => `Runde ${n} von 5`, final: 'Finale', plan: 'Planung', ready: 'Bereit', squad: 'Trupp', units: (n) => `${n} ${n === 1 ? 'Einheit' : 'Einheiten'}`, goal: 'Ziel', none: 'kein Ziel', spot: 'Punkt auf der Karte', hold: 'Halten', go: 'Weiter', turn: 'Umlenken', turnHint: 'Klicke auf das neue Ziel.',
    from: 'Start', base: 'Basis', tier: (r) => `ab Runde ${r}`, planHint: 'Trupp wählen (1 bis 3), auf die Karte klicken: neues Ziel. Karte anklicken: kaufen, Rechtsklick: zurückgeben. Taktikschläge bezahlst du in der Runde aus dem Rest.', strikes: (n) => `Taktikschläge: ${n}`, strikeHint: 'Klicke auf das Ziel des Schlags.', turns: (n) => `Umlenken: noch ${n}×`,
    gifts: 'Boni in dieser Runde', noGifts: 'Keine. Gebäude, die du am Ende einer Runde hältst, helfen dir in der nächsten.', reserves: 'Reserven fürs Finale', next: 'Zur Planung', again: 'Neue Operation', menu: 'Zum Hauptmenü',
    won: 'Runde gewonnen', lost: 'Runde verloren', draw: 'Keiner hat die Runde gewonnen', wonS: 'Du bekommst eine Reserve fürs Finale.', lostS: 'Der Gegner bekommt eine Reserve fürs Finale.', drawS: 'Niemand bekommt eine Reserve.', held: 'Ziel gehalten', left: 'Überlebende', you: 'Du', enemy: 'Gegner',
    win: 'Sieg', lose: 'Niederlage', even: 'Unentschieden', winS: { held: 'Du hast die Zitadelle gehalten.', time: 'Du hast die Zitadelle länger gehalten.', alone: 'Der Gegner hat keine Truppen mehr.', power: 'Deine Truppen sind am Ende stärker.' }, loseS: { held: 'Der Gegner hat die Zitadelle gehalten.', time: 'Der Gegner hat die Zitadelle länger gehalten.', alone: 'Du hast keine Truppen mehr.', power: 'Die Truppen des Gegners sind am Ende stärker.' },
    bought: 'Eingesetzt', kills: 'Abschüsse', dmg: 'Schaden', opens: 'öffnet im Finale', fav: (f) => `Lieblingsziel von ${f}`, secs: (s) => `${s} s allein halten`, pause: 'Pause', speed: 'Tempo', wave: 'Reserve trifft ein', eWave: 'Reserve des Gegners trifft ein',
    err: { money: 'Nicht genug Geld.', cap: `Höchstens ${OP.cap} Einheiten.`, tier: 'Dieses Tier ist noch gesperrt.', turns: 'Du hast in dieser Runde schon umgelenkt.', used: 'Kein Taktikschlag mehr übrig.', bad: 'Dorthin kommt niemand.', none: 'Davon hast du in diesem Trupp nichts neu gekauft.' },
    g: { money: (v) => `+${v} $`, free: (v) => `Gratis: ${v}`, heal: (v) => `Überlebende +${v} % Leben`, radio: 'Zeigt die Ziele der gegnerischen Trupps', depot: 'Neue Einheiten können hier starten', off: (v) => `Fahrzeuge ${v} % billiger`, strikes: 'Ein Taktikschlag mehr', cheap: (v) => `Taktikschlag ${v} % billiger` },
  },
  en: {
    title: 'Operation', sub: 'Five rounds, three squads, and at the end the battle for the citadel.', mine: 'Your faction', foe: 'Opponent (bot)', start: 'Start operation', close: 'Leave', sure: 'Really leave?', load: 'Building the map …',
    round: (n) => `Round ${n} of 5`, final: 'Final battle', plan: 'Planning', ready: 'Ready', squad: 'Squad', units: (n) => `${n} ${n === 1 ? 'unit' : 'units'}`, goal: 'Goal', none: 'no goal', spot: 'Point on the map', hold: 'Hold', go: 'Go on', turn: 'Redirect', turnHint: 'Click the new goal.',
    from: 'Start', base: 'Base', tier: (r) => `from round ${r}`, planHint: 'Choose a squad (1 to 3), click the map: new goal. Click a card: buy, right click: give back. Tactical strikes are paid from what is left.', strikes: (n) => `Tactical strikes: ${n}`, strikeHint: 'Click the target of the strike.', turns: (n) => `Redirects left: ${n}`,
    gifts: 'Bonuses in this round', noGifts: 'None. Buildings you hold at the end of a round help you in the next one.', reserves: 'Reserves for the final battle', next: 'To the planning', again: 'New operation', menu: 'To the main menu',
    won: 'Round won', lost: 'Round lost', draw: 'Nobody won the round', wonS: 'You get a reserve for the final battle.', lostS: 'The opponent gets a reserve for the final battle.', drawS: 'Nobody gets a reserve.', held: 'Goal held', left: 'Survivors', you: 'You', enemy: 'Opponent',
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
  let M = null, scene = null, sq = 0, tool = null, paused = false, speed = 1, facs = ['aegis', 'krasny'], phase = '', resT = 0, noteT = 0, wavesSeen = 0, fogT = 0, sig = ''; const fogMem = { m: null }, seen = new Map();
  try { const s = JSON.parse(localStorage.getItem('wf_op')); if (Array.isArray(s) && s.length === 2 && s.every((f) => PLAYABLE_IDS.includes(f))) facs = s; } catch { /* first time */ }

  const el = document.createElement('div'); el.id = 'op'; el.lang = l; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t.title);
  el.style.setProperty('--c0', current.own); el.style.setProperty('--c1', current.enemy);
  el.innerHTML = `<svg class="op-svg" aria-hidden="true"></svg><div class="op-marks"></div>
<header class="op-top" hidden><div class="op-h"><b class="op-r"></b><span class="op-g"></span></div><div class="op-bars"><i class="op-b0"></i><time></time><i class="op-b1"></i></div></header>
<nav class="op-nav"><button type="button" data-act="close">✕ ${t.close}</button><span class="op-run" hidden><button type="button" data-act="pause" aria-label="${t.pause}">⏸</button>${[1, 2, 4].map((s) => `<button type="button" data-speed="${s}" aria-label="${t.speed} ${s}">${s}×</button>`).join('')}</span></nav>
<section class="op-sq" hidden></section><section class="op-info" hidden></section><footer class="op-foot" hidden></footer><div class="op-note" role="status" hidden></div><div class="op-box"></div>`;
  const $ = (s) => el.querySelector(s), btn = (act, label, cls = '', more = '') => `<button type="button" data-act="${act}" class="${cls}" ${more}>${label}</button>`;
  const say = (s) => { $('.op-note').textContent = s; $('.op-note').hidden = !s; clearTimeout(noteT); if (s) noteT = setTimeout(() => say(''), 3200); }, tell = (e) => { if (e) say(t.err[e] ?? t.err.bad); return !e; };

  /** What a building gives, in words. */
  const giftText = (g, fac) => Object.entries(g).map(([k, v]) => (k === 'money' ? t.g.money(num(v)) : k === 'free' ? t.g.free([...OPS.FREE[fac][v].reduce((m, c) => m.set(c, (m.get(c) ?? 0) + 1), new Map())].map(([c, n]) => (n > 1 ? n + '× ' : '') + plain(c)).join(', ')) : k === 'radio' || k === 'depot' || k === 'strikes' ? t.g[k] : t.g[k](num(v * 100)))).join(' · ');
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
      if (!el.isConnected) return; M = OPS.newMatch(facs, { seed: (Math.random() * 1e6) | 0, bots: [1] }); scene ??= createMapScene(() => M.map); scene.sync('all'); scene.grid(false); SHOW.scene = scene; SHOW.startDuel(M.f);
      seen.clear(); fogMem.m = null; phase = ''; paused = false; sq = 0; tool = null; wavesSeen = 0; view.lim = [-200, M.map.w + 200, -200, M.map.h + 200]; view.max = 15500; home(); document.body.classList.add('stage'); $('.op-box').hidden = true; el.focus({ preventScroll: true });
    }, 60);
  }
  const home = () => { Object.assign(view, { x: 4900, y: 3000, yaw: 0, pitch: 0.95, d: 10000, shift: 0 }); want = view.d; };

  // ---- panels: made anew only when something they show has changed ----
  function panels() {
    const S = M.b.op.squads[0], plan = M.phase === 'plan', fight = M.phase === 'fight', g = M.gifts[0], n = S.map((_, i) => OPS.alive(M, 0, i).length);
    const now = JSON.stringify([M.phase, M.round, sq, tool, n, S.map((s) => [s.to?.id, s.hold, s.from]), M.money[0], M.turns[0], M.strikes[0], M.wins, M.buyN, paused, speed]); if (now === sig) return; sig = now;
    $('.op-top').hidden = $('.op-sq').hidden = $('.op-foot').hidden = false; $('.op-info').hidden = !plan; $('.op-run').hidden = !fight; $('[data-act=pause]').setAttribute('aria-pressed', String(paused)); for (const b of el.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(+b.dataset.speed === speed));
    $('.op-r').textContent = (M.round === LAST ? t.final : t.round(M.round + 1)) + (plan ? ' · ' + t.plan : ''); $('.op-g').textContent = OPS.goalOfRound(M)[l];
    $('.op-sq').innerHTML = S.map((s, i) => `<div class="op-s" data-sq="${i}" aria-current="${i === sq}"><button type="button" class="op-sn" data-sq="${i}"><b>${ABC[i]}</b><span>${t.units(n[i])}</span></button><p>${t.goal}: <b>${goalName(s.to)}</b></p>${plan && g.depots.length ? `<p class="op-from">${t.from}: ${[null, ...g.depots].map((d, j) => `<button type="button" data-from="${d ?? ''}" data-sq="${i}" aria-pressed="${(s.from ?? null) === d}">${d ? place('depot') + (g.depots.length > 1 ? ' ' + j : '') : t.base}</button>`).join('')}</p>` : ''}${fight ? `<p class="op-from"><button type="button" data-hold="${i}" aria-pressed="${s.hold}">${s.hold ? '▶ ' + t.go : '■ ' + t.hold}</button><button type="button" data-turn="${i}" ${M.turns[0] > 0 ? '' : 'disabled'} aria-pressed="${tool?.turn === i}">${t.turn}</button></p>` : ''}</div>`).join('') + (fight ? `<p class="op-t">${t.turns(M.turns[0])}</p>` : '');
    if (plan) {
      const cnt = (k) => M.bought.filter((q) => q.team === 0 && q.squad === sq && q.k === k).length;
      $('.op-foot').innerHTML = `<div class="op-m"><b>${num(M.money[0])} $</b><span>${t.squad} ${ABC[sq]}</span></div><div class="op-cards">${OPS.opCards(facs[0]).map((k) => { const sale = OPS.onSale(k, M.round), p = OPS.priceFor(M, 0, k), c = cnt(k); return `<button type="button" class="op-c" data-card="${k}" ${sale ? '' : 'disabled'} data-poor="${p > M.money[0]}" title="${plain(k)} · Tier ${TIER[k]}"><i style="background-image:url(/img/card/${k}.webp)"></i><em>${'I'.repeat(TIER[k] < 4 ? TIER[k] : 0) || 'IV'}</em><span>${plain(k)}</span><small>${sale ? short(p) : t.tier(OP.tier.findIndex((v) => v >= TIER[k]) + 1)}</small>${c ? `<b>${c}</b>` : ''}</button>`; }).join('')}</div>${btn('ready', t.ready, 'op-hot')}`;
      const mine = M.keys.filter((k) => g.from.includes(k.id));
      $('.op-info').innerHTML = `<h3>${t.gifts}</h3>${mine.length ? `<ul>${mine.map((k) => `<li><b>${place(k.key)}</b>${giftText(OPS.giftOf(k, facs[0]), facs[0])}</li>`).join('')}</ul>` : `<p>${t.noGifts}</p>`}<h3>${t.reserves}</h3><p class="op-res"><span style="color:var(--c0)">${t.you}: ${M.wins[0]}</span><span style="color:var(--c1)">${t.enemy}: ${M.wins[1]}</span></p><p class="op-t">${t.planHint}</p>`;
    } else if (fight) $('.op-foot').innerHTML = `<div class="op-m"><b>${num(M.money[0])} $</b><span>${t.strikes(M.strikes[0])}</span></div><div class="op-cards">${OPS.OP_TACS.map((k) => { const p = OPS.strikePrice(M, 0, k); return `<button type="button" class="op-c" data-tac="${k}" ${M.strikes[0] > 0 ? '' : 'disabled'} data-poor="${p > M.money[0]}" aria-pressed="${tool?.strike === k}"><i style="background-image:url(/img/card/${k}.webp)"></i><span>${plain(k)}</span><small>${short(p)}</small></button>`; }).join('')}</div>`;
    else $('.op-foot').hidden = true;
    marks();
  }
  function result() {
    const r = M.result, w = r.winner; resT = 14; tool = null;
    $('.op-box').className = 'op-box'; $('.op-box').hidden = false;
    $('.op-box').innerHTML = `<h2 style="color:var(--c${w ?? 'n'})">${w === 0 ? t.won : w === 1 ? t.lost : t.draw}</h2><p>${w === 0 ? t.wonS : w === 1 ? t.lostS : t.drawS}</p><table><tr><th></th><th>${t.you}</th><th>${t.enemy}</th></tr><tr><td>${t.held}</td><td>${num(r.hold[0])} s</td><td>${num(r.hold[1])} s</td></tr><tr><td>${t.left}</td><td>${r.left[0]}</td><td>${r.left[1]}</td></tr><tr><td>${t.reserves}</td><td>${M.wins[0]}</td><td>${M.wins[1]}</td></tr></table><div class="op-go">${btn('next', t.next, 'op-hot')}</div>`;
  }
  function over() { say('');
    const o = M.over, w = o.winner, s = tally(M.f).map((q) => Object.values(q).reduce((a, c) => ({ n: a.n + c.n, alive: a.alive + c.alive, kills: a.kills + c.kills, dmg: a.dmg + c.dmg }), { n: 0, alive: 0, kills: 0, dmg: 0 })), tr = (label, f) => `<tr><td>${label}</td><td>${f(0)}</td><td>${f(1)}</td></tr>`;
    $('.op-box').className = 'op-box'; $('.op-box').hidden = false; $('.op-sq').hidden = true;
    $('.op-box').innerHTML = `<h2 style="color:var(--c${w ?? 'n'})">${w === 0 ? t.win : w === 1 ? t.lose : t.even}</h2><p>${w === null ? '' : (w === 0 ? t.winS : t.loseS)[o.why] ?? ''}</p><table><tr><th></th><th>${t.you}</th><th>${t.enemy}</th></tr>${tr(t.held, (i) => num(M.hold[i]) + ' s')}${tr(t.bought, (i) => s[i].n)}${tr(t.left, (i) => s[i].alive)}${tr(t.kills, (i) => num(s[i].kills))}${tr(t.dmg, (i) => num(s[i].dmg))}</table><div class="op-go">${btn('again', t.again, 'op-hot')}${btn('close', t.menu)}</div>`;
  }

  // ---- marks over the map ----
  let tags = [];
  function marks() {
    const g = OPS.goalOfRound(M), end = GOALS[LAST], S = M.b.op.squads, list = [], fog = !M.b.gnss[0];
    if (g !== end) list.push({ x: end.x, y: end.y, z: 260, cls: 'op-end', html: `<b>${end[l]}</b><small>${t.opens}</small>`, to: null });
    list.push({ x: g.x, y: g.y, z: 200, cls: 'op-goal', html: `<b>${g[l]}</b>`, to: 'goal' });
    M.keys.forEach((k, i) => list.push({ x: k.to.x, y: k.to.y, z: 120, cls: 'op-key' + (k.fac ? ' op-fav' : ''), key: i, html: `<b>${k.fac ? '★ ' : ''}${place(k.key)}</b>`, tip: [giftText(OPS.giftOf(k, facs[0]), facs[0]), t.secs(k.secs), k.fac && t.fav(facName(k.fac))].filter(Boolean).join('\n') }));
    ABC.forEach((a, i) => list.push({ squad: i, z: 90, cls: 'op-tag', html: `<b>${a}</b>` })); if (M.gifts[0].radio && fog && M.phase === 'plan') ABC.forEach((a, i) => S[1][i].to && list.push({ x: S[1][i].to.x + 130 * (i - 1), y: S[1][i].to.y, z: 20, cls: 'op-foe', html: `<b>◎ ${a}</b>` }));
    $('.op-marks').innerHTML = list.map((m, i) => `<div class="${m.cls}" data-m="${i}"${m.tip ? ` title="${m.tip}"` : ''}>${m.html}</div>`).join(''); tags = list.map((m, i) => ({ ...m, o: $('.op-marks').children[i], at: '' }));
  }
  const mid = (i) => { const u = OPS.alive(M, 0, i); if (!u.length) return null; let best = null, bd = Infinity; const mx = u.reduce((a, q) => a + q.x, 0) / u.length, my = u.reduce((a, q) => a + q.y, 0) / u.length; for (const q of u) { const d = Math.hypot(q.x - mx, q.y - my); if (d < bd) { bd = d; best = q; } } return best; };
  const ring = (x, y, r) => { const p = []; for (let i = 0; i < 48; i++) { const q = scene.px(x + r * Math.cos((i * Math.PI) / 24), y + r * Math.sin((i * Math.PI) / 24)); if (!q) return ''; p.push(q.map((v) => v.toFixed(1)).join()); } return p.join(' '); };
  function overlay() {
    const g = OPS.goalOfRound(M), v = M.inZone, col = M.phase !== 'fight' || v[0] === v[1] ? '#ffd98a' : v[0] > v[1] ? 'var(--c0)' : 'var(--c1)', p = M.phase === 'over' ? '' : ring(g.x, g.y, g.r); let h = p ? `<polygon points="${p}" style="--z:${col}" class="op-zone"/>` : '';
    M.b.op.squads[0].forEach((s, i) => { const u = mid(i); if (!u || !s.to || M.phase === 'over') return; const a = scene.px(u.x, u.y), b = scene.px(s.to.x, s.to.y); if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 30) h += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="op-way${i === sq ? ' op-on' : ''}"/>`; });
    $('.op-svg').innerHTML = h;
    for (const m of tags) {
      const w = m.squad !== undefined ? mid(m.squad) : m, q = w && scene.px(w.x, w.y, m.z); if (m.key !== undefined) m.o.dataset.own = M.b.hz.own[m.key]; if (m.squad !== undefined) m.o.dataset.on = m.squad === sq;
      const at = q ? `translate(-50%,-100%) translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)` : ''; m.o.style.display = q ? '' : 'none'; if (q) m.o.style.transform = at;
    }
  }
  function hud() { const c = M.phase === 'plan' ? M.left : M.phase === 'fight' ? M.left : 0, full = M.round === LAST ? OP.win : Math.max(30, M.hold[0], M.hold[1]); $('time').textContent = clock(c); $('.op-b0').style.setProperty('--v', M.hold[0] / full); $('.op-b1').style.setProperty('--v', M.hold[1] / full); $('.op-b0').textContent = num(M.hold[0]) + ' s'; $('.op-b1').textContent = num(M.hold[1]) + ' s'; }
  /** What the player does not see: enemies his units do not see are not drawn, the ground there lies under a veil. */
  function veil(now) {
    const b = M.b, fog = !b.gnss[0] && M.phase !== 'over'; for (const u of b.units) if (u.team === 1) { if (!u.hid) seen.set(u.id, now); u.unseen = fog && !!u.hid && !(M.phase === 'fight' && now - (seen.get(u.id) ?? -1e9) < 500); }
    if (!fog) { scene.fog(null); return; } if (now - fogT < 300) return;
    scene.fog(buildFogGrid(b.city, b.units.filter((u) => u.team === 0 && !u.dead && !u.home).map((u) => [u.x, u.y, revealRadius(u, b.city)]), b.w, b.ch, fogMem, Math.min(0.5, (now - fogT) / 1000))); fogT = now;
  }

  // ---- once a picture: camera, clock, change of the phase ----
  let want = 9000, alive = true, lastF = performance.now();
  function step() {
    if (!alive) return; requestAnimationFrame(step); const now = performance.now(), dt = Math.min(0.1, (now - lastF) / 1000); lastF = now; if (!M || SHOW.b !== M.b) return;
    if (Math.abs(want - view.d) > 1) view.d += (want - view.d) * (1 - Math.exp(-dt * 14)); else if (view.grab?.wheel) delete view.grab;
    const on = (...k) => k.some((q) => keys.has(q)), x = on('d', 'arrowright') - on('a', 'arrowleft'), y = on('s', 'arrowdown') - on('w', 'arrowup'), q = on('e') - on('q');
    if (x || y) { const v = view.d * 0.9 * dt, c = Math.cos(view.yaw), s = Math.sin(view.yaw); delete view.grab; view.x = Math.max(view.lim[0], Math.min(view.lim[1], view.x + (x * c + y * s) * v)); view.y = Math.max(view.lim[2], Math.min(view.lim[3], view.y + (y * c - x * s) * v)); }
    if (q) view.yaw += q * dt * 1.6;
    if (M.phase === 'plan') { M.left -= dt; if (M.left <= 0) OPS.begin(M); } else if (M.phase === 'result' && phase === 'result' && (resT -= dt) <= 0) next();
    SHOW.duel.running = M.phase === 'fight' && !paused; SHOW.duel.speed = speed;
    if (phase !== M.phase) { phase = M.phase; tool = null; if (phase === 'result') result(); else if (phase === 'over') over(); else $('.op-box').hidden = true; }
    const waves = M.log.filter((e) => e.k === 'wave'); if (waves.length > wavesSeen) { wavesSeen = waves.length; say(waves.at(-1).team ? t.eWave : t.wave); }
    veil(now); panels(); hud(); overlay();
  }
  const next = () => { OPS.nextPlan(M); };

  // ---- what the player does ----
  function target(to) { if (!M || !to) return tell('bad'); const i = tool?.turn ?? sq; if (M.phase === 'plan') tell(OPS.order(M, 0, i, to)); else if (M.phase === 'fight' && tool?.turn !== undefined) { if (tell(OPS.order(M, 0, i, to))) tool = null; } }
  function clickMap(p) {
    if (tool?.strike) { if (tell(OPS.strike(M, 0, tool.strike, p[0], p[1]))) tool = null; return; }
    if (M.phase === 'fight' && tool?.turn === undefined) return; target(OPS.targetAt(M, p[0], p[1]));
  }
  const close = () => { alive = false; clearTimeout(noteT); removeEventListener('keyup', up); if (M) { SHOW.stop(); delete view.grab; document.body.classList.remove('stage'); requestAnimationFrame(() => requestAnimationFrame(() => { SHOW.scene = null; scene?.dispose(); })); } el.remove(); done?.(); };
  const leave = (b) => { if (!M || M.phase === 'over' || b.dataset.sure) return close(); b.dataset.sure = 1; const was = b.textContent; b.textContent = t.sure; setTimeout(() => { delete b.dataset.sure; b.textContent = was; }, 3000); };
  const again = () => { SHOW.stop(); M = null; sig = ''; for (const q of ['.op-top', '.op-sq', '.op-info', '.op-foot', '.op-run']) $(q).hidden = true; $('.op-marks').innerHTML = $('.op-svg').innerHTML = ''; tags = []; choice(); };
  el.addEventListener('click', (e) => {
    const m = e.target.closest('[data-m]'); if (m && M) { const q = tags[+m.dataset.m]; if (tool?.strike) { const p = scene.at(e.clientX, e.clientY); if (p) clickMap(p); } else if (q.key !== undefined) target(M.keys[q.key].to); else if (q.squad !== undefined) sq = q.squad; else if (q.to === 'goal') target(OPS.targetAt(M, q.x, q.y)); return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act === 'close') leave(b); else if (d.act === 'start') start(); else if (d.act === 'ready') OPS.begin(M); else if (d.act === 'next') next(); else if (d.act === 'again') again(); else if (d.act === 'pause') paused = !paused;
    else if (d.fac) { facs[+d.side] = d.fac; choice(); } else if (d.speed) speed = +d.speed;
    else if (d.hold) OPS.setHold(M, 0, +d.hold, !M.b.op.squads[0][+d.hold].hold); else if (d.turn) { sq = +d.turn; tool = tool?.turn === sq ? null : { turn: sq }; if (tool) say(t.turnHint); }
    else if (d.from !== undefined) OPS.setFrom(M, 0, +d.sq, d.from || null); else if (d.sq !== undefined) sq = +d.sq;
    else if (d.card) tell(OPS.buy(M, 0, sq, d.card)); else if (d.tac) { if (d.tac === 'gunship') tell(OPS.strike(M, 0, 'gunship', 0, 0)); else { tool = tool?.strike === d.tac ? null : { strike: d.tac }; if (tool) say(t.strikeHint); } }
    if (M) el.focus({ preventScroll: true });
  });
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); const c = e.target.closest('[data-card]'); if (c) tell(OPS.sell(M, 0, sq, c.dataset.card)); });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation(); const k = e.key.toLowerCase(); if (!M || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
    else if (k >= '1' && k <= '3') sq = +k - 1; else if (k === 'escape') tool = null; else if (k === 'h' && M.phase === 'fight') OPS.setHold(M, 0, sq, !M.b.op.squads[0][sq].hold); else if (k === ' ' && M.phase === 'fight') { e.preventDefault(); paused = !paused; }
  });
  const up = (e) => keys.delete(e.key.toLowerCase()); addEventListener('keyup', up);

  // ---- mouse on the map: click = goal, drag = move, middle or shift + right = turn ----
  const ndc = (e) => ({ cx: (e.clientX / innerWidth) * 2 - 1, cy: 1 - (e.clientY / innerHeight) * 2 }), free = (e) => M && (e.target === el || e.target.closest('.op-svg')); let cam = null, down = null;
  el.addEventListener('pointerdown', (e) => {
    if (!free(e)) return; el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); const p = scene.at(e.clientX, e.clientY); want = view.d; delete view.grab; down = { x: e.clientX, y: e.clientY, p, b: e.button, far: false };
    if (e.button === 1 || (e.button === 2 && e.shiftKey)) { e.preventDefault(); cam = 'turn'; } else { cam = 'pan'; if (p) view.grab = { ...ndc(e), x: p[0], y: p[1] }; }
  });
  el.addEventListener('pointermove', (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.far = true;
    if (cam === 'turn') { view.yaw -= e.movementX * 0.006; view.pitch = Math.max(0.3, Math.min(1.52, view.pitch + e.movementY * 0.005)); } else if (cam === 'pan' && view.grab && down?.far) Object.assign(view.grab, ndc(e));
  });
  el.addEventListener('pointerup', () => { const d = down; cam = down = null; delete view.grab; if (d && !d.far && d.b === 0 && d.p && M) clickMap(d.p); });
  el.addEventListener('pointercancel', () => { cam = down = null; delete view.grab; });
  el.addEventListener('wheel', (e) => { if (!free(e) && !e.target.closest('.op-marks')) return; e.preventDefault(); const p = scene.at(e.clientX, e.clientY); want = Math.max(300, Math.min(view.max, want * (e.deltaY > 0 ? 1.16 : 0.86))); if (p && !cam) view.grab = { ...ndc(e), x: p[0], y: p[1], wheel: true }; }, { passive: false });

  document.body.append(el); choice(); step(); el.querySelector('[data-act=start]').focus({ preventScroll: true });
  if (typeof window !== 'undefined') window.__op = { get M() { return M; }, view, get scene() { return scene; }, OPS, look(o) { Object.assign(view, o); want = view.d; } }; // for developers and tests
}
