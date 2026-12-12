// The base: recruiting, weapons, motor pool and the unit info box. Builds HTML only;
// buttons carry the server action (data-a) or the placement selection (data-s) as JSON.
import { RETREAT_BOOST, statsOf, UNITS, WEAPONS } from './sim.js';

export const TEXT = {
  de: {
    uni: 'Infanterie', bld: 'Fuhrpark', supply: 'Budget', next: (r, i) => `Runde ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Runde 1: Soldaten anwerben, bewaffnen und aufs Feld schicken, dann „Bereit“.',
    money: 'Nicht genug Geld.', full: 'Maximale Anzahl erreicht.', crew: 'Für die Besatzung fehlen unbewaffnete Soldaten im Hof.', late: 'Der Kampf ist schon vorbei.', speed: 'Tempo', rspeed: 'Tempo Rückzug', pull: 'Rückzug', evac: 'Evakuieren', unarmed: 'Unbewaffnete Soldaten bleiben im Hof.', noRecruit: 'Kein passender Soldat im Hof.',
    recruit: 'Rekrutierung', soldier: 'Soldat', armoury: 'Waffenkammer', yard: 'Hof der Basis', noGun: 'Unbewaffnet', deploy: 'Aufs Feld', squad: '5er-Trupp', dismiss: '1 entlassen', sellOne: '1 verkaufen',
    buy: 'Kaufen', pool: 'In der Basis', empty: 'Noch nichts gekauft.', man: 'Besetzen', unman: 'Aussteigen', repair: 'Reparieren', repairAll: 'Alles reparieren', retreat: 'Rückzug ab', retreatAll: 'Rückzug für alle ab', off: 'Aus', recall: 'Zurück in die Basis',
    weapon: 'Waffe', crewL: 'Besatzung', range: 'Reichweite', armorL: 'Panzerung', armored: 'gepanzert',
    help: 'Basis: Im Reiter „Infanterie“ Soldaten anwerben und bewaffnen, im „Fuhrpark“ Geräte kaufen und besetzen (Panzer 3, Hubschrauber 2, Flugabwehr 2, Artillerie 3, MG-Nest 2). Besatzungen sind unbewaffnet. Im Kampf kannst du eine angeklickte Einheit zurückziehen (mit Fahrzeug) oder evakuieren (Fahrzeug bleibt zurück). Dann „Aufs Feld“ wählen und in deine blaue Hälfte klicken. Eine Einheit anklicken zeigt Werte, Rückzug, Reparatur und Verkauf. Unter 10 % HP brennt ein Fahrzeug und die Besatzung steigt aus. Wer die Basis erreicht, ist sicher. Schäden bleiben, bis du reparierst. Strg+Z / Strg+Y = rückgängig / wiederherstellen.<br>Kamera: rechte Maustaste waagerecht ziehen oder Q/E = Hologramm drehen.',
    u: { sol: ['Soldat', 'Braucht eine Waffe oder besetzt ein Gerät'], kol: ['Kampfpanzer', '3 Mann · gepanzert, nur Boden'], mor: ['Artillerie', '3 Mann · sehr weit, Flächenschaden'], dro: ['Hubschrauber', '2 Mann · fliegt, schnell'], flak: ['Flugabwehr', '2 Mann · nur Luftziele, gepanzert'], mg: ['MG-Nest', '2 Mann · gegen Infanterie, schwach gegen Panzerung'] },
  },
  en: {
    uni: 'Infantry', bld: 'Motor pool', supply: 'Budget', next: (r, i) => `Round ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Round 1: recruit soldiers, arm them and send them out, then click “Ready”.',
    money: 'Not enough money.', full: 'Limit reached.', crew: 'Not enough unarmed soldiers in the yard for the crew.', late: 'The battle is already over.', speed: 'Speed', rspeed: 'Retreat speed', pull: 'Retreat', evac: 'Evacuate', unarmed: 'Unarmed soldiers stay in the yard.', noRecruit: 'No suitable soldier in the yard.',
    recruit: 'Recruiting', soldier: 'Soldier', armoury: 'Armoury', yard: 'Base yard', noGun: 'Unarmed', deploy: 'Deploy', squad: 'Squad of 5', dismiss: 'Dismiss 1', sellOne: 'Sell 1',
    buy: 'Buy', pool: 'In the base', empty: 'Nothing bought yet.', man: 'Man', unman: 'Disembark', repair: 'Repair', repairAll: 'Repair all', retreat: 'Retreat at', retreatAll: 'All retreat at', off: 'Off', recall: 'Back to base',
    weapon: 'Weapon', crewL: 'Crew', range: 'Range', armorL: 'Armor', armored: 'armored',
    help: 'Base: recruit and arm soldiers in the “Infantry” tab, buy and crew machines in the “Motor pool” (tank 3, helicopter 2, anti-air 2, artillery 3, MG nest 2). Crews are unarmed. During battle, click a unit to retreat it (with its machine) or evacuate it (the machine is left behind). Choose “Deploy” and click in your blue half. Click a unit for stats, retreat, repair and selling. Below 10 % HP a vehicle burns and its crew gets out. Whoever reaches the base is safe. Damage stays until you repair it. Ctrl+Z / Ctrl+Y = undo / redo.<br>Camera: drag sideways with the right button or Q/E = turn the hologram.',
    u: { sol: ['Soldier', 'Needs a weapon or crews a machine'], kol: ['Battle tank', 'Crew 3 · armored, ground only'], mor: ['Artillery', 'Crew 3 · very long range, area damage'], dro: ['Helicopter', 'Crew 2 · flies, fast'], flak: ['Anti-air gun', 'Crew 2 · air only, armored'], mg: ['MG nest', 'Crew 2 · against infantry, weak against armor'] },
  },
  zh: {
    uni: '步兵', bld: '车场', supply: '预算', next: (r, i) => `第 ${r} 回合：+${i}。`, bSup: (i) => `+${i}`,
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

/** The "Infantry" tab: recruiting, armoury and yard. c = { L, lang, base, field, sup, dep, sel } */
export function infantryTab(c) {
  const { L, base, dep, sup } = c;
  const yard = base.filter((u) => u.t === 'sol' && u.at === 'base');
  const unarmed = yard.filter((u) => !u.w);
  let h = `<div class="ph">${L.recruit}</div>`;
  h += row([1, 5, 10].map((n) => btn('data-a', { type: 'recruit', n }, `${n}× ${L.soldier} · ${money(n * UNITS.sol.c, c.lang)}`, dep && sup >= n * UNITS.sol.c)).join(''));
  h += `<div class="ph">${L.armoury}</div>`;
  h += row(Object.keys(WEAPONS).flatMap((w) => [1, 5].map((n) => {
    const k = Math.min(n, Math.max(1, unarmed.length));
    return btn('data-a', { type: 'arm', w, n: k }, `${GUN[w]} ×${n} · ${money(n * WEAPONS[w].c, c.lang)}`, dep && unarmed.length >= n && sup >= n * WEAPONS[w].c);
  })).join(''));
  h += `<div class="ph">${L.yard}</div>`;
  h += row(`<b>${L.noGun}: ${unarmed.length}</b>` + (unarmed.length ? btn('data-a', { type: 'sell', id: unarmed[0].id }, L.sellOne, dep) : ''));
  for (const w of Object.keys(WEAPONS)) {
    const men = yard.filter((u) => u.w === w);
    const pick = (n) => ({ key: `${w}x${n}`, t: 'sol', w, n });
    h += row(`<b>${GUN[w]}: ${men.length}</b>` +
      btn('data-s', pick(1), L.deploy, dep && men.length > 0, c.sel?.key === `${w}x1` ? 'sel' : '') +
      btn('data-s', pick(5), L.squad, dep && men.length > 1, c.sel?.key === `${w}x5` ? 'sel' : '') +
      (men.length ? btn('data-a', { type: 'sell', id: men[0].id }, L.sellOne, dep) : ''));
  }
  const all = [...base, ...c.field];
  h += row(retreatRow(c, null, null, L.retreatAll));
  const cost = repairCost(all);
  if (cost) h += row(btn('data-a', { type: 'repair', id: null }, `${L.repairAll} · ${money(cost, c.lang)}`, dep && sup >= cost));
  return h;
}

/** The "Motor pool" tab: buying, crewing and deploying machines. */
export function fleetTab(c) {
  const { L, base, dep, sup } = c;
  let shop = `<div class="ph">${L.buy}</div>`;
  shop += Object.keys(UNITS).filter((t) => t !== 'sol').map((t) =>
    card(btn('data-a', { type: 'buy', t }, priced(L.u[t][0], money(UNITS[t].c, c.lang)), dep && sup >= UNITS[t].c), L.u[t][1])).join('');
  // Own machines first, so their buttons are visible without scrolling.
  let h = `<div class="ph">${L.pool}</div>`;
  const pool = base.filter((u) => u.t !== 'sol');
  if (!pool.length) return shop + h + row(`<span>${L.empty}</span>`);
  const freeMen = base.filter((u) => u.t === 'sol' && u.at === 'base' && !u.w).length;
  for (const v of pool) {
    const crew = base.filter((u) => u.at === 'crew' && u.veh === v.id);
    const size = UNITS[v.t].crew;
    const cost = repairCost([v, ...crew]);
    h += `<div class="veh">` +
      row(`<b>${L.u[v.t][0]}</b><span>${Math.round(v.hp * 100)} % · ${L.crewL} ${crew.length}/${size}</span>`) +
      row(btn('data-s', { key: `v${v.id}`, t: v.t, id: v.id }, L.deploy, dep && crew.length >= size, c.sel?.id === v.id ? 'sel' : '') +
        (crew.length < size ? btn('data-a', { type: 'man', id: v.id }, L.man, dep && freeMen >= size - crew.length) : btn('data-a', { type: 'unman', id: v.id }, L.unman, dep)) +
        (cost ? btn('data-a', { type: 'repair', id: v.id }, `${L.repair} · ${money(cost, c.lang)}`, dep && sup >= cost) : '') +
        btn('data-a', { type: 'sell', id: v.id }, `${L.sell} +${money(Math.round(v.hp * UNITS[v.t].c), c.lang)}`, dep)) +
      row(retreatRow(c, v.id, v.ret, L.retreat)) + `</div>`;
  }
  return h + shop;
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
  if (u.t === 'sol') rows.push([L.weapon, u.w ? GUN[u.w] : L.noGun]);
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
    const value = Math.round((u.hp ?? 1) * UNITS[u.t].c) + (u.w ? WEAPONS[u.w].c : 0);
    actions = row(retreatRow(c, u.id, u.ret || 0, L.retreat)) +
      row(btn('data-a', { type: 'recall', id: u.id }, L.recall) +
        (cost ? btn('data-a', { type: 'repair', id: u.id }, `${L.repair} · ${money(cost, c.lang)}`, c.sup >= cost) : '') +
        btn('data-a', { type: 'sell', id: u.id }, `${L.sell} +${money(value, c.lang)}`, true, 'sell'));
  }
  return [html, actions];
}