// alerts.js - warnings of the new "Classic" (Bene 27.12.2026): the hideout of the boss, the smugglers' warehouse and the recruiting house of La Familia are under attack or gone.
// The state of the match is compared with the last look at it; nothing here changes the rules. A click on a warning brings the camera there.
import { complexOf } from './house-up.js';
import { boonPic } from './boons.js';
import { vipOf, vipText } from './vip.js';
import { vipNews } from './vip-scan.js';
import { bonusAlert, bonusNews, postAlert, postIcon, postNews } from './post-mark.js';

export const ALERT = { again: 1200, show: { hit: 7000, gone: 10000, seen: 10000 }, max: 3 }; // again: ticks until the same place warns of an attack again; show: ms a warning stays
const PIC = { bun: '/img/card/bun.webp', dep: '/img/op/depot.webp', rec: '/img/op/inn.webp', hospital: boonPic('hospital'), bazaar: boonPic('bazaar') };
const T = {
  de: {
    vip: (v) => ({ seen: `Dein ${v.who} wurde aufgedeckt`, say: 'Die Radaraufklärung des Gegners zeigt ihm, wo er ist.', won: `Gegnerischer ${v.who} entdeckt`, wonSay: 'Das Ausrufezeichen zeigt ihn, solange das Radar ihn erfasst.' }),
    bun: (v) => ({ hit: `${v.hide} wird angegriffen`, gone: `${v.hide} zerstört`, say: `Der ${v.who} ist tot, seine Boni sind weg.`, won: `${v.foe} zerstört`, wonSay: `Der ${v.who} des Gegners ist tot.` }),
    dep: { hit: 'Schmuggler-Lager wird angegriffen', gone: 'Schmuggler-Lager zerstört', taken: 'Schmuggler-Lager verloren', say: 'Du kannst ein neues bauen.', won: 'Gegnerisches Schmuggler-Lager ausgeschaltet', wonSay: 'Der Gegner verdient dort nichts mehr.' },
    rec: { hit: 'Rekrutierungshaus wird angegriffen', gone: 'Rekrutierungshaus zerstört', say: 'Neue Einheiten kommen wieder aus der Basis.', won: 'Gegnerisches Rekrutierungshaus zerstört', wonSay: 'Der Spawn-Punkt des Gegners ist weg.' } },
  en: {
    vip: (v) => ({ seen: `Your ${v.who} has been spotted`, say: "The enemy's radar scan shows where he is.", won: `Enemy ${v.who} found`, wonSay: 'The exclamation mark shows him while the radar covers him.' }),
    bun: (v) => ({ hit: `${v.hide} under attack`, gone: `${v.hide} destroyed`, say: `The ${v.who} is dead, the bonuses are gone.`, won: `${v.foe} destroyed`, wonSay: `The enemy ${v.who} is dead.` }),
    dep: { hit: 'Smuggler warehouse under attack', gone: 'Smuggler warehouse destroyed', taken: 'Smuggler warehouse lost', say: 'You can build a new one.', won: 'Enemy smuggler warehouse knocked out', wonSay: 'The enemy earns nothing there any more.' },
    rec: { hit: 'Recruiting house under attack', gone: 'Recruiting house destroyed', say: 'New units come out at the base again.', won: 'Enemy recruiting house destroyed', wonSay: "The enemy's spawn point is gone." } },
};
/** The three places of player p as they stand now: { bun, dep, rec }, each { id, x, y, hp, ... } or absent. */
export function placesOf(b, p) {
  const out = {}, unit = (id) => b.units.find((u) => u.id === id && !u.dead), ins = b.hz?.inside?.[p], sh = ins && unit(ins.sid), r = b.rec?.[p], ru = r && unit(r.id);
  if (sh) out.bun = { id: ins.sid, boss: ins.u.id, x: sh.x, y: sh.y, hp: sh.hp + Math.max(0, b.city[b.hz.ids[ins.k]]?.hp ?? 0) };
  if (ru) out.rec = { id: r.id, x: ru.x, y: ru.y, hp: ru.hp + Math.max(0, b.city[r.i].hp) };
  const i = b.city?.findIndex((c) => c.dp === p && !c.dead) ?? -1;
  if (i >= 0) { const c = b.city[i], k = complexOf(b, i); out.dep = { id: i, x: c.x, y: c.y, hp: c.hp, siege: b.hz.ct?.[k] === 1 - (p & 1) && b.hz.cs?.[k] > 0 }; } // siege: the enemy is taking the house
  return out;
}
/** Why a place is no longer there: 'gone', 'taken' or null (the player moved out or gave it up). */
function ending(b, p, kind, was) {
  if (kind === 'rec') return 'gone';
  if (kind === 'dep') { const c = b.city[was.id]; return c.dead ? 'gone' : b.hz.own[complexOf(b, was.id)] !== (p & 1) ? 'taken' : null; }
  const lives = (u) => u.id === was.boss && !u.dead && u.hp > 0;
  return b.units.some((u) => lives(u) || u.cargo?.some?.(lives)) ? null : 'gone'; // evacuated: he sits in his car
}
/** What happened since the last look: [{ kind, what: 'hit' | 'gone' | 'taken', own, x, y }]. mem: an object kept by the caller. Of the enemy's places only their end is told. */
export function alertStep(mem, b, me) {
  if (mem.tick === undefined || b.tick < mem.tick || mem.city !== b.city?.length) { mem.at = {}; mem.list = null; mem.posts = null; mem.hit = {}; mem.bon = null; mem.bonHit = {}; mem.bonHad = {}; mem.scan = new Set(); }
  mem.tick = b.tick; mem.city = b.city?.length;
  const now = b.money.map((_, p) => placesOf(b, p)), out = [];
  if (mem.list && !b.over) now.forEach((places, p) => {
    const own = p === me;
    if (!own && (p & 1) === (me & 1)) return;
    for (const kind of ['bun', 'dep', 'rec']) {
      const was = mem.list[p]?.[kind], is = places[kind], key = p + kind;
      if (was && !is) { const what = ending(b, p, kind, was); if (what) out.push({ kind, what, own, fac: b.factions?.[p], x: was.x, y: was.y }); delete mem.at[key]; }
      else if (own && was && is && was.id === is.id && (is.hp < was.hp - 0.01 || is.siege) && !(b.tick - mem.at[key] < ALERT.again)) { mem.at[key] = b.tick; out.push({ kind, what: 'hit', own, fac: b.factions?.[p], x: is.x, y: is.y }); }
    }
  });
  mem.list = now;
  if (!b.over) out.push(...postNews(mem, b, me & 1, ALERT.again), ...bonusNews(mem, b, me & 1, ALERT.again)); // the filling stations and radio masts, the hospital and the bazaar
  if (!b.over) out.push(...vipNews(mem.scan, b, me)); // a radar scan found a VIP
  return out;
}
/** The words of one warning: [title, second line]; `fac`: whose place it is (the hideout has another name for every faction, vip.js). */
export function alertText(a, lang) {
  const t = T[lang === 'de' ? 'de' : 'en'], k = a.kind === 'bun' || a.kind === 'vip' ? t[a.kind](vipText(a.fac, lang)) : t[a.kind];
  if (!k) return bonusAlert(a, lang) ?? postAlert(a, lang);
  return a.own ? [k[a.what], a.what === 'hit' ? '' : k.say] : [k.won, k.wonSay];
}
let box = null;
/** Shows the warnings under the score box, the newest on top. go(x, y): brings the camera there. */
export function showAlerts(list, { lang, go }) {
  if (!box) { box = document.createElement('div'); box.id = 'alerts'; box.setAttribute('role', 'status'); document.body.append(box); }
  for (const a of list) {
    const [title, say] = alertText(a, lang), el = document.createElement('button');
    el.type = 'button'; el.className = `al al-${a.own ? a.what : 'won'}`; el.dataset.kind = a.kind;
    const pic = a.pic ?? (a.kind === 'vip' ? `/img/card/${vipOf(a.fac).w}.webp` : a.kind === 'bun' && a.fac && a.fac !== 'cartel' ? `/img/wiki/${a.fac}.webp` : PIC[a.kind]);
    el.innerHTML = `${pic ? `<i style="background-image:url(${pic})"></i>` : `<i class="al-po">${postIcon(a.kind)}</i>`}<span><b>${title}</b>${say ? `<small>${say}</small>` : ''}</span>`;
    el.addEventListener('click', () => { go(a.x, a.y); el.remove(); });
    if (a.what !== 'hit') for (const o of [...box.children]) if (o.dataset.kind === a.kind && o.classList.contains('al-hit')) o.remove(); // it is over, the warning is of no use any more
    box.prepend(el);
    while (box.children.length > ALERT.max) box.lastChild.remove();
    const end = () => { if (document.querySelector('#sitveil.on')) { setTimeout(end, 1500); return; } el.classList.add('out'); setTimeout(() => el.remove(), 250); }; // hidden while the cards are chosen (console.css), back afterwards
    setTimeout(end, ALERT.show[a.what] ?? ALERT.show.gone);
  }
}
/** Keeps them under the score box, the crate and the cards to choose from; nothing stays when no match is running. */
export function placeAlerts(on) {
  if (!box?.children.length) return;
  if (!on) { box.replaceChildren(); return; }
  const low = ['scorebox', 'dropCard', ...(document.querySelector('#sitpick.sk-mid') ? [] : ['sitpick']) /* in the middle of the screen they are not in the way */].map((id) => document.getElementById(id)).filter((e) => e && !e.hidden).map((e) => e.getBoundingClientRect().bottom);
  const top = Math.round(Math.max(0, ...low) + 10) + 'px';
  if (box.style.top !== top) box.style.top = top;
}
