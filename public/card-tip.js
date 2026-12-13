// card-tip.js - hologram pop above a card of the unit bar or the fortification bar: damage per shot, health, attack interval,
// and which targets it can hit. Pure data + HTML string, no DOM (game.js shows it). Numbers come straight from sim.js.
import { UNITS, WEAPONS } from './sim.js';
import { cardName } from './rt-cards.js';
import { esc, num } from './hotbar.js';
import { RT, workerPrice } from './rt.js';
import { yardText } from './yard.js';

const T = {
  de: { dmg: 'Schaden pro Schuss', hp: 'Leben', cd: 'Angriffsintervall', range: 'Reichweite', sight: 'Sichtweite', speed: 'Bewegungstempo', targets: 'Ziele', ground: 'nur Bodeneinheiten', air: 'nur Luftziele', veh: 'Fahrzeuge und Stellungen', kill: 'zerstört das Ziel', both: 'Boden und Luft', s: 's', rocket: (d, c, l) => `Zusätzlich Rakete: ${d} Schaden alle ${c} s` },
  en: { dmg: 'Damage per shot', hp: 'Health', cd: 'Attack interval', range: 'Range', sight: 'Sight range', speed: 'Move speed', targets: 'Targets', ground: 'ground units only', air: 'air targets only', veh: 'vehicles and emplacements', kill: 'destroys the target', both: 'ground and air', s: 's', rocket: (d, c) => `Plus rocket: ${d} damage every ${c} s` },
};

/** Numbers of one card (unit or fortification). */
export function cardStats(key) {
  const w = WEAPONS[key], u = UNITS[key];
  if (w) return { dmg: w.d, hp: w.hp ?? UNITS.sol.hp, cd: w.cd, range: w.r, speed: w.s ?? UNITS.sol.s, sight: w.sight ?? UNITS.sol.sight, hits: w.aa ? 'air' : w.armorOnly ? 'veh' : w.noAir ? 'ground' : 'both' };
  if (!u) return null;
  return { dmg: u.d, hp: u.hp, cd: u.cd, range: u.r, speed: u.s, sight: u.sight, hits: u.aa ? 'air' : u.noAir ? 'ground' : 'both', rocket: u.rocket ? { d: u.rocket, cd: u.rocketCd } : null };
}

const fmt = (v, lang) => (Math.round(v * 100) / 100).toLocaleString(lang === 'de' ? 'de' : 'en');

/** Inner HTML of the pop; '' for an unknown card. */
export function cardTip(key, lang) {
  if (key === 'strike') return `<div class="ct-name">${esc(cardName(key, lang === 'de' ? 'de' : 'en'))}</div><div class="ct-note">${lang === 'de' ? '12 Bomben auf das angeklickte Gebiet. Verheerend gegen Ungepanzertes.' : '12 bombs on the clicked area. Devastating against anything unarmored.'}</div>`;
  const s = cardStats(key);
  if (!s) return '';
  const t = T[lang === 'de' ? 'de' : 'en'], l = lang === 'de' ? 'de' : 'en';
  const row = (k, v, cls = '') => `<div class="ct-row"><span>${esc(k)}</span><b${cls ? ` class="${cls}"` : ''}>${esc(v)}</b></div>`;
  return `<div class="ct-name">${esc(cardName(key, l))}</div>` +
    row(t.dmg, s.hits === 'veh' ? t.kill : fmt(s.dmg, l)) + row(t.hp, fmt(s.hp, l)) + row(t.cd, `${fmt(s.cd, l)} ${t.s}`) +
    row(t.range, fmt(s.range, l)) + (s.sight != null ? row(t.sight, fmt(s.sight, l)) : '') + (s.speed ? row(t.speed, fmt(s.speed, l)) : '') + row(t.targets, t[s.hits], 'ct-' + s.hits) +
    (s.rocket ? `<div class="ct-note">${esc(t.rocket(fmt(s.rocket.d, l), fmt(s.rocket.cd, l)))}</div>` : '');
}

const B = {
  de: { price: "Preis", next: "Nächster Preis", pay: "Lohn pro Arbeiter", count: "Arbeiter", step: "Jeder weitere Arbeiter", pct: "10 % teurer", level: "Stufe", out: "Förderung", outAll: "Förderung je Stufe", up: "Nächster Ausbau", sell: "Verkaufspreis", perOil: "je Öl", built: "Gebaut", yes: "ja", no: "nein", maxed: "voll ausgebaut", fn: "Funktion", later: "folgt später", unitOil: "Öl/s", unitMoney: "$/s" },
  en: { price: "Price", next: "Next price", pay: "Pay per worker", count: "Workers", step: "Every further worker", pct: "10 % dearer", level: "Level", out: "Output", outAll: "Output per level", up: "Next upgrade", sell: "Sale price", perOil: "per oil", built: "Built", yes: "yes", no: "no", maxed: "fully upgraded", fn: "Function", later: "comes later", unitOil: "oil/s", unitMoney: "$/s" },
};

/** Pop of a building card (worker, oil tower, chip factory, research center, satellite station); ctx = the state of the yard menu. */
export function buildTip(key, lang, ctx = {}) {
  const l = lang === "de" ? "de" : "en", b = B[l], y = yardText(l);
  const row = (k, v) => `<div class="ct-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
  const name = (key === "worker" ? y.worker : y[key]);
  if (!name) return "";
  const head = `<div class="ct-name">${esc(name)}</div>`;
  if (key === "worker") {
    const n = ctx.workers || 0;
    return head + row(b.pay, `+${num(RT.workerPay, l)} ${b.unitMoney}`) + row(b.count, `${n}/${RT.maxWorkers}`) + (n >= RT.maxWorkers ? "" : row(b.next, `${num(workerPrice(n), l)} $`)) + row(b.step, b.pct);
  }
  if (key === "oil") {
    const lv = ctx.oilLv || 0, cost = RT.oilCost[lv];
    return head + row(b.level, lv > 0 ? `${lv}/${RT.oilRate.length - 1}` : "0") + row(b.out, `${lv > 0 ? RT.oilRate[lv] : 0} ${b.unitOil}`) + row(b.outAll, RT.oilRate.slice(1).join(" / ") + " " + b.unitOil) +
      row(b.up, cost === undefined ? b.maxed : `${num(cost, l)} $`) + row(b.sell, `${RT.oilPrice} $ ${b.perOil}`);
  }
  return head + row(b.price, `${num(RT.buildCost[key], l)} $`) + row(b.built, ctx[key] ? b.yes : b.no) + row(b.fn, b.later);
}
