// tab-tech.js - Reiter TECHNIK (Teilpaket T, Konzept 3.2/3.8 B). Ersetzt `fleetTab` (alter Reiter Fuhrpark) und nimmt den Luftschlag auf (F5/L10).
// Reine HTML-String-Funktion im Stil von base.js: kein DOM, kein Zustand, keine Seiteneffekte. Stylesheet: tab-tech.css (+ tablet-kit.css).
//
// export techTab(c) -> string (Wurzel <div class="tt">), wie fleetTab(c) in base.js (dort: tab2(...) String).
//
// KONTEXT c (identisch zu `ctx(dep)` in game.js, nichts Neues noetig):
//   L      Textblock der Sprache (TEXT[lang] aus base.js; benutzt: u, strike, target, retarget, aimed, man, strikeNote, soldier)
//   lang   'de' | 'en' ('zh' faellt auf englische Kurztexte zurueck)
//   base   view().base  (Hof, Parkplatz, Besatzungen: Einheiten mit t, at ('base'|'crew'), id, hp, w, veh)
//   field  eigene aufs Feld gestellte Einheiten (fuer das Soldaten-Limit 60)
//   sup    Geld;  dep  true = Aufstellung und nicht bereit;  sel  S.sel (Platzierauswahl, {key,t,id})
//   strike view().strike (null = nicht gekauft; {x,y} gesetzt, x===undefined = noch ohne Ziel)
//
// HOOKS, die Teilpaket A verdrahten muss (Klick im #shop; alles sind <button>):
//   data-a='{"type":"buy","t":"kol"}'   Fahrzeugkauf (Nutzlast UNVERAENDERT wie fleetTab) - wie bisher act(JSON.parse(..)).
//   data-a='{"type":"buy","t":"kol","crew":true}'   wenn Besatzung fehlt (Gesamtpreis > Fahrzeugpreis): der Server kauft die Besatzung mit (EIN Rueckgaengig-Schritt).
//        data-plan entfaellt (M16).
//   data-a='{"type":"strike"}'          Luftschlag kaufen (wie barracksMenu).
//   data-t="1"                          Luftschlag: Ziel setzen/aendern -> aim() (wie `$('mod').onclick` in game.js, aber im #shop-Handler noetig).
//   data-s='{"key":"v12","t":"kol","id":12}'   Parkplatz-Chip: Fahrzeug aufs Feld (Platzierauswahl, Umschalten wie bisher).
//   data-a='{"type":"man","id":12}'     Parkplatz-Chip / Mini-Knopf: Besatzung einsteigen lassen (nur Hof-Soldaten ohne Waffe).
//   data-kit="vehicle|strike|aim|park|man" + data-veh="<Typ>" zum Auffinden in Tests.
// Kein data-cat, kein Seitenblaettern (CAT/PAGE aus base.js werden nicht gebraucht).
import { icon } from './tablet-icons.js';
import { attrs, facts, card } from './tablet-kit.js';
import { affordability, cardState, freeMen, MAX_SOLDIERS, MAX_VEHICLES, shortMoney, soldierCount, statFacts, totalPrice, vehicleCount } from './price.js';
import { money } from './base.js';
import { STRIKE, UNITS } from './sim.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Neue Kurztexte (Konzept 3.11); bis A sie in die TEXT-Tabellen hebt, hier lokal. zh = en.
const T = {
  de: { dmg: 'Schaden', hp: 'Leben', range: 'Reichweite', speed: 'Tempo', fixed: 'fest', aimNew: 'Ziel setzen', aimMove: 'Ziel ändern', short: (n) => `fehlt ${n}`, park: 'Stellplätze', empty: 'leer', ready: 'bereit', bought: 'gekauft', place: 'Aufs Feld', crewMiss: (n) => `${n} ${n === 1 ? 'Rekrut fehlt' : 'Rekruten fehlen'}`, crewMissS: (n) => `${n} Rekr. ${n === 1 ? 'fehlt' : 'fehlen'}`, crewFree: 'Soldaten ohne Waffe im Hof = mögliche Besatzung', aimOpen: 'kein Ziel', aimSet: 'Ziel steht', noCrew: 'Besatzung fehlt', total: 'Gesamtpreis', vehicles: 'Fahrzeuge', bombs: 'Bomben × Schaden', radius: 'Radius', man: 'bemannen', sec1: '1 · KAUFEN', sec1h: 'Besatzung kommt aus freien Rekruten', sec2: '2 · STELLPLÄTZE → bemannen, aufs Feld', sec3: '3 · UNTERSTÜTZUNG', emptyBuy: 'leer – oben kaufen', recruits: 'Rekruten frei', vehTitle: 'Fahrzeuge insgesamt (Stellplatz + Feld), höchstens 20', hpL: 'Leben' },
  en: { dmg: 'Damage', hp: 'HP', range: 'Range', speed: 'Speed', fixed: 'fix', aimNew: 'Set target', aimMove: 'Move target', short: (n) => `short ${n}`, park: 'Motor pool', empty: 'empty', ready: 'ready', bought: 'bought', place: 'Deploy', crewMiss: (n) => `${n} ${n === 1 ? 'recruit missing' : 'recruits missing'}`, crewMissS: (n) => `need ${n} recr.`, crewFree: 'Unarmed soldiers in the yard = possible crew', aimOpen: 'no target', aimSet: 'target set', noCrew: 'Crew missing', total: 'Total price', vehicles: 'Vehicles', bombs: 'Bombs × damage', radius: 'Radius', man: 'crew', sec1: '1 · BUY', sec1h: 'crew comes from free recruits', sec2: '2 · MOTOR POOL → crew, deploy', sec3: '3 · SUPPORT', emptyBuy: 'empty – buy above', recruits: 'Recruits free', vehTitle: 'All vehicles (motor pool + field), max 20', hpL: 'HP' },
};
// Kurznamen gegen Abschneiden (Karte 92 px); nur wo der volle Name nicht passt.
const SHORT = { de: { mini: 'Minigun', dro: 'Hubschr.', pak: 'PaK' }, en: { mini: 'Minigun', flak: 'Anti-air', pak: 'Anti-tank' } };
const ICON = { kol: 'tank', mor: 'artillery', dro: 'helicopter', flak: 'antiair', mini: 'minigun_tank', mg: 'mgnest', pak: 'atgun' };
/** Properties as small marks (Konzept 3.6), most telling first; at most two. */
const marks = (t) => {
  const u = UNITS[t];
  return [u.aa && 'air_only', u.noAir && 'ground_only', u.armor && 'armored', u.spl && 'area'].filter(Boolean).slice(0, 2);
};

