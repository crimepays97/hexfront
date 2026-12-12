// The base: recruiting, weapons, motor pool and the unit info box. Builds HTML only;
// buttons carry the server action (data-a) or the placement selection (data-s) as JSON.
import { kitOf, makeCost, MODS, parseKit, RETREAT_BOOST, statsOf, UNITS, WEAPONS } from './sim.js';

export const TEXT = {
  de: {
    uni: 'Infanterie', bld: 'Fuhrpark', fac: 'Gebäude', barracks: 'Kaserne', yardCount: 'Unbewaffnet im Hof', clickFactory: 'Klick auf die Fabrik in deiner Basis, um Waffen zu produzieren oder sie auszubauen.', capacity: 'Kapazität diese Runde', noStock: 'Nicht genug Waffen im Lager.', stockL: 'Lager', give: 'Ausgeben', factory: 'Waffenfabrik', build: 'Bauen', grow: 'Ausbauen', level: 'Stufe', modsL: 'Upgrades für die Produktion', produce: 'Produzieren', perRound: 'Waffen je Runde', factoryNote: 'Produziert Waffen für einen Bruchteil des Ladenpreises. Ausbau erhöht die Menge.', mod: { scope: ['Zielfernrohr', 'Reichweite +25 %, genauer'], rapid: ['Schnellfeuer', 'schießt ein Drittel öfter'], ap: ['Panzerbrechend', '50 % statt 10 % Schaden an Panzerung'] }, supply: 'Budget', next: (r, i) => `Runde ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Runde 1: Soldaten anwerben, bewaffnen und aufs Feld schicken, dann „Bereit“.',
    money: 'Nicht genug Geld.', full: 'Maximale Anzahl erreicht.', crew: 'Für die Besatzung fehlen unbewaffnete Soldaten im Hof.', late: 'Der Kampf ist schon vorbei.', speed: 'Tempo', rspeed: 'Tempo Rückzug', pull: 'Rückzug', evac: 'Evakuieren', unarmed: 'Unbewaffnete Soldaten bleiben im Hof.', noRecruit: 'Kein passender Soldat im Hof.',
    recruit: 'Rekrutierung', soldier: 'Soldat', armoury: 'Waffenkammer', yard: 'Hof der Basis', noGun: 'Unbewaffnet', deploy: 'Aufs Feld', squad: '5er-Trupp', dismiss: '1 entlassen', sellOne: '1 verkaufen',
    buy: 'Kaufen', pool: 'In der Basis', empty: 'Noch nichts gekauft.', man: 'Besetzen', unman: 'Aussteigen', repair: 'Reparieren', repairAll: 'Alles reparieren', retreat: 'Rückzug ab', retreatAll: 'Rückzug für alle ab', off: 'Aus', recall: 'Zurück in die Basis',
    weapon: 'Waffe', crewL: 'Besatzung', range: 'Reichweite', armorL: 'Panzerung', armored: 'gepanzert',
    help: 'Basis: Im Reiter „Infanterie“ Soldaten anwerben und bewaffnen, im „Fuhrpark“ Geräte kaufen und besetzen (Panzer 3, Hubschrauber 2, Flugabwehr 2, Artillerie 3, MG-Nest 2). Besatzungen sind unbewaffnet. Im Kampf kannst du eine angeklickte Einheit zurückziehen (mit Fahrzeug) oder evakuieren (Fahrzeug bleibt zurück). Dann „Aufs Feld“ wählen und in deine blaue Hälfte klicken. Eine Einheit anklicken zeigt Werte, Rückzug, Reparatur und Verkauf. Unter 10 % HP brennt ein Fahrzeug und die Besatzung steigt aus. Wer die Basis erreicht, ist sicher. Schäden bleiben, bis du reparierst. Strg+Z / Strg+Y = rückgängig / wiederherstellen.<br>Kamera: rechte Maustaste waagerecht ziehen oder Q/E = Hologramm drehen.',
    u: { sol: ['Soldat', 'Braucht eine Waffe oder besetzt ein Gerät'], kol: ['Kampfpanzer', '3 Mann · gepanzert, nur Boden'], mor: ['Artillerie', '3 Mann · sehr weit, Flächenschaden'], dro: ['Hubschrauber', '2 Mann · fliegt, schnell'], flak: ['Flugabwehr', '2 Mann · nur Luftziele, gepanzert'], mg: ['MG-Nest', '2 Mann · gegen Infanterie, schwach gegen Panzerung'] },
  },
  en: {
    uni: 'Infantry', bld: 'Motor pool', fac: 'Buildings', barracks: 'Barracks', yardCount: 'Unarmed in the yard', clickFactory: 'Click the factory in your base to produce weapons or expand it.', capacity: 'Capacity this round', noStock: 'Not enough weapons in stock.', stockL: 'Stock', give: 'Issue', factory: 'Weapons factory', build: 'Build', grow: 'Expand', level: 'Level', modsL: 'Upgrades for production', produce: 'Produce', perRound: 'weapons per round', factoryNote: 'Builds weapons for a fraction of the shop price. Expanding raises the output.', mod: { scope: ['Scope', 'range +25 %, more accurate'], rapid: ['Rapid fire', 'fires a third more often'], ap: ['Armor piercing', '50 % instead of 10 % damage to armor'] }, supply: 'Budget', next: (r, i) => `Round ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Round 1: recruit soldiers, arm them and send them out, then click “Ready”.',
    money: 'Not enough money.', full: 'Limit reached.', crew: 'Not enough unarmed soldiers in the yard for the crew.', late: 'The battle is already over.', speed: 'Speed', rspeed: 'Retreat speed', pull: 'Retreat', evac: 'Evacuate', unarmed: 'Unarmed soldiers stay in the yard.', noRecruit: 'No suitable soldier in the yard.',
    recruit: 'Recruiting', soldier: 'Soldier', armoury: 'Armoury', yard: 'Base yard', noGun: 'Unarmed', deploy: 'Deploy', squad: 'Squad of 5', dismiss: 'Dismiss 1', sellOne: 'Sell 1',
    buy: 'Buy', pool: 'In the base', empty: 'Nothing bought yet.', man: 'Man', unman: 'Disembark', repair: 'Repair', repairAll: 'Repair all', retreat: 'Retreat at', retreatAll: 'All retreat at', off: 'Off', recall: 'Back to base',
    weapon: 'Weapon', crewL: 'Crew', range: 'Range', armorL: 'Armor', armored: 'armored',
    help: 'Base: recruit and arm soldiers in the “Infantry” tab, buy and crew machines in the “Motor pool” (tank 3, helicopter 2, anti-air 2, artillery 3, MG nest 2). Crews are unarmed. During battle, click a unit to retreat it (with its machine) or evacuate it (the machine is left behind). Choose “Deploy” and click in your blue half. Click a unit for stats, retreat, repair and selling. Below 10 % HP a vehicle burns and its crew gets out. Whoever reaches the base is safe. Damage stays until you repair it. Ctrl+Z / Ctrl+Y = undo / redo.<br>Camera: drag sideways with the right button or Q/E = turn the hologram.',
    u: { sol: ['Soldier', 'Needs a weapon or crews a machine'], kol: ['Battle tank', 'Crew 3 · armored, ground only'], mor: ['Artillery', 'Crew 3 · very long range, area damage'], dro: ['Helicopter', 'Crew 2 · flies, fast'], flak: ['Anti-air gun', 'Crew 2 · air only, armored'], mg: ['MG nest', 'Crew 2 · against infantry, weak against armor'] },
  },
  zh: {
    uni: '步兵', bld: '车场', fac: '建筑', barracks: '兵营', yardCount: '院中无武器士兵', clickFactory: '点击基地中的兵工厂即可生产武器或扩建。', capacity: '本回合产能', noStock: '库存武器不足。', stockL: '库存', give: '发放', factory: '兵工厂', build: '建造', grow: '扩建', level: '等级', modsL: '生产升级', produce: '生产', perRound: '件武器/回合', factoryNote: '以远低于商店的价格生产武器。扩建可提高产量。', mod: { scope: ['瞄准镜', '射程+25%，更精准'], rapid: ['速射', '射击频率提高三分之一'], ap: ['穿甲弹', '对装甲伤害由10%提高到50%'] }, supply: '预算', next: (r, i) => `第 ${r} 回合：+${i}。`, bSup: (i) => `+${i}`,
    start: '第 1 回合：招募士兵、发放武器并派上战场，然后点击“准备”。',
    money: '资金不足。', full: '数量已达上限。', crew: '院子里没有足够的无武器士兵。', late: '战斗已经结束。', speed: '速度', rspeed: '撤退速度', pull: '撤退', evac: '弃车', unarmed: '没有武器的士兵留在院子里。', noRecruit: '院子里没有合适的士兵。',
    recruit: '招募', soldier: '士兵', armoury: '军械库', yard: '基地院子', noGun: '无武器', deploy: '部署', squad: '5人小队', dismiss: '遣散1人', sellOne: '出售1人',
    buy: '购买', pool: '基地内', empty: '尚未购买。', man: '登车', unman: '下车', repair: '修理', repairAll: '全部修理', retreat: '撤退阈值', retreatAll: '全体撤退阈值', off: '关', recall: '返回基地',
    weapon: '武器', crewL: '乘员', range: '射程', armorL: '装甲', armored: '有装甲',
    help: '基地：在“步兵”页招募并武装士兵，在“车场”购买装备并配备乘员（坦克3、直升机2、防空炮2、火炮3、机枪阵地2）。乘员没有武器。战斗中点击单位可让其撤退（连同车辆）或弃车（车辆留下）。然后选择“部署”并点击你的蓝色半场。点击单位查看属性、撤退、修理和出售。生命低于10%的车辆会起火，乘员下车。到达基地即安全。损伤需付费修理。Ctrl+Z / Ctrl+Y = 撤销 / 重做。<br>镜头：按住右键左右拖动或 Q/E 旋转全息图。',
    u: { sol: ['士兵', '需要武器或担任乘员'], kol: ['主战坦克', '3人 · 有装甲，只打地面'], mor: ['火炮', '3人 · 射程极远，范围伤害'], dro: ['直升机', '2人 · 飞行，速度快'], flak: ['防空炮', '2人 · 只打空中，有装甲'], mg: ['机枪阵地', '2人 · 克制步兵，打装甲很弱'] },
  },
};

