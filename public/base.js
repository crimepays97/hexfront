// The base: recruiting, weapons, motor pool and the unit info box. Builds HTML only;
// buttons carry the server action (data-a) or the placement selection (data-s) as JSON.
import { kitOf, makeCost, MODS, parseKit, RETREAT_BOOST, statsOf, UNITS, WEAPONS } from './sim.js';

export const TEXT = {
  de: {
    uni: 'Infanterie', bld: 'Fuhrpark', fac: 'Gebäude', barracks: 'Kaserne', yardCount: 'Unbewaffnet im Hof', clickFactory: 'Klick auf die Fabrik in deiner Basis, um Waffen zu produzieren oder sie auszubauen.', capacity: 'Kapazität diese Runde', noStock: 'Nicht genug Waffen im Lager.', stockL: 'Lager', give: 'Ausgeben', buyW: 'kaufen', parked: 'Zum Platzieren auf dem Parkplatz anklicken', ready2: 'Besetzt', nameL: 'Rufname', rename: 'Umbenennen', disarm: 'Waffe abgeben', noWeapons: 'Keine Waffen im Lager.', placeHint: 'Klick in deine Hälfte, um zu platzieren.', factory: 'Waffenfabrik', build: 'Bauen', grow: 'Ausbauen', level: 'Stufe', modsL: 'Upgrades für die Produktion', produce: 'Produzieren', perRound: 'Waffen je Runde', factoryNote: 'Produziert Waffen für einen Bruchteil des Ladenpreises. Ausbau erhöht die Menge.', mod: { scope: ['Zielfernrohr', 'Reichweite +25 %, genauer'], rapid: ['Schnellfeuer', 'schießt ein Drittel öfter'], ap: ['Panzerbrechend', '50 % statt 10 % Schaden an Panzerung'] }, supply: 'Budget', next: (r, i) => `Runde ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Runde 1: Soldaten anwerben, bewaffnen und aufs Feld schicken, dann „Bereit“.',
    money: 'Nicht genug Geld.', full: 'Maximale Anzahl erreicht.', crew: 'Für die Besatzung fehlen unbewaffnete Soldaten im Hof.', late: 'Der Kampf ist schon vorbei.', speed: 'Tempo', rspeed: 'Tempo Rückzug', pull: 'Rückzug', evac: 'Evakuieren', unarmed: 'Unbewaffnete Soldaten bleiben im Hof.', noRecruit: 'Kein passender Soldat im Hof.',
    recruit: 'Rekrutierung', soldier: 'Soldat', armoury: 'Waffenkammer', yard: 'Hof der Basis', noGun: 'Unbewaffnet', deploy: 'Aufs Feld', squad: '5er-Trupp', dismiss: '1 entlassen', sellOne: '1 verkaufen',
    buy: 'Kaufen', pool: 'In der Basis', empty: 'Noch nichts gekauft.', man: 'Besetzen', unman: 'Aussteigen', repair: 'Reparieren', repairAll: 'Alles reparieren', retreat: 'Rückzug ab', retreatAll: 'Rückzug für alle ab', off: 'Aus', recall: 'Zurück in die Basis',
    weapon: 'Waffe', crewL: 'Besatzung', range: 'Reichweite', armorL: 'Panzerung', armored: 'gepanzert',
    help: 'Basis: Unter „Rekrutieren“ Soldaten und Arbeiter anwerben, unter „Waffen“ bewaffnen, im „Fuhrpark“ Geräte kaufen; nötig sind genug unbewaffnete Soldaten, die sofort einsteigen (Panzer 3, Hubschrauber 2, Flugabwehr 2, Artillerie 3, MG-Nest 2, Minigun-Panzer 2). Ein Luftschlag wird in der Kaserne gekauft und in der gegnerischen Hälfte gesetzt. Besatzungen sind unbewaffnet. Im Kampf kannst du eine angeklickte Einheit zurückziehen (mit Fahrzeug) oder evakuieren (das Gerät bleibt stehen und kann in der nächsten Runde neu besetzt werden, wenn es nicht zerstört wird; das MG-Nest kann nur evakuiert werden). Wer bewaffnet oder ein Gerät besetzt, hat die Einheit gleich am Mauszeiger: in deine blaue Hälfte klicken. Soldaten im Hof und Geräte auf dem Parkplatz kannst du anklicken, benennen, ausrüsten und platzieren. Unter 10 % HP brennt ein Fahrzeug und die Besatzung steigt aus. Wer die Basis erreicht, ist sicher. Schäden bleiben, bis du reparierst. Strg+Z / Strg+Y = rückgängig / wiederherstellen.<br>Kamera: rechte Maustaste waagerecht ziehen oder Q/E = Hologramm drehen.',
    u: { sol: ['Soldat', 'Braucht eine Waffe oder besetzt ein Gerät'], kol: ['Kampfpanzer', '3 Mann · gepanzert, nur Boden'], mor: ['Artillerie', '3 Mann · sehr weit, Flächenschaden'], dro: ['Hubschrauber', '2 Mann · fliegt, schnell'], flak: ['Flugabwehr', '2 Mann · nur Luftziele, gepanzert'], mg: ['MG-Nest', '2 Mann · gegen Infanterie, schwach gegen Panzerung'] },
  },
  en: {
    uni: 'Infantry', bld: 'Motor pool', fac: 'Buildings', barracks: 'Barracks', yardCount: 'Unarmed in the yard', clickFactory: 'Click the factory in your base to produce weapons or expand it.', capacity: 'Capacity this round', noStock: 'Not enough weapons in stock.', stockL: 'Stock', give: 'Issue', buyW: 'buy', parked: 'Click it in the parking area to place it', ready2: 'Crewed', nameL: 'Call sign', rename: 'Rename', disarm: 'Hand in weapon', noWeapons: 'No weapons in stock.', placeHint: 'Click in your half to place.', factory: 'Weapons factory', build: 'Build', grow: 'Expand', level: 'Level', modsL: 'Upgrades for production', produce: 'Produce', perRound: 'weapons per round', factoryNote: 'Builds weapons for a fraction of the shop price. Expanding raises the output.', mod: { scope: ['Scope', 'range +25 %, more accurate'], rapid: ['Rapid fire', 'fires a third more often'], ap: ['Armor piercing', '50 % instead of 10 % damage to armor'] }, supply: 'Budget', next: (r, i) => `Round ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Round 1: recruit soldiers, arm them and send them out, then click “Ready”.',
    money: 'Not enough money.', full: 'Limit reached.', crew: 'Not enough unarmed soldiers in the yard for the crew.', late: 'The battle is already over.', speed: 'Speed', rspeed: 'Retreat speed', pull: 'Retreat', evac: 'Evacuate', unarmed: 'Unarmed soldiers stay in the yard.', noRecruit: 'No suitable soldier in the yard.',
    recruit: 'Recruiting', soldier: 'Soldier', armoury: 'Armoury', yard: 'Base yard', noGun: 'Unarmed', deploy: 'Deploy', squad: 'Squad of 5', dismiss: 'Dismiss 1', sellOne: 'Sell 1',
    buy: 'Buy', pool: 'In the base', empty: 'Nothing bought yet.', man: 'Man', unman: 'Disembark', repair: 'Repair', repairAll: 'Repair all', retreat: 'Retreat at', retreatAll: 'All retreat at', off: 'Off', recall: 'Back to base',
    weapon: 'Weapon', crewL: 'Crew', range: 'Range', armorL: 'Armor', armored: 'armored',
    help: 'Base: recruit soldiers and workers under “Recruit”, arm them under “Armoury”, buy machines in the “Motor pool” (you need enough unarmed soldiers, they board at once) (tank 3, helicopter 2, anti-air 2, artillery 3, MG nest 2, minigun tank 2). An air strike is bought at the barracks and aimed at the enemy half. Crews are unarmed. During battle, click a unit to retreat it (with its machine) or evacuate it (the machine stays where it is and can be crewed again next round unless destroyed; the MG nest can only be evacuated). Arming soldiers or crewing a machine puts the unit on your cursor: click in your blue half. Click soldiers in the yard and machines in the parking area to name, equip and place them. Below 10 % HP a vehicle burns and its crew gets out. Whoever reaches the base is safe. Damage stays until you repair it. Ctrl+Z / Ctrl+Y = undo / redo.<br>Camera: drag sideways with the right button or Q/E = turn the hologram.',
    u: { sol: ['Soldier', 'Needs a weapon or crews a machine'], kol: ['Battle tank', 'Crew 3 · armored, ground only'], mor: ['Artillery', 'Crew 3 · very long range, area damage'], dro: ['Helicopter', 'Crew 2 · flies, fast'], flak: ['Anti-air gun', 'Crew 2 · air only, armored'], mg: ['MG nest', 'Crew 2 · against infantry, weak against armor'] },
  },
  zh: {
    uni: '步兵', bld: '车场', fac: '建筑', barracks: '兵营', yardCount: '院中无武器士兵', clickFactory: '点击基地中的兵工厂即可生产武器或扩建。', capacity: '本回合产能', noStock: '库存武器不足。', stockL: '库存', give: '发放', buyW: '购买', parked: '在停车场点击它即可部署', ready2: '已配员', nameL: '代号', rename: '改名', disarm: '交还武器', noWeapons: '库存中没有武器。', placeHint: '点击你的半场即可部署。', factory: '兵工厂', build: '建造', grow: '扩建', level: '等级', modsL: '生产升级', produce: '生产', perRound: '件武器/回合', factoryNote: '以远低于商店的价格生产武器。扩建可提高产量。', mod: { scope: ['瞄准镜', '射程+25%，更精准'], rapid: ['速射', '射击频率提高三分之一'], ap: ['穿甲弹', '对装甲伤害由10%提高到50%'] }, supply: '预算', next: (r, i) => `第 ${r} 回合：+${i}。`, bSup: (i) => `+${i}`,
    start: '第 1 回合：招募士兵、发放武器并派上战场，然后点击“准备”。',
    money: '资金不足。', full: '数量已达上限。', crew: '院子里没有足够的无武器士兵。', late: '战斗已经结束。', speed: '速度', rspeed: '撤退速度', pull: '撤退', evac: '弃车', unarmed: '没有武器的士兵留在院子里。', noRecruit: '院子里没有合适的士兵。',
    recruit: '招募', soldier: '士兵', armoury: '军械库', yard: '基地院子', noGun: '无武器', deploy: '部署', squad: '5人小队', dismiss: '遣散1人', sellOne: '出售1人',
    buy: '购买', pool: '基地内', empty: '尚未购买。', man: '登车', unman: '下车', repair: '修理', repairAll: '全部修理', retreat: '撤退阈值', retreatAll: '全体撤退阈值', off: '关', recall: '返回基地',
    weapon: '武器', crewL: '乘员', range: '射程', armorL: '装甲', armored: '有装甲',
    help: '基地：在“招募”页招募士兵和工人，在“军械库”页武装士兵，在“车场”购买装备（需要足够的无武器士兵，他们立即登车）（坦克3、直升机2、防空炮2、火炮3、机枪阵地2）。乘员没有武器。战斗中点击单位可让其撤退（连同车辆）或弃车（车辆留在原地，若未被摧毁，下回合可重新配员；机枪阵地只能弃置）。发放武器或配备乘员后，单位会直接跟随鼠标：点击你的蓝色半场即可部署。点击院子里的士兵和停车场的装备可以命名、装备和部署。生命低于10%的车辆会起火，乘员下车。到达基地即安全。损伤需付费修理。Ctrl+Z / Ctrl+Y = 撤销 / 重做。<br>镜头：按住右键左右拖动或 Q/E 旋转全息图。',
    u: { sol: ['士兵', '需要武器或担任乘员'], kol: ['主战坦克', '3人 · 有装甲，只打地面'], mor: ['火炮', '3人 · 射程极远，范围伤害'], dro: ['直升机', '2人 · 飞行，速度快'], flak: ['防空炮', '2人 · 只打空中，有装甲'], mg: ['机枪阵地', '2人 · 克制步兵，打装甲很弱'] },
  },
};

