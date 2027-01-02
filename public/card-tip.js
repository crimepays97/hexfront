// card-tip.js - hologram pop above a card of the unit bar or the fortification bar: damage per shot, health, attack interval,
// and which targets it can hit. Pure data + HTML string, no DOM (game.js shows it). Numbers come straight from sim.js.
import { SPW } from './spawn-truck.js';
import { rangeUp, RANGE_ALT, HELI_SIGHT, statsFor, FORT_KINDS, FORT_LV, FORT_STATS, FORT_STATS_ALT, HP_ALT, fuelOf, STRIKE, EMP, MAS_SPLASH, BMB, BTR, TANK_SPLASH, UNITS, WEAPONS, armorOf, paxArmor, penOf, GUNSHIP, NUKE, BOSS, C4, FIRE, MOUNT, LAZ } from './sim.js';
import { bossBonusText } from './houses.js';
import { UP as HOUSE_UP } from './house-up.js';
import { TUN } from './tunnel.js';
import { nodesOf } from './research-tree.js';
import { starVal } from './research-star.js';
import { HELIS } from './heli-sway.js';
import { statIcon, statTag } from './stat-icons.js';
import { VIP_W } from './vip.js';
import { cardName, cardPrice, priceIn, chipPrice, unitChips, unitPrice, unitScrap, scrapPrice, REK, WIKI_CARDS } from './rt-cards.js';
import { RADAR } from './radar.js';
import { XP } from './xp.js';
import { isTacNew } from './tac-new.js';
import { tacNewRows, tacNewText } from './tac-new-text.js';
import { fitExtras, fitFx, fitParts, modName, statName } from './fits.js';
import { levelCost } from './type-levels.js';
import { esc, num, priceK } from './hotbar.js';
import { facMods } from './factions.js';
import { extortPer, oilCostOf, oilRatesOf, oilSellOf, RT, VEHICLE, workerPrice, hpFactor, FORT_UP_PRICE, fortUpCost, BASE_GUN } from './rt.js';
import { yardText } from './yard.js';
import { kmh, metres } from './metres.js';

const T = {
  de: { dmg: 'Schaden pro Schuss', hp: 'Leben', armor: 'Panzerung', pen: 'Durchschlag', cd: 'Feuerrate', range: 'Reichweite', minr: 'Mindestreichweite', speed: 'Bewegungstempo', oil: 'Ölverbrauch', unitOil: 'Öl/s', targets: 'Ziele', ground: 'nur Bodeneinheiten', air: 'nur Luftziele', veh: 'Fahrzeuge und Stellungen', vehair: 'Fahrzeuge, Stellungen, Luft', kill: 'zerstört das Ziel', splash: 'Fläche (Radius)', radius: 'Radius', both: 'Boden und Luft', s: 's' },
  en: { dmg: 'Damage per shot', hp: 'Health', armor: 'Armor', pen: 'Penetration', cd: 'Attack interval', range: 'Range', minr: 'Minimum range', speed: 'Move speed', oil: 'Oil use', unitOil: 'oil/s', targets: 'Targets', ground: 'ground units only', air: 'air targets only', veh: 'vehicles and emplacements', vehair: 'vehicles, emplacements, air', kill: 'destroys the target', splash: 'Area (radius)', radius: 'radius', both: 'ground and air', s: 's' },
};

/** Units whose type can be bought up to level II and III (type-levels.js): all but the boss (he collects no XP) and the two trucks without a weapon. */
export const unitLevels = (key) => WIKI_CARDS.includes(key) && ![...VIP_W, 'med', 'rad', 'spw'].includes(key);
/** What level 2 or 3 of a type costs and what it brings, as one line; the mark is the one it wears on the field. */
export const levelMark = (level) => (level > 2 ? '★' : level > 1 ? 'II' : '');
export function levelNote(level, lang, key, fac) {
  const de = lang === 'de', n = level - 1, pct = (v) => `+${Math.round(v * n * 100)} %`;
  return `${de ? '1 Commander-Punkt und' : '1 commander point and'} ${priceK(levelCost(key, fac, level), lang)} $${XP.gate[n] > 2 ? (de ? `, ab Commander-Stufe ${XP.gate[n]}` : `, from commander level ${XP.gate[n]}`) : ''}: ${pct(XP.hp)} ${de ? 'Leben' : 'health'}, ${pct(XP.dmg)} ${de ? 'Schaden' : 'damage'}, ${pct(XP.spd)} ${de ? 'Tempo' : 'speed'}`;
}

/** Numbers of one card (unit or fortification) with what the own team has researched. */
export function cardStats(key, research = {}, faction, level = 1) { // level: of an emplacement or of a unit (1 to 3)
  const s = plainStats(key, research, faction, level), f = s && research.fit?.[key] ? fitFx(research.fit[key]) : null; // fit: the modules of the workshop (fits.js), as putCard, statsFor and damage apply them
  if (s && research.st) starCard(s, key, research);
  if (!f) return s;
  s.dmg *= f.dm; s.cd /= f.rof; if (s.range > 0) s.range *= f.rm; s.speed *= f.sm; s.hp = Math.round(s.hp * f.hp); if (s.fuel) s.fuel *= f.fuel;
  s.armorVal = (s.armorVal ?? 0) + f.pz; s.penVal = (s.penVal ?? 0) + f.pen;
  return s;
}
/** The research star (new "Classic") on a card, as sim.js and rt.js apply it: units only; health is already in hpFactor. */
function starCard(s, key, research) {
  if (UNITS[key]?.immobile || UNITS[key]?.bld) return;
  s.dmg *= 1 + starVal(research, 'dmg');
  if (s.range > 0) s.range += starVal(research, 'rng') * 34;
  if (s.speed > 0) s.speed += starVal(research, 'spd') * 34 / 3.6;
  if (s.fuel) s.fuel *= 1 - starVal(research, 'oil');
  s.armorVal = (s.armorVal ?? 0) + starVal(research, 'arm');
  s.penVal = (s.penVal ?? 0) + starVal(research, 'pen');
}
function plainStats(key, research, faction, level) {
  if (level > 1 && unitLevels(key)) { const s = plainStats(key, research, faction, 1), n = level - 1; return s && { ...s, hp: s.hp * (1 + XP.hp * n), dmg: s.dmg * (1 + XP.dmg * n), speed: s.speed * (1 + XP.spd * n) }; } // the XP levels of the new "Classic" (xp.js), as probe-army.js and sim.js give them
  if (key === 'rek') { const s = plainStats('ak', research, faction, 1); return s && { ...s, dmg: REK.d, range: REK.r + (research.spot ? rangeUp({ card: 'rek' }) : 0) + (research.combat ? 100 : 0), cd: REK.cd, hp: REK.hp * (research.kevlar ? 1.2 : 1) * facMods(faction).hp }; } // the squad: the AK with its own HP, range and rate of fire
  const s = baseStats(key);
  if (!s) return null;
  if (research.spot && HP_ALT[key]) s.hp = HP_ALT[key];
  const fl = FORT_KINDS.has(key) ? level : undefined; // the level of the emplacements
  const soldier = !!WEAPONS[key], d = statsFor({ research: [research], fac: [facMods(faction)] }, { t: soldier ? 'sol' : key, w: soldier ? key : undefined, team: 0, lv: fl }), base = statsFor({}, { t: soldier ? 'sol' : key, w: soldier ? key : undefined, team: 0 });
  // only what a research or the faction changed is taken over, everything else stays the card's own number
  for (const [own, sim] of [['dmg', 'd'], ['cd', 'cd'], ['range', 'r'], ['speed', 's']]) if (d[sim] !== base[sim]) s[own] = d[sim];
  s.hp *= hpFactor(research, { t: soldier ? 'sol' : key, w: soldier ? key : undefined }); // the health research of the team (kevlar, vests, bull bars, ...), as the units get it in the field
  if (fl > 1) s.hp = Math.round(s.hp * FORT_LV[fl].hp);
  s.hp *= facMods(faction).hp;
  if (UNITS[key]?.fuel) s.fuel = fuelOf(key, faction, research); // a shared unit can burn more in one faction
  if (key === 'med' && research.lazarett) s.range += LAZ.range; // the field hospital widens the healing range (healStep in sim.js)
  if (research.walze && ['zar', 'btr', 'lob', 'bab'].includes(key)) s.fuel *= 1.25; // the oil steamroller also burns more (fuelMul in rt.js)
  s.penVal = penOf(key); // Durchschlag: cancels that much Panzerung of the target (Bene 23.12.2026)
  s.armorVal = armorOf(key) + paxArmor(research, key); // armour is taken off every hit (tier II 5, III 10, IV 20; at least 1 damage gets through); only Pax Mafiosa adds to it
  return s;
}

