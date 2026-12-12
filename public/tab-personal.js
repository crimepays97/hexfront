// tab-personal.js - Reiter PERSONAL (Teilpaket P, Konzept 3.2/3.8 A). Ersetzt recruitTab + armouryTab aus base.js. Nur HTML-String, kein DOM, keine Seiteneffekte.
// Rueckgabe wie recruitTab/armouryTab: ein HTML-String fuer #shop (Knoepfe tragen die Server-Aktion als data-a-JSON oder die Platzier-Auswahl als data-s-JSON).
//
// Kontext c (vom Aufrufer gehalten; Felder wie ctx() in game.js, plus zwei neue Zustandsfelder):
//   lang      'de' | 'en' (alles andere = en)
//   base      Einheiten der Basis wie view().base (Soldaten im Hof at==='base', Fahrzeuge, Besatzungen at==='crew')
//   field     eigene Einheiten auf dem Feld (S.ros[ME]); nur fuer die Soldaten-Zaehlung n/60
//   sup       Geld
//   dep       true = Aufstellung, Kaeufe moeglich (false = Bereit/Kampf: alles gesperrt)
//   sel       Platzier-Auswahl S.sel ({key,t,w,n} | null) - hebt den gewaehlten "aufs Feld"-Chip hervor
//   stock     Waffenlager { 'ak': 4, 'm16+scope': 2, ... } (Kit-Schluessel, auch Fabrik-Varianten)
//   workers   Zahl eigener Arbeiter
//   nextIncome erwartete Einnahmen naechste Runde (Zahl)
//   qty       gewaehlte Menge 1 | 5 | 10 (Zustand, Standard 1; bleibt beim Reiterwechsel erhalten bis A ihn zuruecksetzt, Konzept 5.3 Nr. 5)
//   page      { hof: 0, lager: 0 } Seite der Chip-Zeilen (Zustand, Standard 0)
//   Nicht noetig (c.L wird nicht gelesen): Texte stehen in PT unten (de/en).
//   personalTab schreibt zurueck: c.pages = { hof: n, lager: n } (nur lesen).
//
// Hooks, die Teilpaket A verdrahten muss (Delegation auf #shop wie heute):
//   data-a    Server-Aktion JSON, unveraendert: recruit{n} hire{n} weapons{w,n} arm{w,n} armAll sell{id}  -> act(JSON.parse(...))
//   data-s    Platzier-Auswahl JSON {key,t:'sol',w,n} (n = 1 oder 5) -> wie base.js: S.sel toggeln
//   data-kit  Kit-Kauf "Soldat + Waffe" JSON {w,n}: personalKitPlan(c, JSON.parse(...)) prueft Limit/Geld; geschickt wird EINE Aktion {type:'kit',w,n} (M16)
//             (recruit n, weapons w k, arm w n); ok===false -> Toast (reason: 'money' | 'soldierLimit' | ...). Danach autoSelect wie heute.
//   data-qty  Mengen-Knopf (x1/x5/x10): personalClick(c, button) setzt c.qty
//   data-seg  Seiten-Knopf "hof" | "lager": personalClick(c, button) blaettert c.page[seg]
//   Nach personalClick()===true: Reiter neu zeichnen (personalTab(c)); der Zustand lebt in c.
//
// Zaehler-Glossar (Konzept 2b): Soldaten n/60 = Hof + Feld + Besatzung; "ohne Waffe" = Hof und !w; Lager = Summe stock (Stueck).
import { icon } from './tablet-icons.js';
import { attrs, facts, card, qtyPicker } from './tablet-kit.js';
import { affordability, cardState, kitPlan, MAX_SOLDIERS, shortMoney, soldierCount, statFacts, totalPrice, WORKER, workerPayback } from './price.js';
import { parseKit, UNITS, WEAPONS } from './sim.js';