const GUN = { ak: 'AK-47', m16: 'M-16' };
// must match src/game/rules.ts (the server decides; these only label the buttons)
const FACTORY = { cost: 5_000_000, upgrade: 2_000_000, max: 4, capacity: (level) => 10 * level };
const gunName = (L, kit) => {
  const { base, mods } = parseKit(kit);
  return [GUN[base], ...mods.map((m) => L.mod[m][0])].join(' + ');
};
/** Field units per second, normal and retreating. */
const speeds = (d) => [d.s, Math.round((d.s || d.rs) * RETREAT_BOOST * 10) / 10];

export function money(v, lang) {
  const n = (x, d = 2) => x.toLocaleString(lang, { maximumFractionDigits: d });
  return Math.abs(v) >= 1e6 ? (lang === 'de' ? `${n(v / 1e6)} Mio. $` : `$${n(v / 1e6)}M`) : lang === 'de' ? `${n(v)} $` : `$${n(v)}`;
}

const btn = (attr, data, label, on = true, cls = '') => `<button ${attr}='${JSON.stringify(data)}' class="${cls}" ${on ? '' : 'disabled'}>${label}</button>`;
const card = (inner, note) => `<div class="card">${inner}${note ? `<small>${note}</small>` : ''}</div>`;
const priced = (name, price) => `<span class="nm">${name}</span><span class="pr">${price}</span>`;
const row = (inner) => `<div class="row">${inner}</div>`;