function baseStats(key) {
  const w = WEAPONS[key], u = UNITS[key];
  if (w) return { dmg: w.d, hp: w.hp ?? UNITS.sol.hp, cd: w.cd, range: w.r, speed: w.s ?? UNITS.sol.s, fuel: w.burn, hits: w.aa ? 'air' : w.armorOnly ? (w.antiAir ? 'vehair' : 'veh') : w.noAir ? 'ground' : 'both' };
  if (!u) return null;
  return { dmg: u.d, hp: u.hp, cd: u.cd, range: u.r, min: u.min, speed: u.s, fuel: u.fuel, burn: u.burn, hits: u.aa ? 'air' : u.noAir ? 'ground' : 'both' };
}

/** Where a number of a card stands among all cards: 0 (has none) to 1 (the best); a short attack interval is good. k: dmg, hp, cd, range, speed, armorVal, penVal. By rank, not by size: a few giants would otherwise press every other bar flat. */
const RANKS = {};
export function statRank(key, k, level = 1, fit = '') { // fit: with these modules of the workshop (the list it is ranked in stays the standard units)
  const val = (q, lv = 1, ft = '') => (k === 'dmg' && q === 'bmb' ? BMB.dmg * (1 + XP.dmg * (lv - 1)) : cardStats(q, ft ? { spot: 1, fit: { [q]: ft } } : { spot: 1 }, undefined, lv)?.[k] ?? 0), v = val(key, level, fit);
  if (!v) return 0;
  const all = (RANKS[k] ??= [...new Set([...WIKI_CARDS, ...FORT_KINDS].map((q) => val(q)).filter((x) => x > 0))].sort((a, b) => (k === 'cd' ? b - a : a - b)));
  return all.filter((x) => (k === 'cd' ? x >= v : x <= v)).length / all.length; // an upgraded emplacement has a number no card has
}

/** What level `level` of an emplacement costs: `up` the step from the level below, `total` everything paid up to there. */
export function fortPrice(key, level) {
  let total = priceIn(key, true), up = total; // the windows show the new "Classic", as with the unit prices
  for (let n = 1; n < level; n++) { up = fortUpCost({ t: key, lv: n, paid: total }, true); total += up; }
  return { up, total };
}
/** The switch between the levels of an emplacement or a unit (wiki card and show room). */
/** The three buttons above a card. Units (unit = true) name their level like in the match: I, II and the golden star; emplacements say "Stufe 1" (Bene 26.12.2026). */
export const levelSwitch = (level, lang, unit = false) => `<div class="lv-sw" role="group" aria-label="${lang === 'de' ? 'Ausbaustufe' : 'Upgrade level'}">${[1, 2, 3].map((n) => `<button type="button" data-lv="${n}" aria-pressed="${n === level}"${unit ? ` aria-label="${lang === 'de' ? 'Stufe' : 'Level'} ${n}"` : ''}>${unit ? (n > 2 ? '<i class="lv-star">★</i>' : n > 1 ? 'II' : 'I') : `${lang === 'de' ? 'Stufe' : 'Level'} ${n}`}</button>`).join('')}</div>`;

/** Splash of one card as [damage, radius] rings, inner first; null when it only hurts its target. */
export function cardSplash(key, research = {}, dmg) { // dmg: of a shell of an upgraded mortar
  const u = UNITS[key], w = WEAPONS[key]?.flame && research.napalm ? { ...WEAPONS[key], d: cardStats(key, research).dmg } : WEAPONS[key];
  if (key === 'strike') return [[STRIKE.dmg, STRIKE.splash]];
  if (w?.nade) return [[w.d, w.core], [w.d * w.edge, w.blast]];
  if (w?.flame) return [[w.d * w.splash, w.blast]];
  if (w) return null;
  if (u?.spl) return [[dmg ?? u.d, u.sp], [(dmg ?? u.d) * u.splF, u.spl]];
  if (u?.burst) return [[u.d, u.burst]];
  if (key === 'kol' || key === 'zar' || key === 'plz') return [[u.d * TANK_SPLASH.share, TANK_SPLASH.r]];
  if (key === 'lob') { const x = statsFor({ research: [research] }, { t: 'lob', team: 0 }); return [[x.d * x.splash, x.blast]]; } // thermobaric charge and napalm count
  if (key === 'mas') return [[u.d * MAS_SPLASH.share, MAS_SPLASH.r * (research.stahl ? 1.2 : 1)]]; // heavy steel (sim.js)
  return null;
}