const PT = {
  de: { qty: 'Menge', base: 'Basis', stock: 'Lager', noGun: 'ohne Waffe', fromStock: 'aus Lager', short: (n) => `fehlt ${n}`, wait: 'wartet', more: 'Weitere',
    soldier: 'Soldat', worker: 'Arbeiter', recruit: 'Rekrut', forCrew: 'für Besatzung', grpFight: 'Kämpfer', grpRecruit: 'Rekrut', grpWork: 'Arbeiter', sg: 'Schrotflinte', sgShort: 'Schrot',
    armAll: 'Alle bewaffnen', toField: 'aufs Feld', toRecruit: '→ Rekrut', needRecruit: 'Erst Rekrut kaufen',
    give: (g, n) => `Ausgeben: ${n}× ${g} an Rekruten`, field: (g, n) => `Aufs Feld: ${n}× ${g}`, sell: (p) => `Verkaufen +${p} (Waffe geht ins Lager)`, sellG: (p) => `1 Rekrut verkaufen +${p}`,
    soldiers: 'Soldaten', pays: (n) => `rechnet sich nach ${n} Rd.`, pay: 'Rd.', mod: { scope: 'Zielfernrohr', rapid: 'Schnellfeuer', ap: 'Panzerbrechend' },
    kitTip: (g) => `Soldat + ${g}`, hofTip: 'Soldaten in der Basis, noch nicht auf dem Feld', stockTip: 'Waffen ohne Träger', qtyTip: 'Menge für Kaufen, Ausgeben und Aufstellen (Aufstellen höchstens 5)',
    useBoth: (r, s) => `Hof + Lager (${r} Rekrut${r > 1 ? 'en' : ''}, ${s} Waffe${s > 1 ? 'n' : ''})`, useStock: 'Waffen aus dem Lager', useYard: 'Rekruten aus dem Hof', xStock: (s) => `${s} aus Lager`, xYard: (r) => `${r} aus Hof`, bothShort: 'Hof + Lager', yardShort: 'Rekr. aus Hof', buyRec: (n) => `+${n} Rekrut${n > 1 ? 'en' : ''} kaufen` },
  en: { qty: 'Qty', base: 'Base', stock: 'Stock', noGun: 'no gun', fromStock: 'from stock', short: (n) => `short ${n}`, wait: 'waiting', more: 'More',
    soldier: 'Soldier', worker: 'Worker', recruit: 'Recruit', forCrew: 'for crews', grpFight: 'Fighters', grpRecruit: 'Recruit', grpWork: 'Worker', sg: 'Shotgun', sgShort: 'Shotgun',
    armAll: 'Arm everyone', toField: 'deploy', toRecruit: '→ Recruit', needRecruit: 'Buy a recruit first',
    give: (g, n) => `Issue ${n}× ${g} to recruits`, field: (g, n) => `Deploy ${n}× ${g}`, sell: (p) => `Sell +${p} (weapon goes to stock)`, sellG: (p) => `Sell 1 recruit +${p}`,
    soldiers: 'Soldiers', pays: (n) => `pays off in ${n} rd.`, pay: 'rd.', mod: { scope: 'Scope', rapid: 'Rapid fire', ap: 'Armor piercing' },
    kitTip: (g) => `Soldier + ${g}`, hofTip: 'Soldiers in the base, not on the field yet', stockTip: 'Weapons without a carrier', qtyTip: 'Quantity for buy, issue and deploy (deploy at most 5)',
    useBoth: (r, s) => `Yard + stock (${r} recruit${r > 1 ? 's' : ''}, ${s} weapon${s > 1 ? 's' : ''})`, useStock: 'Weapons from stock', useYard: 'Recruits from the yard', xStock: (s) => `${s} from stock`, xYard: (r) => `${r} from yard`, bothShort: 'Yard + stock', yardShort: 'Recruit: yard', buyRec: (n) => `buys ${n} recruit${n > 1 ? 's' : ''}` },
};
const GUNICON = { ak: 'ak47', m16: 'm16', sg: 'shotgun' };
const MODICON = { scope: 'scope', rapid: 'rapid', ap: 'pierce' };
const SEGS = ['hof', 'lager'];

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const T = (c) => (c.lang === 'de' ? PT.de : PT.en);
const full = (v, lang) => `${Math.round(v).toLocaleString(lang === 'de' ? 'de' : 'en')} $`;
const gunBase = (kit) => (parseKit(kit) || { base: kit, mods: [] });
const baseName = (t, base) => (base === 'ak' ? 'AK-47' : base === 'm16' ? 'M-16' : t.sg);
/** Full gun name incl. upgrades, e.g. "M-16 + Scope". */
const gunName = (t, kit) => { const { base, mods } = gunBase(kit); return [baseName(t, base), ...mods.map((m) => t.mod[m])].join(' + '); };