// Economy, armoury and tactics (added to the texts above).
const MORE = {
  de: {
    uni: 'Rekrutieren', arm: 'Waffen', sg: 'Schrotflinte', mini: ['Minigun-Panzer', '2 Mann · schnell, gegen Infanterie und leichte Fahrzeuge'],
    workers: 'Arbeiter', worker: 'Arbeiter', perWorker: (p) => `Jeder Arbeiter bringt ${p} je Runde.`, nextIncome: 'Nächste Einnahmen',
    armAll: 'Alle bewaffnen', upkeep: (c) => `Betriebskosten ${c} je Runde.`,
    powerups: 'Powerups', strike: 'Luftschlag', strikeNote: 'Schlägt kurz nach Kampfbeginn im gewählten Bereich beim Gegner ein. Verheerend gegen Ungepanzertes.',
    target: 'Ziel wählen', retarget: 'Ziel ändern', aimed: 'Ziel steht: Schlag beim nächsten Kampf.', aim: 'Klick in die gegnerische Hälfte, um das Ziel zu setzen.', enemyHalf: 'Das Ziel muss in der gegnerischen Hälfte liegen.',
    eco: 'Wirtschaftsgebäude', ecoNote: 'Forschung in Geld, Produktion und Taktik.', clickEco: 'Klick auf das Wirtschaftsgebäude in deiner Basis.', soon: 'Platzhalter: noch ohne Wirkung.',
    trees: [['Geld', ['Kriegsanleihen|+10 % Einnahmen', 'Ölförderung|Arbeiter bringen mehr', 'Schwarzmarkt|Verkaufen bringt mehr']], ['Produktion', ['Fließband|+50 % Fabrikkapazität', 'Sparfertigung|halbe Betriebskosten', 'Panzerwerk|Fahrzeuge günstiger']], ['Taktik', ['Aufklärung|gegnerische Basis sehen', 'Sanitäter|Soldaten heilen nach dem Kampf', 'Doppelschlag|zweiter Luftschlag']]],
  },
  en: {
    uni: 'Recruit', arm: 'Armoury', sg: 'Shotgun', mini: ['Minigun tank', 'Crew 2 · fast, against infantry and light vehicles'],
    workers: 'Workers', worker: 'Worker', perWorker: (p) => `Each worker earns ${p} per round.`, nextIncome: 'Next income',
    armAll: 'Arm everyone', upkeep: (c) => `Running costs ${c} per round.`,
    powerups: 'Power-ups', strike: 'Air strike', strikeNote: 'Hits the chosen area on the enemy side shortly after the battle starts. Devastating against unarmored targets.',
    target: 'Choose target', retarget: 'Change target', aimed: 'Target set: strikes in the next battle.', aim: 'Click in the enemy half to set the target.', enemyHalf: 'The target must be in the enemy half.',
    eco: 'Economy building', ecoNote: 'Research in money, production and tactics.', clickEco: 'Click the economy building in your base.', soon: 'Placeholder: no effect yet.',
    trees: [['Money', ['War bonds|+10 % income', 'Oil wells|workers earn more', 'Black market|selling pays more']], ['Production', ['Assembly line|+50 % factory capacity', 'Lean plant|half running costs', 'Tank works|cheaper vehicles']], ['Tactics', ['Recon|see the enemy base', 'Medics|soldiers heal after battle', 'Double tap|a second air strike']]],
  },
  zh: {
    uni: '招募', arm: '军械库', sg: '霰弹枪', mini: ['机炮坦克', '2人 · 速度快，克制步兵和轻型车辆'],
    workers: '工人', worker: '工人', perWorker: (p) => `每名工人每回合赚取 ${p}。`, nextIncome: '下回合收入',
    armAll: '全员武装', upkeep: (c) => `每回合运营费 ${c}。`,
    powerups: '强化道具', strike: '空袭', strikeNote: '开战后不久打击敌方半场的指定区域。对无装甲目标威力极大。',
    target: '选择目标', retarget: '更改目标', aimed: '目标已定：下一场战斗打击。', aim: '点击敌方半场设定目标。', enemyHalf: '目标必须在敌方半场。',
    eco: '经济大楼', ecoNote: '研究资金、生产和战术。', clickEco: '点击基地中的经济大楼。', soon: '占位内容：暂无效果。',
    trees: [['资金', ['战争债券|收入+10%', '油井|工人收入更高', '黑市|出售价格更高']], ['生产', ['流水线|兵工厂产能+50%', '精益生产|运营费减半', '坦克厂|车辆更便宜']], ['战术', ['侦察|查看敌方基地', '军医|战后治疗士兵', '双重打击|第二次空袭']]],
  },
};
MORE.de.abandonedL = 'Verlassen';
TEXT.de.bonus = (v) => `Siegbonus +${v}`;
TEXT.de.bonusSub = (n) => `20 % vom Wert der gegnerischen Verluste (${n} ${n === 1 ? 'Einheit' : 'Einheiten'})`;
TEXT.en.bonus = (v) => `Victory bonus +${v}`;
TEXT.en.bonusSub = (n) => `20 % of the value of the enemy's losses (${n} ${n === 1 ? 'unit' : 'units'})`;
TEXT.zh.bonus = (v) => `胜利奖励 +${v}`;
TEXT.zh.bonusSub = (n) => `敌方损失价值的20%（${n}个单位）`;
TEXT.de.needMen = (n) => `braucht ${n} unbewaffnete Soldaten`;
TEXT.en.needMen = (n) => `needs ${n} unarmed soldiers`;
TEXT.zh.needMen = (n) => `需要 ${n} 名无武器士兵`;
MORE.en.abandonedL = 'Abandoned';
MORE.zh.abandonedL = '已弃置';
for (const l of Object.keys(TEXT)) {
  const { mini, ...rest } = MORE[l];
  Object.assign(TEXT[l], rest);
  TEXT[l].u.mini = mini;
}