const fmt = shortMoney;
const kfmt = shortMoney;
const dots = (have, size, title = '') => `<span class="tt-dots" title="${esc(title)}">${Array.from({ length: size }, (_, i) => `<i${i < have ? ' class="on"' : ''}></i>`).join('')}</span>`;

export function techTab(c) {
  const { L, base, dep, sup } = c;
  const lang = c.lang === 'de' ? 'de' : 'en';
  const tx = T[lang];
  const st = { base, field: c.field || [], sup, strike: c.strike || null };
  const free = freeMen(st);
  const pool = base.filter((u) => u.t !== 'sol');
  const n = vehicleCount(st);
  const nameOf = (t) => SHORT[lang][t] ?? L.u[t][0];
  const labels = { dmg: tx.dmg, hp: tx.hp, range: tx.range, speed: tx.speed };

  // ---- Kaufkarten: Fahrzeuge ----
  const vehicleCard = (t) => {
    const p = totalPrice({ kind: 'vehicle', t }, 1, st);
    let state = cardState(p, sup);
    let lock, lockSub;
    if (p.blocked === 'vehicleLimit') lock = `${n}/${MAX_VEHICLES}`;
    else if (p.blocked === 'noRecruit') { lock = fmt(p.total, lang); lockSub = tx.crewMissS(p.recruitsMissing); }
    else if (!dep) { state = 'locked'; lock = tx.ready; }
    if (!dep && state !== 'locked') { state = 'locked'; lock = tx.ready; }
    const size = UNITS[t].crew;
    const miss = p.recruitsMissing; // recruits the player still has to buy first; the click itself buys none
    const have = size - miss;
    const ms = miss || state === 'short' ? [] : marks(t);
    const crewDots = dots(have, size, miss ? tx.crewMiss(miss) : L.crewL);
    const sub = ms.length ? `<span class="tt-sub"><span class="tt-marks">${ms.map((m) => icon(m, { size: 12 })).join('')}</span></span>` : '';
    const a = { 'data-a': { type: 'buy', t }, 'data-kit': 'vehicle', 'data-veh': t };
    const own = [...pool, ...st.field.filter((u) => u.t !== 'sol')].filter((v) => v.t === t).length;
    const html = card({
      icon: ICON[t], name: nameOf(t), price: fmt(p.total, lang), short: tx.short(kfmt(affordability(p.total, sup).missing, lang)), extra: '', both: true, owned: own || null, state, lock, lockSub,
      stats: facts(statFacts(t), { labels, fixed: tx.fixed, lang }),
      title: `${L.u[t][0]} · ${tx.total} ${money(p.total, lang)}\n${L.u[t][1]}${miss ? `\n${tx.crewMiss(miss)}: ${miss} × ${money(UNITS.sol.c, lang)}` : ''}`,
      attrs: a,
    });
    return html.replace('</span><span class="k-name">', `${crewDots}</span><span class="k-name">`).replace('<span class="k-stats">', `${sub}<span class="k-stats">`);
  };

  // ---- Luftschlag: Kauf und Ziel (wie barracksMenu) ----
  const sp = totalPrice({ kind: 'strike' }, 1, st);
  let sState = cardState(sp, sup);
  let sLock;
  if (!dep && sState !== 'max') { sState = 'locked'; sLock = tx.ready; }
  const strikeVals = `<span class="k-stats tt-strike"><span class="k-bar k-dmg" title="${esc(`${tx.bombs}: ${STRIKE.bombs} × ${STRIKE.dmg}`)}">${icon('damage', { size: 12 })}<b class="n">${STRIKE.bombs} × ${STRIKE.dmg}</b></span><span class="k-bar k-range" title="${esc(`${tx.radius} ${STRIKE.r}`)}">${icon('range', { size: 12 })}<b class="n">${tx.radius} ${STRIKE.r}</b></span></span>`;
  const strikeCard = card({
    icon: 'airstrike', name: L.strike, price: sState === 'max' ? tx.bought : fmt(sp.total, lang), short: tx.short(kfmt(affordability(sp.total, sup).missing, lang)), state: sState, lock: sLock, stats: strikeVals,
    title: `${L.strike} · ${money(sp.total, lang)}\n${L.strikeNote}`, attrs: { 'data-a': { type: 'strike' }, 'data-kit': 'strike' },
  });
  const aimed = c.strike && c.strike.x !== undefined;
  const aimCard = c.strike
    ? `<button class="kcard tt-aim${aimed ? ' tt-done' : ''}" title="${esc(aimed ? L.aimed : L.aim)}" data-t="1" data-kit="aim"${dep ? '' : ' disabled'}>` +
      `<span class="k-top"><span class="k-img">${icon('pin', { size: 22 })}</span></span><span class="k-name">${esc(aimed ? tx.aimMove : tx.aimNew)}</span>` +
      `<span class="tt-sub">${icon(aimed ? 'check' : 'warn', { size: 12 })}<span>${esc(aimed ? tx.aimSet : tx.aimOpen)}</span></span></button>`
    : '';

  // ---- Parkplatz / Hof ----
  const crewOf = (v) => base.filter((u) => u.at === 'crew' && u.veh === v.id).length;
  const parkChip = (t) => {
    const vs = pool.filter((v) => v.t === t);
    if (!vs.length) return '';
    const size = UNITS[t].crew;
    const ready = vs.filter((v) => crewOf(v) >= size);
    const open = vs.filter((v) => crewOf(v) < size);
    const worst = Math.min(...vs.map((v) => v.hp ?? 1));
    const pct = Math.round(worst * 100);
    const canMan = !!open[0] && dep && free >= size - crewOf(open[0]);
    const place = ready[0] ? { 'data-s': { key: `v${ready[0].id}`, t, id: ready[0].id } } : { 'data-a': { type: 'man', id: open[0].id } };
    const on = !!ready[0] ? dep : canMan;
    const hit = vs.some((v) => c.sel?.id === v.id);
    const title = `${L.u[t][0]} × ${vs.length} · ${tx.hpL} ${pct} %${open.length ? ` · ${tx.noCrew}` : ''}\n${ready[0] ? tx.place : L.man}`;
    const main = `<button class="kchip tt-pk${hit ? ' k-on' : ''}${open.length && !ready.length ? ' k-warn' : ''}" title="${esc(title)}" data-kit="${ready[0] ? 'park' : 'man'}" data-veh="${t}"${attrs(place)}${on ? '' : ' disabled'}>` +
      `${icon(ICON[t], { size: 16 })}<span class="tt-pn">${esc(nameOf(t))}</span><b>${vs.length}</b><i class="tt-hp${worst < 0.5 ? ' tt-low' : ''}"><u style="width:${pct}%"></u></i>${open.length && !ready.length ? `<em class="tt-man">${esc(tx.man)}</em>` : open.length ? icon('warn', { size: 14 }) : ''}</button>`;
    const mini = ready[0] && open[0]
      ? `<button class="kchip k-mini tt-mini" title="${esc(`${L.man} · ${tx.noCrew}`)}" data-kit="man" data-veh="${t}"${attrs({ 'data-a': { type: 'man', id: open[0].id } })}${canMan ? '' : ' disabled'}>${icon('crew', { size: 16 })}</button>`
      : '';
    return `<span class="tt-pair">${main}${mini}</span>`;
  };
  const chips = Object.keys(UNITS).filter((t) => t !== 'sol').map(parkChip).join('');
  const full = n >= MAX_VEHICLES;

  const vcards = Object.keys(UNITS).filter((t) => t !== 'sol').map(vehicleCard).join('');
  const sec = (txt, hint = '') => `<div class="tt-sec"><span>${esc(txt)}</span>${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
  return `<div class="tt">` +
    sec(tx.sec1, tx.sec1h) + `<div class="tt-grid">${vcards}</div>` +
    sec(tx.sec2) + `<div class="tt-pk-row">${chips || `<span class="tt-none">${esc(tx.emptyBuy)}</span>`}</div>` +
    sec(tx.sec3) + `<div class="tt-sup">${strikeCard}${aimCard}</div></div>`;
}
