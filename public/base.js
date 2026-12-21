// The base texts (TEXT) and the unit hologram content (unitInfo, yardActions). The four tablet tabs live in tab-*.js. Builds HTML only;
// buttons carry the server action (data-a) or the placement selection (data-s) as JSON.
import { icon } from './tablet-icons.js';
import { parseKit, REPAIR, RETREAT_BOOST, statsOf, UNITS } from './sim.js';

export const TEXT = {
  de: {
    uni: 'Infanterie', bld: 'Fuhrpark', fac: 'Gebäude', barracks: 'Kaserne', capacity: 'Kapazität diese Runde', noStock: 'Nicht genug Waffen im Lager.', give: 'Ausgeben', nameL: 'Rufname', rename: 'Umbenennen', disarm: 'Waffe abgeben', noWeapons: 'Keine Waffen im Lager.', placeHint: 'Klick in deine Hälfte, um zu platzieren.', factory: 'Fahrzeugfabrik', build: 'Bauen', grow: 'Ausbauen', level: 'Stufe', produce: 'Produzieren', mod: { scope: ['Zielfernrohr', 'Reichweite +25 %, genauer'], rapid: ['Schnellfeuer', 'schießt ein Drittel öfter'], ap: ['Panzerbrechend', 'ohne Wirkung'] }, supply: 'Budget', next: (r, i) => `Runde ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Runde 1: Soldaten anwerben, bewaffnen und aufs Feld schicken, dann „Bereit“.',
    money: 'Nicht genug Geld.', full: 'Maximale Anzahl erreicht.', crew: 'Für die Besatzung fehlen freie Rekruten im Hof.', late: 'Der Kampf ist schon vorbei.', speed: 'Tempo', rspeed: 'Tempo Rückzug', pull: 'Rückzug', evac: 'Evakuieren', unarmed: 'Unbewaffnete Soldaten bleiben im Hof.', noRecruit: 'Kein freier Rekrut im Hof.',
    recruit: 'Rekrutierung', soldier: 'Soldat', yard: 'Hof der Basis', noGun: 'Unbewaffnet', deploy: 'Aufs Feld', 
    buy: 'Kaufen', pool: 'In der Basis', empty: 'Noch nichts gekauft.', man: 'Bemannen', repair: 'Reparieren', retreat: 'Rückzug ab', off: 'Aus', recall: 'Zurück in die Basis',
    weapon: 'Waffe', crewL: 'Besatzung', range: 'Reichweite', armorL: 'Panzerung', armored: 'gepanzert',
    help: 'Basis: Drei Reiter. KAUFEN: Rekruten, Waffen (ins Waffenlager), Fahrzeuge, Stellungen und den Luftschlag kaufen; die Besatzung eines Fahrzeugs kommt aus freien Rekruten, ohne Zukauf (Panzer 3, Cobra 2, Flugabwehr 2, Artillerie 3, MG-Nest 2, Panzerabwehr 2, Mosquito 2). AUSRÜSTEN: Waffen aus dem Lager an freie Rekruten ausgeben (→ Rekrut), Soldaten und Fahrzeuge bemannen, aufs Feld stellen oder verkaufen. Der Luftschlag wird unter KAUFEN gekauft und dort in der gegnerischen Hälfte gesetzt. WIRTSCHAFT: Arbeiter, Fabrik und Wirtschaftsgebäude. Ein Klick auf Kaserne, Fabrik oder Wirtschaftsgebäude im Feld springt in den passenden Reiter. Besatzungen sind unbewaffnet. Im Kampf kannst du eine angeklickte Einheit zurückziehen (mit Fahrzeug) oder evakuieren (das Gerät bleibt stehen und kann in der nächsten Runde neu besetzt werden, wenn es nicht zerstört wird; MG-Nest und Panzerabwehr können nur evakuiert werden). Im Kampf wählt ein Rahmen mehrere Einheiten, die du zusammen zurückziehst oder evakuierst. Wer bewaffnet oder ein Gerät besetzt, hat die Einheit gleich am Mauszeiger: in deine blaue Hälfte klicken (nicht in die Sperrzone vor der Mittellinie). Soldaten im Hof und Geräte auf dem Parkplatz kannst du anklicken, benennen, ausrüsten und platzieren. Unter 10 % HP brennt ein Fahrzeug und die Besatzung steigt aus. Wer die Basis erreicht, ist sicher. Schäden bleiben, bis du reparierst. Strg+Z / Strg+Y = rückgängig / wiederherstellen.<br>Aufstellen: Die Auswahl bleibt nach dem Platzieren am Zeiger (ein weiterer Klick kauft bei Bedarf nach), Rechtsklick beendet. Eine eigene Einheit auf dem Feld zweimal anklicken setzt sie um. Mit linker Maustaste einen Rahmen ziehen wählt mehrere Einheiten, die du nacheinander platzierst.<br>Kamera: rechte Maustaste ziehen oder Q/E = Hologramm drehen; Drehpunkt verschieben mit der mittleren Taste oder Shift+Ziehen.',
    u: { sol: ['Soldat', 'Braucht eine Waffe oder besetzt ein Gerät'], kol: ['Kampfpanzer', '3 Mann · gepanzert, nur Boden'], mas: ['Mastodon', '4 Mann · schwerster Panzer, nur Boden'], zar: ['Zar', '3 Mann · gepanzert, nur Boden'], vos: ['Vostok-7', '2 Mann · Kampfhubschrauber, Raketen und MG'], apc: ['Búfalo', '2 Mann · Schützenpanzer mit Dach-MG, Boden und Luft'], shm: ['Matador', '3 Mann · bestochener Kampfpanzer, nur Boden'], hal: ['Halcón', '2 Mann · bestochener Hubschrauber, MG gegen Boden und Luft'], tgr: ['Tigr', '2 Mann · MG, Boden und Luft'], hmr: ['HUM-R', '2 Mann · ferngesteuertes MG, Boden und Luft'], vol: ['K2-Volga', '3 Mann · Scud, nur Boden'], rpg: ['RPG-Schütze', 'Rakete · nur Boden'], bab: ['Babushka', '3 Mann · Raketenwerfer'], btr: ['BTR-97', '3 Mann · gepanzerter Truppentransporter'], lob: ['Lobster', '4 Mann · massiver Räumpanzer mit Flammenwerfer'], mor: ['Artillerie', '3 Mann · sehr weit, Flächenschaden'], dro: ['Cobra', '2 Mann · fliegt · MG-Salve gegen Infanterie, Raketen gegen Geräte'], mg: ['MG-Nest', '2 Mann · gegen Infanterie, schwach gegen Panzerung'], pak: ['Panzerabwehr', '2 Mann · steht fest, Panzerfäuste gegen Fahrzeuge, schwach gegen Infanterie'] },
  },
  en: {
    uni: 'Infantry', bld: 'Motor pool', fac: 'Buildings', barracks: 'Barracks', capacity: 'Capacity this round', noStock: 'Not enough weapons in stock.', give: 'Issue', nameL: 'Call sign', rename: 'Rename', disarm: 'Hand in weapon', noWeapons: 'No weapons in stock.', placeHint: 'Click in your half to place.', factory: 'Vehicle factory', build: 'Build', grow: 'Expand', level: 'Level', produce: 'Produce', mod: { scope: ['Scope', 'range +25 %, more accurate'], rapid: ['Rapid fire', 'fires a third more often'], ap: ['Armor piercing', 'no effect'] }, supply: 'Budget', next: (r, i) => `Round ${r}: +${i}.`, bSup: (i) => `+${i}`,
    start: 'Round 1: recruit soldiers, arm them and send them out, then click “Ready”.',
    money: 'Not enough money.', full: 'Limit reached.', crew: 'Not enough free recruits in the yard for the crew.', late: 'The battle is already over.', speed: 'Speed', rspeed: 'Retreat speed', pull: 'Retreat', evac: 'Evacuate', unarmed: 'Unarmed soldiers stay in the yard.', noRecruit: 'No free recruit in the yard.',
    recruit: 'Recruiting', soldier: 'Soldier', yard: 'Base yard', noGun: 'Unarmed', deploy: 'Deploy', 
    buy: 'Buy', pool: 'In the base', empty: 'Nothing bought yet.', man: 'Crew', repair: 'Repair', retreat: 'Retreat at', off: 'Off', recall: 'Back to base',
    weapon: 'Weapon', crewL: 'Crew', range: 'Range', armorL: 'Armor', armored: 'armored',
    help: 'Base: three tabs. BUY: buy recruits, weapons (into the armoury), vehicles, emplacements and the air strike; the crew of a vehicle comes from free recruits, with no extra purchase (tank 3, Cobra 2, anti-air 2, artillery 3, MG nest 2, anti-tank post 2, Mosquito 2). DEPLOY: issue weapons from the armoury to free recruits (→ recruit), crew vehicles, put soldiers and vehicles on the field or sell them. The air strike is bought under BUY and aimed there at the enemy half. ECONOMY: workers, factory and economy building. A click on the barracks, factory or economy building in the field jumps to the matching tab. Crews are unarmed. During battle, click a unit to retreat it (with its machine) or evacuate it (the machine stays where it is and can be crewed again next round unless destroyed; the MG nest and the anti-tank post can only be evacuated). In battle a frame selects several units to retreat or evacuate together. Arming soldiers or crewing a machine puts the unit on your cursor: click in your blue half (not in the no-go zone before the middle line). Click soldiers in the yard and machines in the parking area to name, equip and place them. Below 10 % HP a vehicle burns and its crew gets out. Whoever reaches the base is safe. Damage stays until you repair it. Ctrl+Z / Ctrl+Y = undo / redo.<br>Deploying: the selection stays on the cursor after you place it (another click buys one more if needed), right click ends. Click one of your units on the field twice to move it. Drag a frame with the left button to select several units and place them one after another.<br>Camera: drag with the right button or Q/E = turn the hologram; move the pivot with the middle button or Shift+drag.',
    u: { sol: ['Soldier', 'Needs a weapon or crews a machine'], kol: ['Battle tank', 'Crew 3 · armored, ground only'], mas: ['Mastodon', 'Crew 4 · the heaviest tank, ground only'], zar: ['Zar', 'Crew 3 · armored, ground only'], vos: ['Vostok-7', 'Crew 2 · gunship, rockets and machine gun'], apc: ['Búfalo', 'Crew 2 · APC with a roof machine gun, ground and air'], shm: ['Matador', 'Crew 3 · bribed battle tank, ground only'], hal: ['Halcón', 'Crew 2 · bribed helicopter, machine gun against ground and air'], tgr: ['Tigr', 'Crew 2 · MG, ground and air'], hmr: ['HUM-R', 'Crew 2 · remote MG, ground and air'], vol: ['K2-Volga', 'Crew 3 · Scud, ground only'], rpg: ['RPG trooper', 'Rocket · ground only'], bab: ['Babushka', 'Crew 3 · rocket launcher'], btr: ['BTR-97', 'Crew 3 · armoured personnel carrier'], lob: ['Lobster', 'Crew 4 · massive clearance tank with a flamethrower'], mor: ['Artillery', 'Crew 3 · very long range, area damage'], dro: ['Cobra', 'Crew 2 · flies · strafes infantry, rockets against machines'], mg: ['MG nest', 'Crew 2 · against infantry, weak against armor'], pak: ['Anti-tank post', 'Crew 2 · fixed, rockets against machines, weak against infantry'] },
  },
};

// Economy, armoury and tactics (added to the texts above).
const MORE = {
  de: {
    uni: 'Rekrutieren', arm: 'Waffen', sg: 'Schrotflinte', mini: ['Mosquito', '2 Mann · schnell, gegen Infanterie und leichte Fahrzeuge'],
    workers: 'Arbeiter', worker: 'Arbeiter', nextIncome: 'Nächste Einnahmen',
    armAll: 'Alle bewaffnen', upkeep: (c) => `Betriebskosten ${c} je Runde.`,
    strike: 'Luftschlag', strikeNote: 'Schlägt kurz nach Kampfbeginn im gewählten Bereich beim Gegner ein. Verheerend gegen Ungepanzertes.',
    target: 'Ziel wählen', aimed: 'Ziel steht: Schlag beim nächsten Kampf.', aim: 'Klick in die gegnerische Hälfte, um das Ziel zu setzen.', enemyHalf: 'Das Ziel muss in der gegnerischen Hälfte liegen.',
    eco: 'Wirtschaftsgebäude', soon: 'Platzhalter: noch ohne Wirkung.',
    trees: [['Geld', ['Kriegsanleihen|+10 % Einnahmen', 'Ölförderung|Arbeiter bringen mehr', 'Schwarzmarkt|Verkaufen bringt mehr']], ['Produktion', ['Fließband|+50 % Fabrikkapazität', 'Sparfertigung|halbe Betriebskosten', 'Panzerwerk|Fahrzeuge günstiger']], ['Taktik', ['Aufklärung|gegnerische Basis sehen', 'Sanitäter|Soldaten heilen nach dem Kampf', 'Doppelschlag|zweiter Luftschlag']]],
  },
  en: {
    uni: 'Recruit', arm: 'Armoury', sg: 'Shotgun', mini: ['Mosquito', 'Crew 2 · fast, against infantry and light vehicles'],
    workers: 'Workers', worker: 'Worker', nextIncome: 'Next income',
    armAll: 'Arm everyone', upkeep: (c) => `Running costs ${c} per round.`,
    strike: 'Air strike', strikeNote: 'Hits the chosen area on the enemy side shortly after the battle starts. Devastating against unarmored targets.',
    target: 'Choose target', aimed: 'Target set: strikes in the next battle.', aim: 'Click in the enemy half to set the target.', enemyHalf: 'The target must be in the enemy half.',
    eco: 'Economy building', soon: 'Placeholder: no effect yet.',
    trees: [['Money', ['War bonds|+10 % income', 'Oil wells|workers earn more', 'Black market|selling pays more']], ['Production', ['Assembly line|+50 % factory capacity', 'Lean plant|half running costs', 'Tank works|cheaper vehicles']], ['Tactics', ['Recon|see the enemy base', 'Medics|soldiers heal after battle', 'Double tap|a second air strike']]],
  },
};
MORE.de.abandonedL = 'Verlassen';
TEXT.de.placeS = 'Platzieren';
TEXT.de.recallS = 'Basis';
TEXT.en.recallS = 'Base';
TEXT.en.placeS = 'Place';
TEXT.de.needMen = (n) => `braucht ${n} unbewaffnete Soldaten`;
TEXT.en.needMen = (n) => `needs ${n} unarmed soldiers`;
MORE.en.abandonedL = 'Abandoned';
for (const l of Object.keys(TEXT)) {
  const { mini, ...rest } = MORE[l];
  Object.assign(TEXT[l], rest);
  TEXT[l].u.mini = mini;
}

const GUN = { ak: 'AK-47', pzf: 'Panzerfaust' };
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
const row = (inner) => `<div class="row">${inner}</div>`;

const retreatRow = (c, id, cur, label) =>
  `<span>${label}</span>` + [0, 0.25, 0.5, 0.75].map((at) => btn('data-a', { type: 'retreat', id, at }, at ? `${at * 100} %` : c.L.off, c.dep, cur === at ? 'sel' : '')).join('');

/** Money needed to repair the given units and their crews. */
export const repairCost = (units) =>
  units.reduce((sum, u) => sum + Math.round((1 - (u.hp ?? 1)) * UNITS[u.t || 'sol'].c * REPAIR) + (u.crew ? repairCost(u.crew) : 0), 0);

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => '&#' + ch.charCodeAt(0) + ';');

/** Icon + short text for a hologram button (the long form goes into the tooltip). */
const hb = (attr, data, ic, label, title, on = true, cls = '') =>
  `<button ${attr}='${JSON.stringify(data)}' class="${cls}" title="${esc(title || label)}" ${on ? '' : 'disabled'}>${icon(ic, { size: 13 })}${label ? `<span>${label}</span>` : ''}</button>`;

/** Crew as filled / empty soldier symbols, e.g. 2 of 3. */
const crewIcons = (have, size) =>
  `<span class="uh-crew" title="${have}/${size}">${Array.from({ length: size }, (_, i) => icon('soldier', { size: 15, cls: i < have ? 'on' : 'off' })).join('')}<em>${have}/${size}</em></span>`;

/** Buttons for a soldier in the yard or a machine in the parking area. */
function yardActions(c, u, o) {
  const { L, dep, sup } = c;
  const cost = repairCost([u]);
  const value = Math.round((u.hp ?? 1) * UNITS[u.t].c);
  const sellB = hb('data-a', { type: 'sell', id: u.id }, 'sell', `+${money(value, c.lang)}`, `${L.sell} +${money(value, c.lang)}`, dep, 'sell');
  const repB = cost ? hb('data-a', { type: 'repair', id: u.id }, 'wrench', money(cost, c.lang), `${L.repair} ${money(cost, c.lang)}`, dep && sup >= cost) : '';
  let h = row(`<input data-name="${u.id}" maxlength="16" placeholder="${L.nameL}" value="${esc(o.name || '')}">` + btn('data-n', u.id, icon('check', { size: 13 }), dep).replace('<button ', `<button title="${esc(L.rename)}" `));
  if (u.t === 'sol') {
    // Rekruten-Modell: no weapon swap here; "give back" the weapon, then hand one out from the armoury row in DEPLOY (one way to arm).
    h += row((u.w ? btn('data-a', { type: 'disarm', id: u.id }, L.disarm, dep) : '') + repB + sellB);
  } else {
    const size = UNITS[u.t].crew;
    const have = u.crew.length;
    // Manning a parked machine is the crew button in DEPLOY (one way to man); only an abandoned machine on the field is manned from its hologram.
    h += row(crewIcons(have, size) +
      // 'Aussteigen' (unman) is missing here on purpose: rules.ts has no such action (the Motor-pool button is dead too).
      hb('data-p', { id: u.id }, 'pin', L.placeS || L.deploy, L.placeHint, dep && have >= size));
    if (!UNITS[u.t].immobile) h += row(retreatRow(c, u.id, u.ret || 0, icon('retreat', { size: 13 })));
    h += row(repB + sellB);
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
  const num = (v) => v.toLocaleString(c.lang, { maximumFractionDigits: 2 });
  const mh = o.battle ? u.mh : d.hp;
  const hp = o.battle ? u.hp : mh * (u.hp ?? 1);
  const rows = [[L.hp, `${num(Math.ceil(Math.max(0, hp)))} / ${num(Math.round(mh))}`, 'heart']];
  if (u.t === 'sol') rows.push([L.weapon, u.w ? gunName(L, u.w) : L.noGun]);
  if (d.d) rows.push([L.atk, num(d.d), 'damage'], [L.rate, `${num(1 / d.cd)} /s`, 'rapid'], [L.range, num(d.r), 'range']);
  if (d.sp) rows.push([L.splash, `${d.sp} (100 %) · ${d.spl} (${d.splF * 100} %)`, 'area']);
  if (u.empty) rows.unshift([L.crewL, L.abandonedL, 'crew']);
  if (d.d) rows.push([L.tg, d.aa ? L.air : d.noAir ? L.ground : `${L.ground} + ${L.air}`, 'scope']);
  if (d.armor) rows.push([L.armorL, L.armored, 'armored']);
  const [speed, retreating] = speeds(d);
  if (!d.immobile) rows.push([L.speed, num(speed), 'speed'], [L.rspeed, num(retreating), 'retreat']);
  if (u.crew?.length) rows.push([L.crewL, num(u.crew.length), 'crew']);
  const html = `<b>${o.name ? `${esc(o.name)} · ` : ''}${L.u[u.t][0]}</b><table>${rows.map(([a, b, ic]) => `<tr title="${esc(a)}"><td>${ic ? icon(ic, { size: 13 }) : ''}<span class="lb">${a}</span></td><td>${b}</td></tr>`).join('')}</table>`;
  let actions = '';
  if (o.yard) {
    actions = yardActions(c, u, o);
  } else if (o.order) {
    const out = u.evac !== undefined;
    actions = u.empty ? '' : row((d.immobile ? '' : hb('data-a', { type: 'command', id: u.id, c: 'retreat' }, 'retreat', L.pull, L.pull, !u.flee && !out)) +
      (u.t === 'sol' ? '' : hb('data-a', { type: 'command', id: u.id, c: 'evac' }, 'back', L.evac, L.evac, !out, 'sell')));
  } else if (o.own && u.empty) {
    // left behind: fresh men get it going again, where it stands
    const size = UNITS[u.t].crew;
    const free = c.base.filter((s) => s.t === 'sol' && s.at === 'base' && !s.w).length;
    const cost = repairCost([u]);
    actions = row(hb('data-a', { type: 'man', id: u.id }, 'crew', `${L.man} (${size})`, `${L.man} (${size})`, free >= size) +
      (cost ? hb('data-a', { type: 'repair', id: u.id }, 'wrench', money(cost, c.lang), `${L.repair} ${money(cost, c.lang)}`, c.sup >= cost) : ''));
  } else if (o.own) {
    const cost = repairCost([u]);
    const value = Math.round((u.hp ?? 1) * UNITS[u.t].c);
    actions = (d.immobile ? '' : row(retreatRow(c, u.id, u.ret || 0, icon('retreat', { size: 13 })))) +
      row(hb('data-a', { type: 'recall', id: u.id }, 'back', L.recallS || L.recall, L.recall) +
        (cost ? hb('data-a', { type: 'repair', id: u.id }, 'wrench', money(cost, c.lang), `${L.repair} ${money(cost, c.lang)}`, c.sup >= cost) : '') +
        hb('data-a', { type: 'sell', id: u.id }, 'sell', `+${money(value, c.lang)}`, `${L.sell} +${money(value, c.lang)}`, true, 'sell'));
  }
  return [html, actions];
}