/** Short intel on each card: what it is good at. */
const DESC = {
  de: {
    uzi: 'Der eine arbeitslose Homie.',
    rek: 'Kanonenfutter: {men} Mann je Karte, schlecht ausgerüstet, aber mit AK-47. Weniger Leben, Reichweite und Schaden als der Sturmsoldat und langsamer am Abzug.',
    med: 'Alter Sanitätswagen: heilt {who} um je {heal} Leben pro Sekunde. Bleibt hinter deinen Leuten, greift nie an.',
    spw: "Fahrbarer Spawnpunkt: fährt deiner Armee hinterher, höchstens bis zur Feldmitte. Aufgebaut kommen neue Einheiten aus Tier I und II dort heraus statt in der Basis. Ohne Waffe, hält wenig aus, und aufgebaut sieht ihn der Gegner.",
    rad: 'Radarwagen mit Satellitenschüssel: ein Drehstrahl zeigt dir Gegner im Umkreis als Ping, auch im Nebel. Greift nie an.',
    bik: 'Fährt mit Vollgas an Infanterie vorbei und schlägt mit der Machete zu: ein Treffer, ein Kopf weniger. Dreht im Bogen und kommt wieder. Gegen Fahrzeuge machtlos.',
    ak: 'Billiges Rückgrat jeder Welle: schnelles Feuer, solide Reichweite.',
    gur: 'Guerillero zu Pferd: Tempo {speed} und das Pferd als Zusatzleben ({horse}), es wird zuerst getroffen. Stirbt das Pferd, kämpft der Reiter zu Fuß weiter, mit den Werten eines normalen Guerilleros.',
    rkt: 'Panzerfaust der Rebellen: fliegt fast gerade, trifft alles (auch Infanterie) und sprengt beim Einschlag in kleinem Umkreis. Deutlich weniger Schaden als der Javelin, dafür billiger.',
    mol: 'Wirft Brandflaschen: wenig Schaden beim Aufschlag, dann brennt die Fläche {secs} s lang ({dps} Leben je Sekunde). Nur Boden, trifft auch eigene Einheiten.',
    grb: 'Gräbt für die Rebellen Tunnel: ist ein eigener Tunneleingang in Reichweite, geht er unter die Erde und gräbt dort {dig} m pro Sekunde. Handfeuerwaffe, Reichweite wie der Hoodlum.',
    tex: 'Bis zu {max} Stück, bis zur eigenen Stadtgrenze und nur hinter deinen Einheiten. Nach {build} s Bau anklicken und als Spawn-Punkt wählen: Neue Einheiten erscheinen dann hier. Fällt er, übernimmt der nächste fertige, sonst die Basis.',
    tun: 'Gräbt per 2 Klicks (Eingang → Ausgang) einen unsichtbaren Einweg-Tunnel für eigene Infanterie. Bis zum Durchbruch existiert nur der Eingang (100 LP) – fällt er vorher, stirbt der Gräber.',
    gue: 'Kampferfahrener Zivilist der Rebellen mit M2-Karabiner: ohne Uniform, aber mit viel Erfahrung.',
    pzf: 'Holt Hubschrauber vom Himmel.',
    rpg: 'Raketenschütze mit RPG: trifft Ziele am Boden und in der Luft mit kleiner Sprengwirkung.',
    vos: 'Kampfhubschrauber: alle 5 s eine Salve aus 4 Raketen aus den seitlichen Werfern und ein MG unter dem Rumpf, gegen Boden und Luft.',
    bos: 'Steht von Beginn an mit {guards} Elite-Sicarios in seiner Hacienda, Pistole. Du schickst ihn in ein Haus, das deine Seite hält, die Leibwache umstellt es. Nach {secs} s dort: {bonus}{queue}. Nur einer: stirbt er, kommt er nicht wieder und die Boni sind weg.',
    prs: 'Steht von Beginn an mit {guards} Sturmsoldaten in der Basis, Pistole. Du schickst ihn in ein Haus, das deine Seite hält, die Leibwache umstellt es. Nach {secs} s dort: {bonus}{queue}. Nur einer: stirbt er, kommt er nicht wieder und die Boni sind weg.',
    oba: 'Steht von Beginn an mit {guards} Elitesoldaten in der Basis, Pistole. Du schickst ihn in ein Haus, das deine Seite hält, die Leibwache umstellt es. Nach {secs} s dort: {bonus}{queue}. Nur einer: stirbt er, kommt er nicht wieder und die Boni sind weg.',
    com: 'Steht von Beginn an mit {guards} Guerilleros in der Basis, Pistole. Du schickst ihn in ein Haus, das deine Seite hält, die Leibwache umstellt es. Nach {secs} s dort: {bonus}{queue}. Nur einer: stirbt er, kommt er nicht wieder und die Boni sind weg.',
    nar: 'Weißer Pickup des Kartells mit drei Hoodlums: rast in Angriffsläufen am Gegner vorbei, der Beifahrer schießt in alle Richtungen, die zwei auf der Ladefläche rundum (360°), jeder auf sein eigenes Ziel, dann dreht er eine Runde.',
    erp: 'Steht in einem eingenommenen Haus und kassiert dort 250 $/s Schutzgeld (ein Mann je Haus). Pistole zur Verteidigung.',
    smu: 'Kurier des Kartells: Steht dein Schmuggler-Lager (ein Haus, {depot} $), trägt er bis zu {carry} Diamantensplitter dorthin, läuft zurück und kassiert an deiner Linie {value} $ je Splitter. Schießt unterwegs mit der Pistole. Ohne Lager kämpft er wie ein normaler Soldat.',
    fco: 'Der Scharfschütze von La Familia mit einem Gewehr Kaliber .50: schießt so weit wie der Scharfschütze von Terra Magnum und trifft härter, braucht aber etwas länger bis zum nächsten Schuss. Hält kaum etwas aus und trifft keine Luftziele.',
    sic: 'Kartell-Killer mit AK-47: schnelle Dreiersalve jede Sekunde. Wirft alle {cd} s eine C4-Ladung auf ein gegnerisches Fahrzeug in Reichweite, die haftet und nach {fuse} s mit {dm} Schaden zündet.',
    eli: 'Spezialeinheit von Krasny Vektor (nach dem Speznas): feuert schnelle Dreiersalven auf Boden- und Luftziele.',
    apc: 'Schützenpanzer aus bestochenem Militär: Kette, Dach-MG gegen Boden und Luft, hält mehr aus als ein Jeep.',
    shm: 'Kampfpanzer aus bestochenem Militär (Sherman-Bauart): schwere Granate, nur gegen Boden.',
    hal: 'Hubschrauber aus bestochenem Militär: schnell, MG-Salven gegen Boden und Luft.',
    hmr: 'Gepanzerter Geländewagen mit ferngesteuertem MG auf dem Dach: trifft Boden- und Luftziele.',
    tgr: 'Allzweck-Jeep mit MG auf dem Dach: trifft Boden- und Luftziele.',
    dar: 'Mobiler Werfer für vier Tomahawk-Raketen: hält an, richtet die Rohre auf und trifft einzelne Ziele am Boden und in der Luft aus großer Ferne. Wehrlos unter 22,1 m und beim Nachladen.',
    vol: 'Scud-Werfer: richtet die Rakete auf und schlägt aus großer Ferne ein. Unter 22,1 m kann er nicht feuern.',
    gl: 'Flächenschaden: sprengt dichte Infanteriegruppen auseinander.',
    jav: 'Lenkrakete gegen Fahrzeuge, Stellungen und Hubschrauber.',
    flame: 'Brennt auf kurze Distanz alles nieder und trifft auch Gegner daneben.',
    snp: 'Weiteste Reichweite der Infanterie (gleichauf mit dem Francotirador): erledigt Schützen, bevor sie feuern können. Etwas mehr Reichweite als der Ochotnik.',
    rsn: 'Der Heckenschütze der Rebellen: schießt alle {cd} s für {dmg} Schaden (Scharfschütze: alle {scd} s für {sdmg}), also viel öfter, aber mit etwas weniger Reichweite.',
    pkr: 'Selbstgebaute Panzerkarre der Rebellen: {diff} $ billiger als der BTR-97, ähnlich bewaffnet, aber auch Schrott aus Wracks kostet sie.',
    plz: 'Selbstgebauter Planierpanzer der Rebellen: {diff} $ billiger als der Zar, derselbe Schaden pro Sekunde, aber auch Schrott aus Wracks kostet er.',
    snk: 'Der Scharfschütze von Krasny Vektor: trifft auf große Distanz, mit etwas weniger Reichweite als sein westliches Gegenstück.',
    tec: 'Umgebauter Pickup mit MG: sehr schnell, jagt Infanterie, hält selbst wenig aus.',
    kol: 'Schwere Panzerung, schwere Kanone: rollt durch Infanterie.',
    zar: 'Der Kampfpanzer von Krasny Vektor: härterer Schuss, langsameres Laden, mehr Durst.',
    lob: 'Massiver Räumpanzer mit Flammenwerfer',
    bab: 'Raketenwerfer: eine Salve von 16 Raketen über ein großes Gebiet, dann 7,5 s Nachladen im Stand.',
    btr: 'Gepanzerter Truppentransporter: das schwere MG führt, die Männer im Inneren schießen durch die Seitenschlitze mit.',
    mas: 'Ein Schuss, ein Kampfpanzer: langsam, durstig und gegen Luftziele wehrlos.',
    dhe: 'Selbstgebauter Hubschrauber der Rebellen: fliegt wie die Cobra, schießt mit der Minigun des Mosquito, aber nur 500 Leben und ein Pilot.',
    dro: 'Schnell und wendig aus der Luft, fliegt über jedes Hindernis.',
    bmb: 'Legt ab dem ersten anvisierten Gegner einen Teppich aus 8 Bomben (je 500 Schaden), auch gegen Häuser. Fliegt danach zum Flugplatz und lädt 5 s nach.',
    mini: 'Minigun: mäht Infanterie nieder und holt Hubschrauber herunter. Läuft vor dem ersten Schuss 1,5 s warm. Das Geschütz schwenkt 60° (30° je Seite), darüber dreht die Wanne.',
    mor: 'Große Reichweite, Flächenschaden; trifft nichts näher als {min}.',
    mg: 'Hält eine Linie: schnelles Dauerfeuer aus fester Stellung.',
    pak: 'Feste Panzerabwehr: stoppt Fahrzeuge und trifft auch Hubschrauber.',
    flak: 'Feste Luftabwehr: feuert nur auf Flugzeuge und Hubschrauber.',
    bag: 'Verbindet sich mit Nachbarn, MG, Panzerabwehr und Haubitze. Soldat anklicken, dann den Block: Er hat Deckung, +5,9 m Reichweite und 180° Schussfeld. Feuer von vorn trifft erst den Block. Leer greift ihn nur an, wem er den Weg versperrt.',
    hes: 'Wie Sandsäcke, hält doppelt so viel aus. Ein Soldat dahinter hat Deckung, +5,9 m Reichweite und 180° Schussfeld. Feuer von vorn trifft erst die Bastion. Leer greift sie nur an, wem sie den Weg versperrt.',
    wire: 'Hält Infanterie auf: sie muss außen herumlaufen. Panzer überfahren und zerstören sie. Nie Ziel von Beschuss. Mit R drehen, 2,9 m Abstand zur nächsten.',
    camp: 'Schießt nicht. Eigene Einheiten in Reichweite sammeln sich hier, stellen sich nach Typ auf und halten die Stellung.',
  },
  en: {
    uzi: 'Street Level OG.',
    rek: 'Cannon fodder: {men} men per card, poorly kitted, but with the AK-47. Less health, range and damage than the assault trooper, and slower on the trigger.',
    med: 'Old field ambulance: heals {who} by {heal} HP per second each. Stays behind your troops, never attacks.',
    spw: "Mobile spawn point: drives behind your army, at most to the middle of the field. Once set up, new units of tier I and II come out there instead of at the base. No weapon, fragile, and the enemy sees it once it is set up.",
    rad: 'Radar truck with a satellite dish: a sweeping beam shows enemies in range as pings, fog or not. Never attacks.',
    bik: 'Full throttle past the infantry, one machete blow, one head less. Swings out in an arc and comes back. Helpless against vehicles.',
    ak: 'Cheap backbone of every wave: fast fire, solid range.',
    gur: 'Guerrillero on horseback: speed {speed} and the horse as extra health ({horse}), hit first. When the horse dies the rider fights on at foot with the numbers of a plain Guerrillero.',
    rkt: "The Rebels' Panzerfaust: flies almost straight, hits everything (infantry too) and bursts in a small radius. Far less damage than the Javelin, but cheaper.",
    mol: 'Throws fire bottles: little damage on impact, then the area burns for {secs} s ({dps} HP per second). Ground only, hurts your own units too.',
    grb: 'Digs tunnels for the Rebels: with an own tunnel entrance in range he goes underground and digs {dig} m per second. Sidearm, range of the Hoodlum.',
    tex: 'Up to {max}, up to your own edge of the town and only behind your units. After {build} s of building click it and choose it as the spawn point: new units then appear here. If it falls, the next finished one takes over, else the base.',
    tun: 'Two clicks (entrance → exit) dig an invisible one-way tunnel for your own infantry. Until the breakthrough only the entrance exists (100 HP) – if it falls before that, the digger dies.',
    gue: "Battle-hardened civilian of the Rebels with an M2 carbine: no uniform, but plenty of experience.",
    pzf: 'Brings helicopters down.',
    rpg: 'Rocket soldier with an RPG: hits targets on the ground and in the air with a small burst.',
    vos: 'Gunship: every 5 s a volley of 4 rockets from the side pods, and a machine gun under the hull, against ground and air.',
    bos: 'Stands in his hacienda with {guards} elite Sicarios from the start, pistol. You send him to a house your side holds, the guards surround it. After {secs} s there: {bonus}{queue}. Only one: if he dies he never comes back and the bonuses are gone.',
    prs: 'Stands in the base with {guards} assault troopers from the start, pistol. You send him to a house your side holds, the guards surround it. After {secs} s there: {bonus}{queue}. Only one: if he dies he never comes back and the bonuses are gone.',
    oba: 'Stands in the base with {guards} elite soldiers from the start, pistol. You send him to a house your side holds, the guards surround it. After {secs} s there: {bonus}{queue}. Only one: if he dies he never comes back and the bonuses are gone.',
    com: 'Stands in the base with {guards} guerrilleros from the start, pistol. You send him to a house your side holds, the guards surround it. After {secs} s there: {bonus}{queue}. Only one: if he dies he never comes back and the bonuses are gone.',
    nar: 'The Cartel\'s white pickup with three Hoodlums: makes attack runs past the enemy; the passenger fires every way, the two in the bed all round (360°), each on his own target, then it loops round.',
    erp: 'Stands in a captured house and collects 250 $/s protection money (one man per house). A pistol for defence.',
    smu: "The Cartel's courier: with your smuggler warehouse standing (a house, ${depot}) he carries up to {carry} diamond shards there, walks back and collects ${value} per shard at your line. Fires his pistol on the way. Without a warehouse he fights like any soldier.",
    fco: "La Familia's sniper with a .50 calibre rifle: shoots as far as Terra Magnum's sniper and hits harder, but needs a little longer for the next shot. Very fragile, cannot hit aircraft.",
    sic: 'Cartel hitman with an AK-47: a fast three-round burst every second. Every {cd} s he throws a C4 charge at an enemy vehicle in range; it sticks and goes off {fuse} s later for {dm} damage.',
    eli: 'Special forces of Krasny Vektor (after the Spetsnaz): fires fast three-round bursts at ground and air targets.',
    apc: 'APC from bribed military: tracks, roof machine gun against ground and air, tougher than a jeep.',
    shm: 'Battle tank from bribed military (Sherman type): heavy shell, ground only.',
    hal: 'Helicopter from bribed military: fast, machine-gun salvos against ground and air.',
    hmr: 'Armoured off-roader with a remote machine gun on the roof: hits ground and air targets.',
    tgr: 'All-round jeep with a roof machine gun: hits ground and air targets.',
    dar: 'Mobile launcher for four Tomahawk missiles: stops, raises its tubes and hits single targets on the ground and in the air at long range. Defenceless below 22.1 m and while reloading.',
    vol: 'Scud launcher: raises its missile and strikes from far away. It cannot fire below 22.1 m.',
    gl: 'Area damage: blows tight infantry groups apart.',
    jav: 'Guided missile against vehicles, emplacements and helicopters.',
    flame: 'Burns down everything at close range and catches enemies next to the target.',
    snp: 'Longest infantry range (level with the Francotirador): picks off shooters before they can fire. A little more range than the Ochotnik.',
    rsn: "The Rebels' marksman: a shot every {cd} s for {dmg} damage (sniper: every {scd} s for {sdmg}), so far more often, but with a little less range.",
    pkr: "The Rebels' home-built armoured jalopy: ${diff} cheaper than the BTR-97 and armed alike, but it also costs scrap from wrecks.",
    plz: "The Rebels' home-built dozer tank: ${diff} cheaper than the Zar with the same damage per second, but it also costs scrap from wrecks.",
    snk: "Krasny Vektor's sniper: hits at long range, with a little less reach than its western counterpart.",
    tec: 'Converted pickup with a machine gun: very fast, hunts infantry, takes little punishment.',
    kol: 'Heavy armour, heavy gun: rolls through infantry.',
    zar: "Krasny Vektor's battle tank: a harder shot, a slower load, a bigger thirst.",
    lob: 'Massive clearance tank with a flamethrower',
    bab: 'Rocket launcher: a salvo of 16 rockets over a wide area, then it stands and loads for 7.5 s.',
    btr: 'Armoured personnel carrier: the heavy machine gun leads, the men inside add fire through the side slits.',
    mas: 'One shot, one battle tank: slow, thirsty and helpless against aircraft.',
    dhe: "The Rebels' home-built helicopter: flies like the Cobra, fires the Mosquito's minigun, but only 500 health and one pilot.",
    dro: 'Fast and agile from the air, flies over every obstacle.',
    bmb: 'Lays a carpet of 8 bombs (500 damage each) from the first enemy it aims at, houses too. Then flies home to the airfield and reloads for 5 s.',
    mini: 'Minigun: mows infantry down and shoots helicopters. Spins up for 1.5 s before the first shot. The gun traverses 60° (30° each side), beyond that the hull turns.',
    mor: 'Long range, area damage; cannot hit anything closer than {min}.',
    mg: 'Holds a line: rapid fire from a fixed position.',
    pak: 'Fixed anti-tank gun: stops vehicles and also hits helicopters.',
    flak: 'Fixed air defense: fires at planes and helicopters only.',
    bag: 'Joins up with its neighbours, MG, anti-tank gun and howitzer. Click a soldier, then the block: cover, +5.9 m range, 180° field of fire. Fire from the front hits the block first. Empty, it is only attacked by those whose way it bars.',
    hes: 'Like sandbags, but twice as tough. A soldier behind it has cover, +5.9 m range and a 180° field of fire. Fire from the front hits the bastion first. Empty, it is only attacked by those whose way it bars.',
    wire: 'Stops infantry: they must walk round it. Tanks drive over and flatten it. Never shot at. Turn with R, 2.9 m clear of the next.',
    camp: 'Does not shoot. Own units in range gather here, form up by type and hold the position.',
  },
};