/** Fresh state fields; call once when creating c. */
export const personalDefaults = () => ({ qty: 1, page: { hof: 0, lager: 0 } });
/** Make sure c carries valid state fields (returns c). */
export function personalTabState(c) {
  if (![1, 5, 10].includes(c.qty)) c.qty = 1;
  if (!c.page) c.page = { hof: 0, lager: 0 };
  for (const s of SEGS) if (!Number.isInteger(c.page[s]) || c.page[s] < 0) c.page[s] = 0;
  return c;
}

/** Click on a qty or segment button. Returns true when c changed and the tab must be redrawn. */
export function personalClick(c, el) {
  personalTabState(c);
  const d = el?.dataset || {};
  if (d.qty !== undefined) { const n = Number(d.qty); if ([1, 5, 10].includes(n) && n !== c.qty) { c.qty = n; return true; } return false; }
  if (d.seg !== undefined && SEGS.includes(d.seg)) { const n = (c.pages && c.pages[d.seg]) || 1; c.page[d.seg] = (c.page[d.seg] + 1) % n; return true; }
  return false;
}

const priceState = (c) => ({ base: c.base || [], field: c.field || [], stock: c.stock || {}, workers: c.workers || 0, sup: c.sup });
/** Server actions of a data-kit payload {w,n}: price.js kitPlan against the current context. */
export const personalKitPlan = (c, p) => kitPlan(p.w, p.n, priceState(c), c.sup);

// ---- Chips (eigene Bauweise, gleiche Klassen wie tablet-kit.css; chip() kann keine Mehrfach-Symbole) ----
const cb = (o) => `<${o.stat ? 'span' : 'button'} class="kchip${o.cls || ''}" title="${esc(o.title || '')}"${o.off ? ' disabled' : ''}${attrs(o.attrs)}>${(o.icons || []).join('')}${o.text != null && o.text !== '' ? `<b>${esc(o.text)}</b>` : ''}${o.after || ''}</${o.stat ? 'span' : 'button'}>`;
const pair = (a, b) => `<span class="kchip-pair">${a}${b}</span>`;
const mini = (o) => cb({ ...o, cls: ` k-mini${o.cls || ''}` });
const modIcons = (kit) => gunBase(kit).mods.map((m) => icon(MODICON[m], { size: 12, cls: 'p-mod' }));

/** Split chips (each {w: estimated width, html}) into pages that fit `avail` px; returns the chosen page. */
function paginate(items, avail, pageW, page) {
  const GAP = 4;
  const sum = (a) => a.reduce((s, i) => s + i.w + GAP, 0);
  if (sum(items) <= avail) return { pages: 1, html: items.map((i) => i.html).join(''), chip: '' };
  const pages = []; let cur = []; let w = 0;
  for (const it of items) { if (cur.length && w + it.w + GAP > avail - pageW - GAP) { pages.push(cur); cur = []; w = 0; } cur.push(it); w += it.w + GAP; }
  pages.push(cur);
  const p = Math.min(page, pages.length - 1);
  return { pages: pages.length, html: pages[p].map((i) => i.html).join(''), p, n: pages.length };
}
const pageChip = (seg, p, n, t) => cb({ title: `${t.more} ${p + 1}/${n}`, attrs: { 'data-seg': seg }, icons: [icon('arrow_right', { size: 16 })], text: `${p + 1}/${n}`, cls: ' p-page' });