const retreatRow = (c, id, cur, label) =>
  `<span>${label}</span>` + [0, 0.25, 0.5, 0.75].map((at) => btn('data-a', { type: 'retreat', id, at }, at ? `${at * 100} %` : c.L.off, c.dep, cur === at ? 'sel' : '')).join('');

/** Money needed to repair the given units and their crews. */
const repairCost = (units) =>
  units.reduce((sum, u) => sum + Math.round((1 - (u.hp ?? 1)) * UNITS[u.t || 'sol'].c) + (u.crew ? repairCost(u.crew) : 0), 0);

const recruitRow = (c) =>
  row([1, 5, 10].map((n) => btn('data-a', { type: 'recruit', n }, `${n}× ${c.L.soldier} · ${money(n * UNITS.sol.c, c.lang)}`, c.dep && c.sup >= n * UNITS.sol.c)).join(''));

// ---- Tablet tabs: left a short list of categories, right only the entries of the chosen one (no scrolling). ----
Object.assign(TEXT.de, { catTrain: 'Aufstellen', catStock: 'Lager', catAll: 'Alle', allL: 'Alle Einheiten', noStock: 'Nichts im Lager.', noneYard: 'Nichts im Hof.', pageL: 'Mehr', facNone: 'Noch keine Fabrik.', fieldS: 'Feld', squadS: '5er', sellS: 'Verk.' });
Object.assign(TEXT.en, { catTrain: 'Set up', catStock: 'Stock', catAll: 'All', allL: 'All units', noStock: 'Nothing in stock.', noneYard: 'Nothing in the yard.', pageL: 'More', facNone: 'No factory yet.', fieldS: 'Field', squadS: 'x5', sellS: 'Sell' });
Object.assign(TEXT.zh, { catTrain: '部署', catStock: '库存', catAll: '全体', allL: '全部单位', noStock: '库存为空。', noneYard: '院中无人。', pageL: '更多', facNone: '尚无兵工厂。', fieldS: '上场', squadS: '5人', sellS: '售' });