/** The numbers in the texts above ({name}), from the values of the game, for this mode and with what the team has researched. */
function descVals(key, research, faction, s, l) {
  const spot = research.spot, n = (v) => fmt(v, l);
  if (key === 'rek') return { men: (research.wehr ? REK.offWehr : REK.off).length };
  if (key === 'med') return { who: spot ? (l === 'de' ? `bis zu ${UNITS.med.targets} verwundete Einheiten oder Stellungen in Reichweite gleichzeitig` : `up to ${UNITS.med.targets} wounded units or emplacements in range at once`) : l === 'de' ? 'alle eigenen Einheiten und Stellungen in seinem Kreis' : 'every own unit and emplacement in its circle', heal: n(UNITS.med.heal * (research.lazarett ? LAZ.heal : 1)) };
  if (key === 'gur') return { speed: kmh(s.speed, l), horse: n(Math.round(s.hp * (1 - MOUNT.rider))) };
  if (key === 'mol') return { secs: n(FIRE.secs), dps: n(FIRE.dps) };
  if (key === 'grb') return { dig: metres(TUN.dig * (research.stuetz ? 1.5 : 1), l, true) };
  if (key === 'tex') return { max: RT.maxPerFort, build: n(RT.buildTicks / 60), hp: n(s.hp) };
  if (VIP_W.has(key)) return { guards: BOSS.guards, secs: n(BOSS.secs), bonus: bossBonusText(l, !!spot, spot ? 'any' : 1) + (spot ? (l === 'de' ? ', mehr nahe der Front' : ', more near the front') : ''), queue: spot ? '' : l === 'de' ? ` und ${BOSS.queue} Bestellplätze mehr` : ` and ${BOSS.queue} more deployment places` };
  if (key === 'smu') return { depot: n(HOUSE_UP.depotPrice), carry: RT.shardCarry, value: n(RT.shardValue * (research.fracht ? 1.5 : 1)) };
  if (key === 'sic') return { cd: n(C4.cd), fuse: n(C4.fuse), dm: n(C4.dm) };
  if (key === 'rsn') { const o = cardStats('snp', spot ? { spot } : {}); return { cd: n(s.cd), dmg: n(s.dmg), scd: n(o.cd), sdmg: n(o.dmg) }; }
  if (key === 'pkr' || key === 'plz') { const res = spot ? { spot } : {}, big = key === 'pkr' ? 'btr' : 'zar'; return { diff: n(unitPrice(big, 'krasny', res) - unitPrice(key, 'freedom', res)) }; }
  if (key === 'mor') return { min: metres(UNITS.mor.min, l) };
  return {};
}
const descText = (key, l, research, faction, s) => { const v = descVals(key, research, faction, s, l); return DESC[l][key].replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m); };