const AVAIL = 420; // chip width beside the 62 px label (design px)

/** The tab. Returns the HTML for #shop. */
export function personalTab(c) {
  personalTabState(c);
  const t = T(c);
  const { dep, sup } = c;
  const lang = c.lang === 'de' ? 'de' : 'en';
  const stock = c.stock || {};
  const st = priceState(c);
  const qty = c.qty;
  const yard = (c.base || []).filter((u) => u.t === 'sol' && u.at === 'base');
  const unarmed = yard.filter((u) => !u.w);
  const nSold = soldierCount(st);
  const stockKits = Object.entries(stock).filter(([, n]) => n > 0).map(([k]) => k);
  const labels = { dmg: lang === 'de' ? 'Schaden' : 'Damage', hp: lang === 'de' ? 'Leben' : 'HP', range: lang === 'de' ? 'Reichweite' : 'Range', speed: 'Tempo' };

  // ---- Kopf: Menge links, Soldaten n/60 rechts (mit Wort) ----
  const stat = (ic, text, title, cls = '') => `<span class="p-stat${cls}" title="${esc(title)}">${icon(ic, { size: 16 })}<b>${esc(text)}</b></span>`;
  const top = `<div class="p-top"><span title="${esc(t.qtyTip)}">${qtyPicker(qty, { label: t.qty })}</span><span class="p-stats">` +
    stat('soldier', `${t.soldiers} ${nSold}/${MAX_SOLDIERS}`, `${t.soldiers} ${nSold}/${MAX_SOLDIERS}`, nSold >= MAX_SOLDIERS ? ' k-warn' : '') + `</span></div>`;

  // ---- Karten ----
  const lockText = (p) => (p.blocked === 'soldierLimit' ? `${nSold}/${MAX_SOLDIERS}` : p.blocked === 'workerLimit' ? `${c.workers || 0}/${WORKER.max}` : '');
  const make = (def) => {
    const p = totalPrice(def.card, qty, st);
    let state = cardState(p, sup);
    if (!dep) state = 'locked';
    const lock = dep ? lockText(p) : t.wait;
    const miss = affordability(p.total, sup).missing;
    return card({
      icon: def.icon, name: def.name, price: shortMoney(p.total, lang), short: t.short(shortMoney(miss, lang)), extra: def.extra, owned: def.owned, qty, state, lock,
      stats: def.stats, title: `${def.title} · ${full(p.total, lang)}`, attrs: def.attrs,
    });
  };
  const shortGun = (base) => (base === 'ak' ? 'AK' : base === 'm16' ? 'M-16' : t.sgShort);
  // Soldiers carrying this base weapon (any upgrade), in the yard and on the field: the number on a weapon card.
  const carriers = (w) => [...(c.base || []).filter((u) => u.at === 'base'), ...(c.field || [])].filter((u) => u.t === 'sol' && u.w && gunBase(u.w).base === w).length;
  const gunCards = Object.keys(WEAPONS).map((w) => {
    const p = totalPrice({ kind: 'kit', w }, qty, st);
    const s = qty - p.weapons; // taken from the stock
    const r = qty - p.soldiers; // taken from the free recruits in the yard
    const extra = s > 0 && r > 0 ? t.bothShort : s > 0 ? (s >= qty ? t.fromStock : t.xStock(s)) : r > 0 ? (r >= qty ? t.yardShort : t.xYard(r)) : '';
    const src = [s > 0 ? t.xStock(s) : '', r > 0 ? t.xYard(r) : ''].filter(Boolean).join(' · ');
    return make({
      card: { kind: 'kit', w }, icon: icon('soldier', { size: 15 }) + icon(GUNICON[w], { size: 22 }), name: `${t.soldier}+${w === 'sg' && lang === 'en' ? 'SG' : shortGun(w)}`,
      title: t.kitTip(baseName(t, w)) + (src ? ` · ${src}` : ''), owned: carriers(w),
      extra, stats: facts(statFacts('sol', w), { labels, lang }), attrs: { 'data-kit': { w, n: qty } },
    });
  });
  const payback = workerPayback();
  const cards = [
    ...gunCards,
    make({ card: { kind: 'soldier' }, icon: 'soldier', name: t.recruit, title: `${t.recruit} (${t.forCrew})`, owned: unarmed.length, extra: t.forCrew, stats: facts(statFacts('sol'), { labels, lang }), attrs: { 'data-a': { type: 'recruit', n: qty } } }),
    make({ card: { kind: 'worker' }, icon: 'worker', name: t.worker, title: `${t.worker} · ${t.pays(payback)}`, owned: `${c.workers || 0}/${WORKER.max}`, extra: `+${shortMoney(WORKER.pay, lang)}/${t.pay}`,
      stats: `<span class="p-pay" title="${esc(t.pays(payback))}">${icon('repeat', { size: 12 })}<b>${payback} ${t.pay}</b></span>`, attrs: { 'data-a': { type: 'hire', n: qty } } }),
  ];
  const heads = `<span class="p-gh p-g-fight">${esc(t.grpFight)}</span><span class="p-gh">${esc(t.grpRecruit)}</span><span class="p-gh p-work">${esc(t.grpWork)}</span>`;

  // ---- Basis: Soldaten im Hof (aufs Feld, verkaufen), Rekruten ----
  const sellTxt = `+${shortMoney(UNITS.sol.c, lang)}`;
  const wEst = (chars, icons) => Math.round(14 + icons * 20 + chars * 6.4);
  const nPlace = qty >= 5 ? 5 : 1;
  const kitsInYard = [...new Set(yard.map((u) => u.w).filter(Boolean))];
  const hofItems = kitsInYard.map((k) => {
    const men = yard.filter((u) => u.w === k);
    const gb = gunBase(k);
    const np = Math.min(nPlace, men.length); // the chip puts down this many (at most 5, at most those present)
    const key = `${k}x${np}`;
    const sel = c.sel?.key === key;
    const text = `${shortGun(gb.base)} ${men.length} ${t.toField} ×${np}`;
    return { w: wEst(text.length, 1 + gb.mods.length * 0.8) + wEst(sellTxt.length, 0) - 6, html: pair(
      cb({ off: !dep, cls: sel ? ' k-on' : '', title: t.field(gunName(t, k), np), attrs: { 'data-s': { key, t: 'sol', w: k, n: np } }, icons: [icon(GUNICON[gb.base], { size: 16 }), ...modIcons(k)], text }),
      mini({ off: !dep, title: t.sell(full(UNITS.sol.c, lang)), attrs: { 'data-a': { type: 'sell', id: men[0].id } }, text: sellTxt })) };
  });
  const recText = `${t.recruit} ${unarmed.length}`;
  const recW = wEst(recText.length, 1) + wEst(sellTxt.length, 0);
  const recHtml = pair(
    cb({ stat: true, cls: ' p-static', title: `${t.recruit} (${t.forCrew})`, icons: [icon('soldier', { size: 16 })], text: recText }),
    mini({ off: !dep || !unarmed.length, title: t.sellG(full(UNITS.sol.c, lang)), attrs: { 'data-a': { type: 'sell', id: unarmed[0]?.id } }, text: sellTxt }));

  // ---- Lager: nur sichtbar, wenn Waffen darin liegen ----
  const unarmedN = unarmed.length;
  const lagerTotal = Object.values(stock).reduce((s, n) => s + Math.max(0, n), 0);
  const stockOrder = [...Object.keys(WEAPONS), ...stockKits.filter((k) => !(k in WEAPONS))].filter((k) => (stock[k] || 0) > 0);
  const lagerItems = stockOrder.map((k) => {
    const have = stock[k];
    const gb = gunBase(k);
    const n = Math.min(qty, have); // how many weapons this click hands out
    const p = totalPrice({ kind: 'kit', w: k }, n, st); // missing recruits are bought with the click (M15)
    const buyRec = p.soldiers > 0;
    const state = !dep ? 'locked' : p.blocked ? 'locked' : cardState(p, sup);
    const price = buyRec ? `<b class="p-cost">${esc(shortMoney(p.total, lang))}</b>${icon('coin', { size: 14 })}` : '';
    const text = `${shortGun(gb.base)} ${have} ${t.toRecruit}`;
    const title = p.blocked ? `${t.soldiers} ${nSold}/${MAX_SOLDIERS}` : state === 'short' ? t.short(shortMoney(affordability(p.total, sup).missing, lang)) : t.give(gunName(t, k), n) + (buyRec ? ` · ${t.buyRec(p.soldiers)} · ${full(p.total, lang)}` : '');
    const attr = buyRec ? { 'data-kit': { w: k, n } } : { 'data-a': { type: 'arm', w: k, n } };
    return { w: wEst(text.length + (buyRec ? shortMoney(p.total, lang).length + 2 : 0), 1 + gb.mods.length * 0.8), html: cb({ off: state === 'locked' || state === 'short', cls: state === 'short' ? ' p-poor' : '', title, attrs: attr, icons: [icon(GUNICON[gb.base], { size: 16 }), ...modIcons(k)], text, after: price }) };
  });
  const armAllN = Math.min(unarmedN, lagerTotal);
  const armAllOk = dep && armAllN > 0;
  const armAllText = `${t.armAll} ${armAllN}`;
  const armAllHtml = cb({ off: !armAllOk, title: armAllOk ? t.armAll : t.needRecruit, attrs: { 'data-a': { type: 'armAll' } }, icons: [icon('soldier', { size: 16 })], text: armAllText });
  // The tab has room for three chip lines in all: BASIS and LAGER share them; what does not fit goes onto a further page.
  const GAPW = 4;
  const sumW = (a) => a.reduce((x, i) => x + i.w + GAPW, 0);
  const armW = wEst(armAllText.length, 1) + GAPW;
  const need = (w) => Math.max(1, Math.ceil(w / (AVAIL - 10)));
  let hofL = need(sumW(hofItems) + recW + GAPW);
  let lagL = lagerTotal > 0 ? need(sumW(lagerItems) + armW) : 0;
  while (hofL + lagL > 3) { if (hofL >= lagL && hofL > 1) hofL--; else if (lagL > 1) lagL--; else break; }
  const lines = (n, rest) => n * (AVAIL - 10) - rest - (n - 1) * 70; // wrapping wastes some width
  const hofP = paginate(hofItems, lines(hofL, recW + GAPW), 52, c.page.hof);
  const hofHtml = (hofItems.length ? hofP.html : '') + (hofP.pages > 1 ? pageChip('hof', hofP.p, hofP.n, t) : '') + recHtml;
  const lagerP = paginate(lagerItems, lines(Math.max(1, lagL), armW), 52, c.page.lager);
  const lagerHtml = lagerTotal > 0
    ? `<div class="p-row p-lager"><span class="p-lbl" title="${esc(t.stockTip)}">${esc(t.stock)}</span><div class="p-chips">${lagerP.html}${armAllHtml}${lagerP.pages > 1 ? pageChip('lager', lagerP.p, lagerP.n, t) : ''}</div></div>`
    : '';

  c.pages = { hof: hofP.pages, lager: lagerP.pages };
  return `<div class="pers">${top}<div class="p-cards">${heads}${cards.join('')}</div>` +
    `<div class="p-row p-hof"><span class="p-lbl" title="${esc(t.hofTip)}">${esc(t.base)}</span><div class="p-chips">${hofHtml}</div></div>` +
    `${lagerHtml}</div>`;
}