/** Which category each tab shows. Reset to the default when another tab was shown in between. */
const DEFAULT_CAT = { uni: 'train', bld: 'buy' };
const CAT = { ...DEFAULT_CAT };
const PAGE = { n: null }; // page of the vehicle list; null = the page of the chosen vehicle
const CTX = {};
let LAST = null;
const SLOTS = 4; // vehicles per page in the list
const enter = (tab, c) => {
  if (LAST !== tab) { LAST = tab; if (DEFAULT_CAT[tab]) CAT[tab] = DEFAULT_CAT[tab]; PAGE.n = null; }
  CTX[tab] = c;
};
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const rail = (tab, items, cur, tail = '') =>
  `<nav class="rail">${items.map(([id, label, badge, on = true]) => `<button data-cat="${tab}:${id}" class="cat${id === cur ? ' on' : ''}" ${on ? '' : 'disabled'}><span>${label}</span>${badge ? `<i>${badge}</i>` : ''}</button>`).join('')}${tail}</nav>`;
const tab2 = (tab, items, cur, pane, tail) => `<div class="tab2">${rail(tab, items, cur, tail)}<div class="pane">${pane}</div></div>`;
/** One list line: the whole line is the button; name, short text, price. */
const li = (data, nm, ds, pr, on) => `<button data-a='${JSON.stringify(data)}' class="li" title="${attr(ds)}" ${on ? '' : 'disabled'}><span class="nm">${nm}</span><span class="ds">${ds}</span><span class="pr">${pr}</span></button>`;
/** A small buy block: name and price on one line, the quantity buttons below. */
const bc = (nm, pr, buttons) => `<div class="bc"><div class="bh"><span class="nm">${nm}</span><span class="pr">${pr}</span></div><div class="ln">${buttons}</div></div>`;
const qty = (mk, ns, ok) => ns.map((n) => mk(n, ok(n))).join('');