const HITS_ICON = { ground: 'ground', air: 'air', veh: 'veh', vehair: 'veh', both: 'ground' };
// pauses under 0.1 s with three places: the Hoodlum's 0.065 s would read 0.07, with research 0.05
const fmt = (v, lang) => { const k = v && Math.abs(v) < 0.1 ? 1000 : 100; return (Math.round(v * k) / k).toLocaleString(lang === 'de' ? 'de' : 'en', { maximumFractionDigits: 3 }); };

/** Inner HTML of the pop; '' for an unknown card. */
/** iconsOnly: the rows with a symbol show the symbol alone (its name appears on hover, stat-icons.js); only for windows the mouse can reach. */

export function cardTip(key, lang, research = {}, faction, iconsOnly = false, level) { // level: this level of an emplacement is shown (the switch in the wiki); without it the upgrades are listed below
  const t = T[lang === 'de' ? 'de' : 'en'], l = lang === 'de' ? 'de' : 'en';
  // was: the value without any upgrade; then the current one is yellow and the base stands behind it in grey
  const row = (k, v, was, ic, main) => `<div class="ct-row"${ic ? ` data-i="${ic}"` : ''}${main ? ` data-s="${main}"` : ''}><span>${ic ? (iconsOnly ? statTag(ic, l, k) : statIcon(ic) + esc(k)) : esc(k)}</span><b${was !== undefined && was !== v ? ` class="ct-up">${esc(v)} <i class="ct-base">(${esc(was)})</i>` : `>${esc(v)}`}</b></div>`;
  const ringText = (r) => metres(Math.max(...r.map(([, x]) => x)), l); // only how far it reaches, not the damage in there (Bene 27.12.2026)
  const chips = () => row(l === 'de' ? 'Mikrochips' : 'Microchips', fmt(unitChips(key, faction, research), l), fmt(research.spot ? Math.ceil(chipPrice(key, faction) * research.spot - 1e-9) : chipPrice(key, faction), l), 'chips');
  const dm = level > 1 && unitLevels(key) ? 1 + XP.dmg * (level - 1) : 1; // a unit of level II or III: everything it fires hits that much harder
  const rings = level > 1 && UNITS[key]?.spl ? cardSplash(key, research, cardStats(key, research, faction, level).dmg) : cardSplash(key, research)?.map(([d, r]) => [Math.round(d * dm * 10) / 10, r]);
  const splash = rings ? row(t.splash, ringText(rings), level > 1 ? undefined : ringText(cardSplash(key)), 'splash') : ''; // of an upgraded mortar only its own rings: twice the long line does not fit
  // a row of one of the card's own numbers, with the base value behind it when something changed it
  const m = (v) => metres(v, l), val = (v, k) => (k === 'range' ? m(v) : k === 'speed' ? kmh(v, l) : fmt(v, l)); // lengths in metres, speeds in km/h
  const up = (label, k, unit = '') => row(label, `${val(s[k], k)}${unit}`, `${val(base[k], k)}${unit}`, k, k);
  const pen = () => row(t.pen, fmt(s.penVal, l), research.fit?.[key] || research.st ? fmt(base.penVal, l) : undefined, 'pen', 'penVal');
  // the workshop (fits.js): the modules by name, and what no main number shows
  const fitCode = research.fit?.[key], fitRows = fitCode ? row(l === 'de' ? 'Werkstatt' : 'Workshop', Object.values(fitParts(key, fitCode)).map((id) => modName(id, l, key)).join(' · '), undefined, 'fit') + fitExtras(fitCode).map(([k, v]) => `<div class="ct-row" data-i="${k}"><span>${iconsOnly ? statTag(k, l, statName(k, l)) : statIcon(k) + esc(statName(k, l))}</span><b class="ct-up">${esc(v)}</b></div>`).join('') : '';
  const armor = () => row(t.armor, fmt(s.armorVal, l), fmt(base.armorVal, l), 'armor', 'armorVal'); // a main value: shown even at 0, directly under the health
  if (isTacNew(key)) { const q = tacNewRows(key, l); return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-note">${esc(tacNewText(key, l))}</div>` + [...q.big, ...q.rest].map(([a, v]) => row(a, String(v))).join(''); }
  if (key === 'strike') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-note">${l === 'de' ? `Eine Bombe je Ziel, trifft alles im Zielkreis. Im Classic markierst du zwei Ziele, die zweite Bombe fällt ${fmt(STRIKE.second, l)} s nach der ersten.` : `One bomb per target, hits everything in the target circle. In Classic you mark two targets, the second bomb falls ${fmt(STRIKE.second, l)} s after the first.`}</div>` + row(t.dmg, fmt(STRIKE.dmg, l), undefined, 'dmg', 'dmg') + splash;
  if (key === 'gunship') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-note">${l === 'de' ? `Du steuerst ${GUNSHIP.secs} s lang ein Kampfflugzeug und siehst das ganze Feld von oben. ${RT.gunCool / 60} s Abklingzeit, jeder weitere Einsatz kostet ${Math.round((RT.tacGrow - 1) * 100)} % mehr.` : `You steer a gunship for ${GUNSHIP.secs} s and see the whole field from above. ${RT.gunCool / 60} s cooldown, every further use costs ${Math.round((RT.tacGrow - 1) * 100)} % more.`}</div>`;
  if (key === 'nuke') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-note">${l === 'de' ? `Zerstört nach ${NUKE.delay} s alles im Umkreis von ${metres(NUKE.r, l)}, auch Eigenes. Die Druckwelle (${metres(NUKE.wave.r, l)}) trifft jede Einheit für ${NUKE.wave.dmg} Schaden. Nur einmal je Spiel.` : `After ${NUKE.delay} s it destroys everything within ${metres(NUKE.r, l)}, your own units too. The blast wave (${metres(NUKE.wave.r, l)}) hits every unit for ${NUKE.wave.dmg} damage. Only once per match.`}</div>`;
  if (key === 'emp') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-note">${l === 'de' ? `Schlägt nach ${EMP.delay} s ein und wirkt ${EMP.secs} s: alle Einheiten im Kreis (Radius ${metres(EMP.r, l)}) sind 75 % langsamer, Javelins feuern nicht. ${RT.empCool / 60} s Abklingzeit.` : `Hits after ${EMP.delay} s and lasts ${EMP.secs} s: every unit in the circle (radius ${metres(EMP.r, l)}) is 75 % slower, Javelins cannot fire. ${RT.empCool / 60} s cooldown.`}</div>`;
  const s = cardStats(key, research, faction, level), base = cardStats(key, research.spot ? { spot: research.spot } : {}); // the plain number of the same mode: a value of the new "Classic" is no bonus
  if (!s) return '';
  if (key === 'med' || key === 'rad') { // no weapon: the tip shows what the truck does instead of a damage of 0
    const de = l === 'de', u = UNITS[key];
    return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(descText(key, l, research, faction, s))}</div>` +
      (key === 'med' ? row(de ? 'Heilung' : 'Healing', `${fmt(u.heal * (research.lazarett ? LAZ.heal : 1), l)} ${de ? 'Leben/s' : 'HP/s'}`, undefined, 'heal') + (research.spot ? row(de ? 'Heilt gleichzeitig' : 'Heals at once', de ? `${u.targets} Einheiten` : `${u.targets} units`, undefined, 'heal') : '') : row('Radar', de ? `Umdrehung alle ${RADAR.period} s` : `a turn every ${RADAR.period} s`, undefined, 'radar')) +
      up(t.hp, 'hp') + armor() + up(t.range, 'range') + up(t.speed, 'speed') + row(t.oil, `${fmt(s.fuel, l)} ${t.unitOil}`, undefined, 'oil') + row(t.targets, de ? 'greift nie an' : 'never attacks', undefined, 'ground');
  }
  if (key === 'spw') { // no weapon: what it does as a spawn point
    const de = l === 'de', s1 = (v) => `${v / 60} ${t.s}`;
    return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key])}</div>` +
      row(de ? 'Aufbau / Abbau' : 'Set up / pack up', `${s1(SPW.up)} / ${s1(SPW.down)}`, undefined, 'reload') + row(de ? 'Spawnt dort' : 'Spawns there', de ? `${SPW.places} Plätze je ${SPW.every / 60} s` : `${SPW.places} places per ${SPW.every / 60} s`) +
      row(de ? 'Abstand zum Gegner' : 'Distance to enemies', `${de ? 'mind.' : 'min.'} ${m(SPW.foe)}`, undefined, 'range') + up(t.hp, 'hp') + armor() + up(t.speed, 'speed') + row(t.oil, `${fmt(s.fuel, l)} ${t.unitOil}`, undefined, 'oil') +
      row(de ? 'Anzahl' : 'Number', de ? `einer, nach Verlust ${SPW.lock / 60} s Sperre` : `one, ${SPW.lock / 60} s wait after a loss`) + (chipPrice(key, faction) ? chips() : '');
  }
  if (key === 'bmb') { // no gun: the numbers of its carpet of bombs instead
    const de = l === 'de';
    return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key])}</div>` + row(t.dmg, `${BMB.carpet} × ${fmt(BMB.dmg * dm, l)}`, undefined, 'dmg', 'dmg') + row(t.splash, m(BMB.splash), undefined, 'splash') +
      up(t.hp, 'hp') + armor() + pen() + row(de ? 'Nachladen am Boden' : 'Reload on the ground', `${BMB.load} ${t.s}`, undefined, 'reload') + up(t.speed, 'speed') + row(t.oil, `${fmt(s.fuel, l)} ${t.unitOil}`, undefined, 'oil') + row(t.targets, de ? 'nur Bodeneinheiten' : 'ground units only', undefined, 'ground') + chips();
  }
  if (key === 'tun') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key].replace('100', fmt(s.hp, l)))}</div>` + row(l === 'de' ? 'Länge' : 'Length', `${metres(200, l, true)} ${l === 'de' ? 'bis' : 'to'} ${metres(3000, l)}`, undefined, 'len') + row(`${l === 'de' ? 'Preis je' : 'Price per'} ${metres(100, l)}`, '5.000');
  if (key === 'dar') { // the numbers of its four missiles
    const de = l === 'de', M = UNITS.dar.cruise;
    return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key])}</div>` +
      row(t.dmg, `${M.n} × ${fmt(s.dmg, l)}`, undefined, 'dmg', 'dmg') + row(t.splash, m(M.splash), undefined, 'splash') +
      up(t.hp, 'hp') + armor() + pen() + up(t.range, 'range') + row(de ? 'Mindestreichweite' : 'Minimum range', m(UNITS.dar.min), undefined, 'range') + row(de ? 'Abstand / Nachladen' : 'Between / reload', `${fmt(s.cd, l)} ${t.s} / ${fmt(M.load, l)} ${t.s}`, undefined, 'reload') + up(t.speed, 'speed') +
      row(t.oil, `${fmt(s.fuel, l)} ${t.unitOil}`, undefined, 'oil') + row(t.targets, de ? 'Boden und Luft, Fahrzeuge und Stellungen zuerst' : 'ground and air, vehicles and emplacements first', undefined, 'ground') + chips();
  }
  if (key === 'bab') { // no gun: the numbers of its salvo
    const de = l === 'de', R = UNITS.bab.rockets;
    return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key])}</div>` +
      row(t.dmg, `${R.n} × ${fmt(s.dmg, l)}`, undefined, 'dmg', 'dmg') + row(t.splash, m(R.splash), undefined, 'splash') + row(de ? 'Streuung' : 'Scatter', `${t.radius} ${m(R.scatter)}`, undefined, 'range') +
      up(t.hp, 'hp') + armor() + pen() + up(t.range, 'range') + row(de ? 'Salve / Nachladen' : 'Salvo / reload', `${fmt(R.n * R.gap, l)} ${t.s} / ${fmt(R.load, l)} ${t.s}`, undefined, 'reload') + up(t.speed, 'speed') +
      row(t.oil, `${fmt(s.fuel, l)} ${t.unitOil}`, undefined, 'oil') + row(t.targets, t[s.hits], undefined, HITS_ICON[s.hits]);
  }
  if (key === 'wire') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key])}</div>` + row(l === 'de' ? 'Länge' : 'Length', metres(200, l), undefined, 'len');
  // MG nest, anti-tank gun and air defense: what the two upgrades on the field give and cost (a heading row, then one row per level)
  const stage = (n) => cardStats(key, { spot: research.spot }, undefined, n), stages = (FORT_STATS[key] || (research.spot && FORT_STATS_ALT[key])) && !level ? row(l === 'de' ? 'Ausbau' : 'Upgrade', l === 'de' ? 'Schaden / Reichweite' : 'damage / range') + [2, 3].map((n) => row(`${l === 'de' ? 'Stufe' : 'Level'} ${n} · ${priceK(fortPrice(key, n).up, l)} $`, `${fmt(stage(n).dmg, l)} / ${m(stage(n).range)}`)).join('') : '';
  if (key === 'tex') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(descText(key, l, research, faction, s))}</div>` + row(t.hp, fmt(s.hp, l), fmt(base.hp, l), 'hp') + armor();
  if (UNITS[key]?.block) return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key])}</div>` + row(t.hp, fmt(s.hp, l), fmt(base.hp, l), 'hp');
  if (key === 'camp') return `<div class="ct-name">${esc(cardName(key, l))}</div><div class="ct-desc">${esc(DESC[l][key])}</div>` + row(t.hp, fmt(s.hp, l), fmt(base.hp, l), 'hp') + armor() + row(l === 'de' ? 'Sammelreichweite' : 'Gathering range', m(s.range), undefined, 'range');
  const html = `<div class="ct-name">${esc(cardName(key, l))}</div>` + (DESC[l][key] ? `<div class="ct-desc">${esc(key === 'erp' ? DESC[l][key].replace('250', extortPer({ research: [research] }, 0)) : descText(key, l, research, faction, s))}</div>` : '') +
    up(t.dmg, 'dmg') + splash + up(t.hp, 'hp') + armor() + pen() + up(t.cd, 'cd', ` ${t.s}`) +
    up(t.range, 'range') + ((key === 'btr' || key === 'pkr') ? row(l === 'de' ? 'Seiten-MGs (je 90°)' : 'Side guns (90° each)', `${fmt(BTR.side.d * dm, l)} / ${fmt(BTR.side.cd, l)} ${t.s} · ${m(BTR.side.r)}`, undefined, 'dmg') : '') + (key === 'vos' ? row(l === 'de' ? 'Raketen' : 'Rockets', `${UNITS.vos.pods.n} × ${fmt(UNITS.vos.pods.d * dm, l)} / ${fmt(UNITS.vos.pods.cd, l)} ${t.s} (${t.radius} ${m(UNITS.vos.pods.splash)})`, undefined, 'dmg') : '') + (s.min ? row(t.minr, m(s.min), undefined, 'minr') : '') + (s.speed ? up(t.speed, 'speed') : '') + (key === 'rek' ? row(l === 'de' ? 'Trupp' : 'Squad', `${(research.wehr ? REK.offWehr : REK.off).length} ${l === 'de' ? 'Mann je Karte' : 'men per card'}`, research.wehr ? REK.off.length : undefined, 'place') : '') + (s.fuel ? row(t.oil, `${fmt(s.fuel, l)} ${t.unitOil}${WEAPONS[key]?.burn ? (l === 'de' ? ' beim Schießen' : ' while shooting') : ''}${s.burn ? ` + ${fmt(s.burn, l)} ${l === 'de' ? 'beim Schießen' : 'while shooting'}` : ''}`, undefined, 'oil') : '') + row(t.targets, t[s.hits], undefined, HITS_ICON[s.hits]);
  const scrap = () => row(l === 'de' ? 'Schrott' : 'Scrap', fmt(unitScrap(key, faction, research), l), fmt(research.spot ? unitScrap(key, 'freedom', { spot: research.spot }) : scrapPrice(key), l), 'scrap');
  return html + fitRows + stages + (HELIS.has(key) ? row(l === 'de' ? 'Deckt auf, auch hinter Häusern' : 'Uncovers, behind houses too', m(HELI_SIGHT.r)) : '') + (chipPrice(key, faction) ? chips() : '') + (scrapPrice(key) ? scrap() : ''); // tier III and IV: the chips come on top of the price (rt-cards.js)
}

const B = {
  de: { price: "Preis", next: "Nächster Preis", pay: "Lohn pro Arbeiter", count: "Arbeiter", step: "Jeder weitere Arbeiter", pct: "% teurer", level: "Stufe", out: "Förderung", outAll: "Förderung je Stufe", up: "Nächster Ausbau", sell: "Verkaufspreis", perOil: "je Öl", built: "Gebaut", yes: "ja", no: "nein", maxed: "voll ausgebaut", fn: "Funktion", later: "folgt später", unitOil: "Öl/s", unitMoney: "$/s" },
  en: { price: "Price", next: "Next price", pay: "Pay per worker", count: "Workers", step: "Every further worker", pct: "% dearer", level: "Level", out: "Output", outAll: "Output per level", up: "Next upgrade", sell: "Sale price", perOil: "per oil", built: "Built", yes: "yes", no: "no", maxed: "fully upgraded", fn: "Function", later: "comes later", unitOil: "oil/s", unitMoney: "$/s" },
};

/** Pop of a building card (worker, oil tower, chip factory, research center, satellite station); ctx = the state of the yard menu. */
export function buildTip(key, lang, ctx = {}) {
  const l = lang === "de" ? "de" : "en", b = B[l], y = yardText(l);
  const row = (k, v) => `<div class="ct-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
  if (key === "hq") return `<div class="ct-name">${esc(y.hqName)}</div><div class="ct-desc">${l === "de" ? "Klick öffnet die Forschung." : "Click to open the research."}</div>`;
  const name = (key === "worker" ? y.worker : y[key]); // (the base artillery is one of them: y.gun)
  if (!name) return "";
  const head = `<div class="ct-name">${esc(name)}</div>`;
  if (key === "worker") {
    const n = ctx.workers || 0;
    return head + row(b.pay, facMods(ctx.faction).workerOil ? `+${Math.round(facMods(ctx.faction).workerOil * 100)} % ${l === "de" ? "Öl" : "oil"}` : `+${num((ctx.alt ? RT.altWorkerPay[ctx.faction] : undefined) ?? RT.workerPay, l)} ${b.unitMoney}`) + row(b.count, `${n}/${RT.maxWorkers}`) + (n >= RT.maxWorkers ? "" : row(b.next, `${num(workerPrice(n - (ctx.free || 0), ctx.faction, !!ctx.alt), l)} $`)) + row(b.step, `${(Math.round(((facMods(ctx.faction).workerStep || RT.workerStep) - 1) * 1000) / 10).toLocaleString(l)} ${b.pct}`);
  }
  if (key === 'gun') return `<div class="ct-name">${esc(y.gun)}</div>` + row(l === 'de' ? 'Preis' : 'Price', `${num(BASE_GUN.cost, l)} $`) + row(l === 'de' ? 'Gebaut' : 'Built', `${ctx.guns || 0}/${BASE_GUN.max}`) + row(l === 'de' ? 'Schutz' : 'Protection', l === 'de' ? 'unverwundbar' : 'cannot be hurt') +
    row(l === 'de' ? 'Schaden' : 'Damage', `${UNITS.mor.d}`) + row(l === 'de' ? 'Reichweite' : 'Range', metres(RANGE_ALT.mor * 34, l)) + `<div class="ct-desc">${l === 'de' ? 'Artillerie an deiner Basis. Sie ist unverwundbar und schießt auf Gegner, die dein Lager sieht. Auf kurze Entfernung schießt sie nicht.' : 'Artillery at your base. It cannot be hurt and fires at enemies your side sees. It does not fire at short range.'}</div>`;
  if (key === "oil") {
    const lv = ctx.oilLv || 0, cost = lv < facMods(ctx.faction).oilMax ? oilCostOf(ctx.faction, ctx.alt)[lv] : undefined, rates = oilRatesOf(ctx.faction, ctx.alt);
    return head + row(b.level, lv > 0 ? `${lv}/${facMods(ctx.faction).oilMax}` : "0") + row(b.out, `${lv > 0 ? rates[lv] : 0} ${b.unitOil}`) + row(b.outAll, rates.slice(1, facMods(ctx.faction).oilMax + 1).join(" / ") + " " + b.unitOil) +
      row(b.up, cost === undefined ? b.maxed : `${num(cost, l)} $`) + row(b.sell, `${num(RT.oilPrice * oilSellOf(ctx.faction, ctx.alt), l)} $ ${b.perOil}`);
  }
  if (key === 'air') { const lv = ctx.air ? 1 + (ctx.airLv || 0) : 0; return head + row(l === 'de' ? 'Stufe' : 'Level', `${lv}/${1 + RT.airMax}`) + row(l === 'de' ? 'Rabatt' : 'Discount', `${5 * lv} % ${l === 'de' ? 'auf alle Lufteinheiten' : 'on all air units'}`) + (!ctx.air ? row(b.price, `${num(ctx.prices?.air ?? RT.buildCost.air, l)} $`) : (ctx.airLv || 0) >= RT.airMax ? '' : row(b.up, `${num(RT.airCost, l)} $`)); }
  if (key === 'fact') { const lv = ctx.factLv || 0; return head + row(l === 'de' ? 'Stufe' : 'Level', `${lv}/${RT.factMax}`) + row(l === 'de' ? 'Rabatt' : 'Discount', `${5 * lv} % ${l === 'de' ? 'auf alle Bodenfahrzeuge' : 'on all ground vehicles'}`) + (!ctx.fact && !lv ? row(b.price, `${num(ctx.prices?.fact ?? RT.buildCost.fact, l)} $`) : lv >= RT.factMax ? '' : row(b.up, `${num(RT.factCost[lv], l)} $`)); }
  if (key === 'meth') { const lv = ctx.meth ? ctx.methLv || 1 : 0, at = lv || 1, cost = lv ? RT.methCost[lv] : RT.buildCost.meth; return head + row(b.level, `${lv}/${RT.methMax}`) + row(l === 'de' ? 'Ein Splitter alle' : 'One shard every', `${num(RT.shardTicks[at] / 60, l)} s`) + row(l === 'de' ? 'Unterhalt' : 'Upkeep', `${num(RT.methUpkeep[at], l)} $/s`) + (lv >= RT.methMax ? '' : row(lv ? b.up : b.price, `${num(cost, l)} $`)); }
  if (key === 'chip') { const lv = ctx.chipLv || 0, cost = RT.chipCost[lv], out = (n) => (RT.chipRate[n] * facMods(ctx.faction).chipMul).toLocaleString(l === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 3 }), ps = l === 'de' ? 'Chips/s' : 'chips/s'; return head + row(b.level, `${lv}/${RT.chipCost.length}`) + row(b.out, `${out(lv)} ${ps}`) + (cost === undefined ? '' : row(l === 'de' ? 'Nächste Stufe' : 'Next level', `${out(lv + 1)} ${ps}`) + row(lv ? b.up : b.price, `${num(cost, l)} $`)); }
  return head + row(b.price, `${num(ctx.prices?.[key] ?? RT.buildCost[key], l)} $`) + row(b.built, ctx[key] ? b.yes : b.no) + row(b.fn, key === 'sat' ? (l === 'de' ? `GNSS-Lizenz, ${num(ctx.gnssCost ?? RT.gnssCost, l)} $/s` : `GNSS licence, ${num(ctx.gnssCost ?? RT.gnssCost, l)} $/s`) : key === 'lab' ? (l === 'de' ? `${ctx.faction ? `${nodesOf(ctx.faction).filter((x) => !x.hide).length} ` : ''}Forschungen (anklicken)` : `${ctx.faction ? `${nodesOf(ctx.faction).filter((x) => !x.hide).length} ` : ''}${ctx.faction ? 'researches' : 'Researches'} (click)`) : b.later);
}