const GUN = { ak: 'AK-47', m16: 'M-16' };
// must match src/game/rules.ts (the server decides; these only label the buttons)
const FACTORY = { cost: 1_500_000, upgrade: 750_000, max: 3, capacity: (level) => 30 * level, upkeep: 25_000 };
const WORKER = { cost: 100_000, pay: 50_000, max: 50 };
const ECO_COST = 500_000;
const STRIKE_COST = 1_500_000;
const nameOfGun = (L, base) => GUN[base] || L[base];
const gunName = (L, kit) => {
  const { base, mods } = parseKit(kit);
  return [nameOfGun(L, base), ...mods.map((m) => L.mod[m][0])].join(' + ');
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
Object.assign(TEXT.de, { catSold: 'Soldaten', catAll: 'Alle', catBuy: 'Kaufen', catStock: 'Lager', catYard: 'Hof', allL: 'Alle Einheiten', noStock: 'Nichts im Lager.', noneYard: 'Nichts im Hof.', pageL: 'Mehr', facNone: 'Noch keine Fabrik.', fieldS: 'Feld', squadS: '5er', sellS: 'Verk.', ecoNone: 'Noch kein Wirtschaftsgebäude.', haveL: 'Lager' });
Object.assign(TEXT.en, { catSold: 'Soldiers', catAll: 'All', catBuy: 'Buy', catStock: 'Stock', catYard: 'Yard', allL: 'All units', noStock: 'Nothing in stock.', noneYard: 'Nothing in the yard.', pageL: 'More', facNone: 'No factory yet.', fieldS: 'Field', squadS: 'x5', sellS: 'Sell', ecoNone: 'No economy building yet.', haveL: 'Stock' });
Object.assign(TEXT.zh, { catSold: '士兵', catAll: '全体', catBuy: '购买', catStock: '库存', catYard: '院子', allL: '全部单位', noStock: '库存为空。', noneYard: '院中无人。', pageL: '更多', facNone: '尚无兵工厂。', fieldS: '上场', squadS: '5人', sellS: '售', ecoNone: '尚无经济大楼。', haveL: '库存' });

/** Which category each tab shows. Reset to the default when another tab was shown in between. */
const DEFAULT_CAT = { uni: 'sol', arm: 'buy', bld: 'buy' };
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
const qty = (mk, ns, ok) => ns.map((n) => mk(n, ok(n))).join('');
/** A table line: name with price | buy buttons | a third cell (stock, yard ...). */
const tr = (nm, pr, buy, third) => `<div class="tr"><div class="nmc"><b>${nm}</b><small>${pr}</small></div><div class="ln">${buy}</div><div class="ln yd">${third}</div></div>`;
const withTitle = (html, t) => html.replace('<button ', `<button title="${attr(t)}" `);
const trHead = (a, b) => `<div class="tr th"><span></span><span class="ph">${a}</span><span class="ph">${b}</span></div>`;

/** The "Recruit" tab: soldiers, workers, and the all-units commands. c = { L, lang, base, field, sup, dep, workers, nextIncome } */
export function recruitTab(c) {
  enter('uni', c);
  const { L, base, dep, sup } = c;
  const unarmed = base.filter((u) => u.t === 'sol' && u.at === 'base' && !u.w);
  const items = [['sol', L.catSold], ['wrk', L.workers, c.workers || ''], ['all', L.catAll]];
  const cur = items.some(([id]) => id === CAT.uni) ? CAT.uni : 'sol';
  let pane = '';
  if (cur === 'sol') {
    pane = trHead(L.buy, L.noGun) +
      tr(L.soldier, money(UNITS.sol.c, c.lang), qty((n, ok) => btn('data-a', { type: 'recruit', n }, `${n}×`, ok), [1, 5, 10], (n) => dep && sup >= n * UNITS.sol.c),
        `<span class="cnt">${unarmed.length}</span>` + withTitle(btn('data-a', { type: 'sell', id: unarmed[0]?.id }, L.sellS, dep && unarmed.length > 0), L.sellOne));
  } else if (cur === 'wrk') {
    pane = trHead(L.buy, L.workers) +
      tr(L.worker, money(WORKER.cost, c.lang), qty((n, ok) => btn('data-a', { type: 'hire', n }, `${n}×`, ok), [1, 5], (n) => dep && sup >= n * WORKER.cost && c.workers + n <= WORKER.max),
        `<span class="cnt">${c.workers} / ${WORKER.max}</span>`) +
      `<div class="hint">${L.perWorker(money(WORKER.pay, c.lang))}</div><div class="hint">${L.nextIncome}: +${money(c.nextIncome || 0, c.lang)}</div>`;
  } else {
    const cost = repairCost([...base, ...c.field]);
    pane = `<div class="ph">${L.allL}</div>` + row(retreatRow(c, null, null, L.retreatAll)) +
      row(btn('data-a', { type: 'repair', id: null }, `${L.repairAll}${cost ? ` · ${money(cost, c.lang)}` : ''}`, dep && cost > 0 && sup >= cost));
  }
  return tab2('uni', items, cur, pane);
}

/** The "Armoury" tab: buying weapons, the stock, and the armed men in the yard. c = { L, lang, base, field, sup, dep, sel, stock } */
export function armouryTab(c) {
  enter('arm', c);
  const { L, base, dep, sup } = c;
  const yard = base.filter((u) => u.t === 'sol' && u.at === 'base');
  const unarmed = yard.filter((u) => !u.w);
  const stored = Object.entries(c.stock).filter(([, n]) => n > 0);
  const kits = [...new Set(yard.map((u) => u.w).filter(Boolean))];
  const items = [['buy', L.catBuy], ['stock', L.catStock, stored.reduce((s, [, n]) => s + n, 0) || ''], ['yard', L.catYard, yard.length || '']];
  const cur = items.some(([id]) => id === CAT.arm) ? CAT.arm : 'buy';
  let pane = '';
  if (cur === 'buy') {
    pane = trHead(L.buy, L.catStock) + Object.keys(WEAPONS).map((w) =>
      tr(nameOfGun(L, w), money(WEAPONS[w].c, c.lang), qty((n, ok) => btn('data-a', { type: 'weapons', w, n }, `${n}×`, ok), [1, 5], (n) => dep && sup >= n * WEAPONS[w].c),
        `<span class="cnt">${c.stock[w] || 0}</span>`)).join('');
  } else if (cur === 'stock') {
    pane = row(btn('data-a', { type: 'armAll' }, L.armAll, dep && stored.length > 0 && unarmed.length > 0) + `<span>${L.noGun}: ${unarmed.length}</span>`) +
      stored.map(([w, n]) => row(`<b>${gunName(L, w)}: ${n}</b>` + [1, 5].map((k) => btn('data-a', { type: 'arm', w, n: k }, `${L.give} ${k}`, dep && n >= k && unarmed.length >= k)).join(''))).join('');
    if (!stored.length) pane += `<div class="hint">${L.noStock}</div>`;
  } else {
    pane = row(`<b>${L.noGun}: ${unarmed.length}</b>` + withTitle(btn('data-a', { type: 'sell', id: unarmed[0]?.id }, L.sellS, dep && unarmed.length > 0), L.sellOne)) +
      kits.map((w) => {
        const men = yard.filter((u) => u.w === w);
        const pick = (n) => ({ key: `${w}x${n}`, t: 'sol', w, n });
        return row(`<b>${gunName(L, w)}: ${men.length}</b>` +
          btn('data-s', pick(1), L.deploy, dep && men.length > 0, c.sel?.key === `${w}x1` ? 'sel' : '') +
          btn('data-s', pick(5), L.squad, dep && men.length > 1, c.sel?.key === `${w}x5` ? 'sel' : '') +
          withTitle(btn('data-a', { type: 'sell', id: men[0]?.id }, L.sellS, dep && men.length > 0), L.sellOne));
      }).join('');
    if (!yard.length) pane += `<div class="hint">${L.noneYard}</div>`;
  }
  return tab2('arm', items, cur, pane);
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
  const freeMen = base.filter((u) => u.t === 'sol' && u.at === 'base' && !u.w).length;
  let pane;
  if (cur === 'buy') {
    pane = `<div class="hint">${L.yardCount}: ${freeMen}</div>` + Object.keys(UNITS).filter((t) => t !== 'sol').map((t) => li({ type: 'buy', t }, L.u[t][0], freeMen >= UNITS[t].crew ? L.u[t][1] : L.needMen(UNITS[t].crew), money(UNITS[t].c, c.lang), dep && sup >= UNITS[t].c && freeMen >= UNITS[t].crew)).join('');
  } else {
    const v = pool[idx];
    const crew = base.filter((u) => u.at === 'crew' && u.veh === v.id);
    const size = UNITS[v.t].crew;
    const cost = repairCost([v, ...crew]);
    pane = `<div class="info"><b>${L.u[v.t][0]}</b><span>${Math.round(v.hp * 100)} % · ${L.crewL} ${crew.length}/${size}</span></div>` +
      row(btn('data-s', { key: `v${v.id}`, t: v.t, id: v.id }, L.deploy, dep && crew.length >= size, c.sel?.id === v.id ? 'sel' : '') +
        (crew.length < size ? btn('data-a', { type: 'man', id: v.id }, L.man, dep && freeMen >= size - crew.length) : btn('data-a', { type: 'unman', id: v.id }, L.unman, dep)) +
        btn('data-a', { type: 'repair', id: v.id }, `${L.repair}${cost ? ` · ${money(cost, c.lang)}` : ''}`, dep && cost > 0 && sup >= cost)) +
      row(btn('data-a', { type: 'sell', id: v.id }, `${L.sell} +${money(Math.round(v.hp * UNITS[v.t].c), c.lang)}`, dep)) +
      (UNITS[v.t].immobile ? '' : row(retreatRow(c, v.id, v.ret, L.retreat)));
  }
  return tab2('bld', items, cur, pane, tail);
}

/** The "Buildings" tab only builds; a built factory is run by clicking on it. */
export function factoryTab(c) {
  enter('fac', c);
  const { L, dep, sup, factory: f } = c;
  const head = `<div class="info"><b>${L.factory}</b><span>${f ? `${L.level} ${f.level}` : L.facNone}</span></div>`;
  const fac = f ? `<div class="hint">${L.clickFactory}</div>`
    : `<div class="pane">${li({ type: 'factory' }, `${L.factory} ${L.build.toLowerCase()}`, '', money(FACTORY.cost, c.lang), dep && sup >= FACTORY.cost)}</div><div class="hint">${L.factoryNote} ${FACTORY.capacity(1)} ${L.perRound}. ${L.upkeep(money(FACTORY.upkeep, c.lang))}</div>`;
  const ehead = `<div class="info"><b>${L.eco}</b><span>${c.eco ? '' : L.ecoNone}</span></div>`;
  const eco = c.eco ? `<div class="hint">${L.clickEco}</div>`
    : `<div class="pane">${li({ type: 'eco' }, `${L.eco} ${L.build.toLowerCase()}`, '', money(ECO_COST, c.lang), dep && sup >= ECO_COST)}</div><div class="hint">${L.ecoNote}</div>`;
  return `<div class="solo">${head}${fac}${ehead}${eco}</div>`;
}

const TABS = { uni: recruitTab, arm: armouryTab, bld: fleetTab };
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

/** The menu over the barracks: recruiting soldiers and workers, and the air strike. */
export function barracksMenu(c) {
  const { L, dep, sup, strike } = c;
  const unarmed = c.base.filter((u) => u.t === 'sol' && u.at === 'base' && !u.w).length;
  const power = strike
    ? row(btn('data-t', 1, strike.x === undefined ? L.target : L.retarget, dep) + (strike.x === undefined ? '' : `<span>${L.aimed}</span>`))
    : row(btn('data-a', { type: 'strike' }, `${L.strike} · ${money(STRIKE_COST, c.lang)}`, dep && sup >= STRIKE_COST) + `<span>${L.strikeNote}</span>`);
  return `<div class="ph">${L.barracks} · ${L.recruit}</div>` +
    tr(L.soldier, money(UNITS.sol.c, c.lang), qty((n, ok) => btn('data-a', { type: 'recruit', n }, `${n}×`, ok), [1, 5, 10], (n) => dep && sup >= n * UNITS.sol.c), `<span class="cnt">${L.noGun}: ${unarmed}</span>`) +
    tr(L.worker, money(WORKER.cost, c.lang), qty((n, ok) => btn('data-a', { type: 'hire', n }, `${n}×`, ok), [1, 5], (n) => dep && sup >= n * WORKER.cost && c.workers + n <= WORKER.max), `<span class="cnt">${c.workers} / ${WORKER.max}</span>`) +
    row(`<span>${L.nextIncome}: +${money(c.nextIncome || 0, c.lang)}</span>`) +
    `<div class="ph">${L.powerups}</div>` + power;
}

/** The menu over the economy building: the skill trees (placeholders so far), three columns. */
export function ecoMenu(c) {
  const { L } = c;
  return `<div class="ph">${L.eco} · ${L.soon}</div><div class="eco3">` +
    L.trees.map(([title, skills]) => `<div class="col"><div class="ph">${title}</div>` +
      skills.map((s, i) => { const [name, note] = s.split('|'); return `<div class="sk"><b>${name} ${['I', 'II', 'III'][i]}</b><small>${note}</small></div>`; }).join('') + '</div>').join('') + '</div>';
}

/** The menu over the factory: production and expansion. c.mods = upgrades chosen for the next production. Compact: a head line, one row of upgrades, one row per weapon. */
export function factoryMenu(c) {
  const { L, dep, sup, factory: f } = c;
  if (!f) return '';
  const free = FACTORY.capacity(f.level) - f.made;
  const k = (v) => `${Math.round(v / 1000)}k`;
  let h = row(`<b>${L.factory} · ${L.level} ${f.level}</b>` +
    (f.level < FACTORY.max ? btn('data-a', { type: 'factory' }, `${L.grow} · ${money(FACTORY.upgrade, c.lang)}`, dep && sup >= FACTORY.upgrade) : ''));
  h += row(`<span>${L.capacity}: ${free} / ${FACTORY.capacity(f.level)} · ${L.upkeep(money(FACTORY.upkeep, c.lang))}</span>`);
  h += row(Object.keys(MODS).map((m) => withTitle(btn('data-m', m, `${L.mod[m][0]} +${k(MODS[m].c)}`, dep, c.mods.includes(m) ? 'sel' : ''), L.mod[m][1])).join(''));
  for (const base of Object.keys(WEAPONS)) {
    const w = kitOf(base, c.mods);
    const one = makeCost(w);
    h += `<div class="tr f2"><div class="nmc"><b>${gunName(L, w)}</b><small>${money(one, c.lang)} (${L.buy}: ${money(WEAPONS[base].c, c.lang)})</small></div><div class="ln">` +
      [1, 5, 10, 30].map((n) => btn('data-a', { type: 'produce', w, n }, `+${n}`, dep && free >= n && sup >= n * one)).join('') + '</div></div>';
  }
  return h;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => '&#' + ch.charCodeAt(0) + ';');

/** Buttons for a soldier in the yard or a machine in the parking area. */
function yardActions(c, u, o) {
  const { L, dep, sup, stock, base } = c;
  const cost = repairCost([u]);
  const value = Math.round((u.hp ?? 1) * UNITS[u.t].c);
  let h = row(`<input data-name="${u.id}" maxlength="16" placeholder="${L.nameL}" value="${esc(o.name || '')}">` + btn('data-n', u.id, L.rename, dep));
  if (u.t === 'sol') {
    const kits = Object.entries(stock).filter(([w, n]) => n > 0 && w !== u.w);
    h += row(kits.map(([w, n]) => btn('data-a', { type: 'arm', w, id: u.id }, `${gunName(L, w)} (${n})`, dep)).join('') || `<span>${L.noWeapons}</span>`);
    if (u.w) h += row(btn('data-a', { type: 'disarm', id: u.id }, L.disarm, dep) + `<span>${L.placeHint}</span>`);
  } else {
    const size = UNITS[u.t].crew;
    const have = u.crew.length;
    h += row(`<span>${L.crewL} ${have}/${size}</span>`);
    if (!UNITS[u.t].immobile) h += row(retreatRow(c, u.id, u.ret || 0, L.retreat));
    if (have >= size) h += row(`<span>${L.placeHint}</span>`);
  }
  return h + row((cost ? btn('data-a', { type: 'repair', id: u.id }, `${L.repair} · ${money(cost, c.lang)}`, dep && sup >= cost) : '') +
    btn('data-a', { type: 'sell', id: u.id }, `${L.sell} +${money(value, c.lang)}`, dep, 'sell'));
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
  const mh = o.battle ? u.mh : d.hp * f;
  const hp = o.battle ? u.hp : mh * (u.hp ?? 1);
  const rows = [[L.hp, `${num(Math.ceil(Math.max(0, hp)))} / ${num(Math.round(mh))}`]];
  if (u.t === 'sol') rows.push([L.weapon, u.w ? gunName(L, u.w) : L.noGun]);
  if (d.d) rows.push([L.atk, num(d.d * f)], [L.rate, `${num(1 / d.cd)} /s`], [L.range, num(d.r)]);
  if (d.sp) rows.push([L.splash, `${d.sp} (100 %) · ${d.spl} (${d.splF * 100} %)`]);
  if (u.empty) rows.unshift([L.crewL, L.abandonedL]);
  if (d.d) rows.push([L.tg, d.aa ? L.air : d.noAir ? L.ground : `${L.ground} + ${L.air}`]);
  if (d.armor) rows.push([L.armorL, L.armored]);
  const [speed, retreating] = speeds(d);
  if (!d.immobile) rows.push([L.speed, num(speed)], [L.rspeed, num(retreating)]);
  if (u.crew?.length) rows.push([L.crewL, num(u.crew.length)]);
  const html = `<b>${o.name ? `${esc(o.name)} · ` : ''}${L.u[u.t][0]}</b> <span>${L.lvl} ${o.lv}</span><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
  let actions = '';
  if (o.yard) {
    actions = yardActions(c, u, o);
  } else if (o.order) {
    const out = u.burn !== undefined || u.evac !== undefined;
    actions = u.empty ? '' : row((d.immobile ? '' : btn('data-a', { type: 'command', id: u.id, c: 'retreat' }, L.pull, !u.flee && !out)) +
      (u.t === 'sol' ? '' : btn('data-a', { type: 'command', id: u.id, c: 'evac' }, L.evac, !out, 'sell')));
  } else if (o.own && u.empty) {
    // left behind: fresh men get it going again, where it stands
    const size = UNITS[u.t].crew;
    const free = c.base.filter((s) => s.t === 'sol' && s.at === 'base' && !s.w).length;
    const cost = repairCost([u]);
    actions = row(btn('data-a', { type: 'man', id: u.id }, `${L.man} (${size})`, free >= size) +
      (cost ? btn('data-a', { type: 'repair', id: u.id }, `${L.repair} · ${money(cost, c.lang)}`, c.sup >= cost) : ''));
  } else if (o.own) {
    const cost = repairCost([u]);
    const value = Math.round((u.hp ?? 1) * UNITS[u.t].c);
    actions = (d.immobile ? '' : row(retreatRow(c, u.id, u.ret || 0, L.retreat))) +
      row(btn('data-a', { type: 'recall', id: u.id }, L.recall) +
        (cost ? btn('data-a', { type: 'repair', id: u.id }, `${L.repair} · ${money(cost, c.lang)}`, c.sup >= cost) : '') +
        btn('data-a', { type: 'sell', id: u.id }, `${L.sell} +${money(value, c.lang)}`, true, 'sell'));
  }
  return [html, actions];
}