/** The "Infantry" tab: recruiting, armoury and yard. c = { L, lang, base, field, sup, dep, sel } */
export function infantryTab(c) {
  enter('uni', c);
  const { L, base, dep, sup } = c;
  const yard = base.filter((u) => u.t === 'sol' && u.at === 'base');
  const unarmed = yard.filter((u) => !u.w);
  const plain = Object.keys(WEAPONS);
  const kits = [...new Set(yard.map((u) => u.w).filter((w) => w && !plain.includes(w)))];
  const stored = Object.entries(c.stock).filter(([, n]) => n > 0);
  const cost = repairCost([...base, ...c.field]);
  const items = [['train', L.catTrain], ['stock', L.catStock, stored.reduce((s, [, n]) => s + n, 0) + kits.reduce((s, w) => s + yard.filter((u) => u.w === w).length, 0) || ''], ['all', L.catAll]];
  const cur = items.some(([id]) => id === CAT.uni) ? CAT.uni : 'train';
  const yardRow = (w) => {
    const men = yard.filter((u) => u.w === w);
    const pick = (n) => ({ key: `${w}x${n}`, t: 'sol', w, n });
    return row(`<b>${gunName(L, w)}: ${men.length}</b>` +
      btn('data-s', pick(1), L.deploy, dep && men.length > 0, c.sel?.key === `${w}x1` ? 'sel' : '') +
      btn('data-s', pick(5), L.squad, dep && men.length > 1, c.sel?.key === `${w}x5` ? 'sel' : '') +
      btn('data-a', { type: 'sell', id: men[0]?.id }, L.sellOne, dep && men.length > 0));
  };
  let pane = '';
  if (cur === 'train') {
    const tr = (nm, pr, buy, yardHtml) => `<div class="tr"><div class="nmc"><b>${nm}</b><small>${pr}</small></div><div class="ln">${buy}</div><div class="ln yd">${yardHtml}</div></div>`;
    const deployBtns = (w) => {
      const men = yard.filter((u) => u.w === w);
      const pick = (n) => ({ key: `${w}x${n}`, t: 'sol', w, n });
      return `<span class="cnt">${men.length}</span>` +
        btn('data-s', pick(1), L.fieldS, dep && men.length > 0, c.sel?.key === `${w}x1` ? 'sel' : '').replace('<button ', `<button title="${attr(L.deploy)}" `) +
        btn('data-s', pick(5), L.squadS, dep && men.length > 1, c.sel?.key === `${w}x5` ? 'sel' : '').replace('<button ', `<button title="${attr(L.squad)}" `) +
        btn('data-a', { type: 'sell', id: men[0]?.id }, L.sellS, dep && men.length > 0).replace('<button ', `<button title="${attr(L.sellOne)}" `);
    };
    pane = `<div class="tr th"><span></span><span class="ph">${L.buy}</span><span class="ph">${L.yard}</span></div>` +
      tr(L.soldier, money(UNITS.sol.c, c.lang), qty((n, ok) => btn('data-a', { type: 'recruit', n }, `${n}×`, ok), [1, 5, 10], (n) => dep && sup >= n * UNITS.sol.c),
        `<span class="cnt">${L.noGun}: ${unarmed.length}</span>` + btn('data-a', { type: 'sell', id: unarmed[0]?.id }, L.sellS, dep && unarmed.length > 0).replace('<button ', `<button title="${attr(L.sellOne)}" `)) +
      plain.map((w) => tr(GUN[w], money(WEAPONS[w].c, c.lang), qty((n, ok) => btn('data-a', { type: 'arm', w, n: Math.min(n, Math.max(1, unarmed.length)) }, `${n}×`, ok), [1, 5], (n) => dep && unarmed.length >= n && sup >= n * WEAPONS[w].c), deployBtns(w))).join('');
  } else if (cur === 'stock') {
    pane = stored.map(([w, n]) => row(`<b>${L.stockL} ${gunName(L, w)}: ${n}</b>` + [1, 5].map((k) => btn('data-a', { type: 'arm', w, n: k, stock: true }, `${L.give} ${k}`, dep && n >= k && unarmed.length >= k)).join(''))).join('') +
      kits.map(yardRow).join('');
    if (!pane) pane = `<div class="hint">${L.noStock}</div>`;
  } else {
    pane = `<div class="ph">${L.allL}</div>` + row(retreatRow(c, null, null, L.retreatAll)) +
      row(btn('data-a', { type: 'repair', id: null }, `${L.repairAll}${cost ? ` · ${money(cost, c.lang)}` : ''}`, dep && cost > 0 && sup >= cost));
  }
  return tab2('uni', items, cur, pane);
}

/** The "Motor pool" tab: left the list (Buy, then every own machine), right the chosen entry. */
export function fleetTab(c) {
  enter('bld', c);
  const { L, base, dep, sup } = c;
  const pool = base.filter((u) => u.t !== 'sol');
  let cur = CAT.bld;
  if (cur === 'last') cur = pool.length ? `v${pool.at(-1).id}` : 'buy';
  if (cur !== 'buy' && !pool.some((v) => `v${v.id}` === cur)) cur = 'buy';
  const idx = pool.findIndex((v) => `v${v.id}` === cur);
  const pages = Math.max(1, Math.ceil(pool.length / SLOTS));
  const page = Math.min(PAGE.n ?? Math.max(0, Math.floor(idx / SLOTS)), pages - 1);
  const items = [['buy', L.buy], ...pool.slice(page * SLOTS, page * SLOTS + SLOTS).map((v) => { const k = pool.filter((w) => w.t === v.t).findIndex((w) => w.id === v.id) + 1; return [`v${v.id}`, `${L.u[v.t][0]}${k > 1 ? ' ' + k : ''}`, v.hp < 0.995 ? `${Math.round(v.hp * 100)}%` : '']; })];
  const tail = pages > 1 ? `<button data-cat="bld:page" class="cat pg"><span>${L.pageL}</span><i>${page + 1}/${pages}</i></button>` : (pool.length ? '' : `<small class="dim">${L.empty}</small>`);
  let pane;
  if (cur === 'buy') {
    pane = Object.keys(UNITS).filter((t) => t !== 'sol').map((t) => li({ type: 'buy', t }, L.u[t][0], L.u[t][1], money(UNITS[t].c, c.lang), dep && sup >= UNITS[t].c)).join('');
  } else {
    const v = pool[idx];
    const crew = base.filter((u) => u.at === 'crew' && u.veh === v.id);
    const size = UNITS[v.t].crew;
    const cost = repairCost([v, ...crew]);
    const freeMen = base.filter((u) => u.t === 'sol' && u.at === 'base' && !u.w).length;
    pane = `<div class="info"><b>${L.u[v.t][0]}</b><span>${Math.round(v.hp * 100)} % · ${L.crewL} ${crew.length}/${size}</span></div>` +
      row(btn('data-s', { key: `v${v.id}`, t: v.t, id: v.id }, L.deploy, dep && crew.length >= size, c.sel?.id === v.id ? 'sel' : '') +
        (crew.length < size ? btn('data-a', { type: 'man', id: v.id }, L.man, dep && freeMen >= size - crew.length) : btn('data-a', { type: 'unman', id: v.id }, L.unman, dep)) +
        btn('data-a', { type: 'repair', id: v.id }, `${L.repair}${cost ? ` · ${money(cost, c.lang)}` : ''}`, dep && cost > 0 && sup >= cost)) +
      row(btn('data-a', { type: 'sell', id: v.id }, `${L.sell} +${money(Math.round(v.hp * UNITS[v.t].c), c.lang)}`, dep)) +
      row(retreatRow(c, v.id, v.ret, L.retreat));
  }
  return tab2('bld', items, cur, pane, tail);
}

/** The "Buildings" tab only builds; a built factory is run by clicking on it. */
export function factoryTab(c) {
  enter('fac', c);
  const { L, dep, sup, factory: f } = c;
  const head = `<div class="info"><b>${L.factory}</b><span>${f ? `${L.level} ${f.level}` : L.facNone}</span></div>`;
  if (f) return `<div class="solo">${head}<div class="hint">${L.clickFactory}</div></div>`;
  return `<div class="solo">${head}<div class="pane">${li({ type: 'factory' }, `${L.factory} ${L.build.toLowerCase()}`, '', money(FACTORY.cost, c.lang), dep && sup >= FACTORY.cost)}</div><div class="hint">${L.factoryNote} ${FACTORY.capacity(1)} ${L.perRound}.</div></div>`;
}

const TABS = { uni: infantryTab, bld: fleetTab };
// Category clicks only change which part is shown; they are handled here so game.js needs no change.
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('#shop button');
    if (!b) return;
    let redo = null;
    if (b.dataset.cat) {
      const [tab, id] = b.dataset.cat.split(':');
      if (tab === 'bld' && id === 'page') {
        const pool = (CTX.bld?.base || []).filter((u) => u.t !== 'sol');
        const pages = Math.max(1, Math.ceil(pool.length / SLOTS));
        const cur = CAT.bld === 'last' ? pool.length - 1 : pool.findIndex((v) => `v${v.id}` === CAT.bld);
        const next = ((PAGE.n ?? Math.max(0, Math.floor(cur / SLOTS))) + 1) % pages;
        PAGE.n = next;
        CAT.bld = pool[next * SLOTS] ? `v${pool[next * SLOTS].id}` : 'buy';
      } else CAT[tab] = id;
      redo = tab;
    } else if (b.dataset.a) {
      try { if (JSON.parse(b.dataset.a).type === 'buy') { CAT.bld = 'last'; PAGE.n = null; } } catch { /* not ours */ }
    }
    const sh = document.getElementById('shop');
    if (redo && TABS[redo] && CTX[redo] && sh) { const html = TABS[redo](CTX[redo]); sh.innerHTML = html; sh.dataset.html = html; }
  }, true);
}

/** The menu over the barracks: recruiting. */
export function barracksMenu(c) {
  const { L, base, dep, sup } = c;
  const unarmed = base.filter((u) => u.t === 'sol' && u.at === 'base' && !u.w).length;
  return `<div class="ph">${L.barracks} · ${L.recruit}</div>` + recruitRow(c) + row(`<span>${L.yardCount}: ${unarmed}</span>`);
}

/** The menu over the factory: production and expansion. c.mods = upgrades chosen for the next production. */
export function factoryMenu(c) {
  const { L, dep, sup, factory: f } = c;
  if (!f) return '';
  let h = `<div class="ph">${L.factory} · ${L.level} ${f.level}</div>`;
  const free = FACTORY.capacity(f.level) - f.made;
  h += row(`<b>${L.capacity}: ${free} / ${FACTORY.capacity(f.level)}</b>` +
    (f.level < FACTORY.max ? btn('data-a', { type: 'factory' }, `${L.grow} · ${money(FACTORY.upgrade, c.lang)}`, dep && sup >= FACTORY.upgrade) : ''));
  h += `<div class="ph">${L.modsL}</div>`;
  h += Object.keys(MODS).map((m) => card(btn('data-m', m, priced(L.mod[m][0], `+${money(MODS[m].c, c.lang)}`), dep, c.mods.includes(m) ? 'sel' : ''), L.mod[m][1])).join('');
  h += `<div class="ph">${L.produce}</div>`;
  for (const base of Object.keys(WEAPONS)) {
    const w = kitOf(base, c.mods);
    const one = makeCost(w);
    h += row(`<b>${gunName(L, w)}</b><span>${money(one, c.lang)} (${L.buy}: ${money(WEAPONS[base].c, c.lang)})</span>` +
      [1, 5, 10].map((n) => btn('data-a', { type: 'produce', w, n }, `+${n}`, dep && free >= n && sup >= n * one)).join(''));
  }
  return h;
}

/**
 * The box over a clicked unit. u is a deployed unit (hp = share) or a simulated one (hp, mh).
 * o = { lv (level or 1), battle, own (may be changed now), order (may be commanded now) }
 * Returns the facts and the buttons separately: the facts change every tick in battle,
 * and replacing the buttons with them would swallow clicks.
 */
export function unitInfo(c, u, o) {
  const { L } = c;
  const d = statsOf(u.t, u.w);
  const f = 1 + 0.35 * (o.lv - 1);
  const num = (v) => v.toLocaleString(c.lang, { maximumFractionDigits: 2 });
  const mh = o.battle ? u.mh : UNITS[u.t].hp * f;
  const hp = o.battle ? u.hp : mh * (u.hp ?? 1);
  const rows = [[L.hp, `${num(Math.ceil(Math.max(0, hp)))} / ${num(Math.round(mh))}`]];
  if (u.t === 'sol') rows.push([L.weapon, u.w ? gunName(L, u.w) : L.noGun]);
  if (d.d) rows.push([L.atk, num(d.d * f)], [L.rate, `${num(1 / d.cd)} /s`], [L.range, num(d.r)]);
  if (d.sp) rows.push([L.splash, `${d.sp} (100 %) · ${d.spl} (${d.splF * 100} %)`]);
  if (d.d) rows.push([L.tg, d.aa ? L.air : d.noAir ? L.ground : `${L.ground} + ${L.air}`]);
  if (d.armor) rows.push([L.armorL, L.armored]);
  const [speed, retreating] = speeds(d);
  rows.push([L.speed, num(speed)], [L.rspeed, num(retreating)]);
  if (u.crew?.length) rows.push([L.crewL, num(u.crew.length)]);
  const html = `<b>${L.u[u.t][0]}</b> <span>${L.lvl} ${o.lv}</span><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
  let actions = '';
  if (o.order) {
    const out = u.burn !== undefined || u.evac !== undefined;
    actions = row(btn('data-a', { type: 'command', id: u.id, c: 'retreat' }, L.pull, !u.flee && !out) +
      (u.t === 'sol' ? '' : btn('data-a', { type: 'command', id: u.id, c: 'evac' }, L.evac, !out, 'sell')));
  } else if (o.own) {
    const cost = repairCost([u]);
    const value = Math.round((u.hp ?? 1) * UNITS[u.t].c);
    actions = row(retreatRow(c, u.id, u.ret || 0, L.retreat)) +
      row(btn('data-a', { type: 'recall', id: u.id }, L.recall) +
        (cost ? btn('data-a', { type: 'repair', id: u.id }, `${L.repair} · ${money(cost, c.lang)}`, c.sup >= cost) : '') +
        btn('data-a', { type: 'sell', id: u.id }, `${L.sell} +${money(value, c.lang)}`, true, 'sell'));
  }
  return [html, actions];
}