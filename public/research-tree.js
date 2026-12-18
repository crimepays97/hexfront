// research-tree.js - the research trees of the factions (Bene 18.12.2026, concept NoMansTable-Forschung-Konzept.pdf). Pure data and rules, no DOM, no three.
// Every faction has its own tree of three tiers (I needs nothing, II needs tier I of its branch, III needs what `req` names); in each tree two tier-III tops are a fork:
// only one of them can be researched (final). Eight researches are open to all factions (COMMON). AURORA has only the common ones until it has units of its own.
// The numbers are the concept's start values, not balanced yet. Effects sit in sim.js (statsFor, hpFactor), rt.js (income, oil, limits) and houses.js.
const n = (k, br, t, c, req, nm, wh, fork, extra) => ({ k, br, t, c, req, nm, wh, fork, ...extra });

/** Open to every faction. `not`: factions that cannot use it. t = tier (research time 20 / 30 / 45 s). */
export const COMMON = [
  n('kevlar', 'all', 1, 500_000, [], ['Kevlar-Weste', 'Kevlar vest'], ['Infanterie +20 % Leben', 'Infantry +20 % health']),
  n('armor', 'all', 1, 750_000, [], ['Aktivpanzerung', 'Active armor'], ['Fahrzeuge +20 % Leben', 'Vehicles +20 % health']),
  n('stim', 'all', 1, 500_000, [], ['Doping', 'Stimulants'], ['Arbeiter +25 % Einkommen. Ohne Arbeiter wertlos.', 'Workers +25 % income. Worthless without workers.'], undefined, { not: ['cartel'] }),
  n('opec', 'all', 1, 1_000_000, [], ['OPEC-Deal', 'OPEC deal'], ['Ölförderung +50 %', 'Oil output +50 %'], undefined, { not: ['krasny'] }),
  n('fort2', 'all', 1, 600_000, [], ['Befestigung Stufe 2', 'Fortification level 2'], ['Mörser, MG-Nester, Panzerabwehr auf Stufe 2', 'Mortars, MG nests, anti-tank on level 2']),
  n('fort3', 'all', 2, 1_200_000, ['fort2'], ['Befestigung Stufe 3', 'Fortification level 3'], ['Mörser, MG-Nester, Panzerabwehr auf Stufe 3', 'Mortars, MG nests, anti-tank on level 3']),
  n('supply', 'all', 1, 600_000, [], ['Nachschubkette', 'Supply chain'], ['Bestell-Limit +4 Plätze (30 → 34). Nur mit vollem Limit sinnvoll.', 'Deployment limit +4 places (30 → 34). Only useful with a full limit.']),
  n('radio', 'all', 1, 200_000, [], ['Funkaufklärung', 'Signals intelligence'], ['Zeigt die zwei Taktiken des Gegners und deren Abklingzeit.', 'Shows the enemy’s two tactics and their cooldowns.']),
  n('stab', 'all', 1, 600_000, [], ['Eingespielter Stab', 'Seasoned staff'], ['Alle Taktik-Abklingzeiten −25 %.', 'All tactics cooldowns −25 %.']),
  n('splitter', 'all', 1, 500_000, [], ['Splitterschutz', 'Splinter protection'], ['Eigene Einheiten nehmen 30 % weniger Flächenschaden aus Luftschlag, Artillerie und Atom; EMP verlangsamt nur noch um 50 %.', 'Own units take 30 % less area damage from air strike, artillery and nuke; EMP slows by 50 % only.']),
];

/** The branches (rows) of each tree: id, German and English name. */
export const BRANCHES = {
  all: [['all', 'Allgemein', 'General']],
  aegis: [['tech', 'Technik & Wirtschaft', 'Technology & economy'], ['med', 'Lazarett', 'Field hospital'], ['inf', 'Infanterie & Waffen', 'Infantry & weapons'], ['tank', 'Panzer', 'Armour'], ['air', 'Luft (Flugplatz)', 'Air (airfield)']],
  cartel: [['street', 'Straße & Häuser', 'Street & houses'], ['hoard', 'Hort & Fracht', 'Hoard & freight'], ['fight', 'Straßenkampf', 'Street fighting'], ['veh', 'Fahrzeuge', 'Vehicles'], ['capo', 'Capo & Militär', 'Capo & military']],
  krasny: [['oil', 'Ölmacht', 'Oil power'], ['fire', 'Feuerkraft', 'Firepower'], ['inf', 'Infanterie & Spezial', 'Infantry & specialists'], ['bigA', 'Weiche A: Atom', 'Fork A: Atom'], ['bigB', 'Weiche B: Walze', 'Fork B: Steamroller']],
  freedom: [['scrap', 'Schrott & Werkstatt', 'Scrap & workshop'], ['folk', 'Volk & Tross', 'People & train'], ['tunnel', 'Tunnel & Täuschung', 'Tunnels & deception'], ['guer', 'Guerilla', 'Guerrilla']],
};

export const TREES = {
  aegis: [
    n('fabrik', 'tech', 1, 350_000, [], ['Fertigungsautomatisierung', 'Production automation'], ['Chipfabrik +30 % Chips pro Sekunde. Lohnt ab Chipfabrik Stufe 3.', 'Chip factory +30 % chips per second. Pays from chip factory level 3.']),
    n('liefer', 'tech', 2, 600_000, ['fabrik'], ['Lieferverträge', 'Supply contracts'], ['Alle Chip-Preise der Karten −15 %.', 'All chip prices of the cards −15 %.']),
    n('uplink', 'tech', 3, 800_000, ['liefer'], ['Satelliten-Uplink', 'Satellite uplink'], ['GNSS-Lizenz −40 % (5.000 → 3.000 $/s), Umschaltsperre 60 → 30 s.', 'GNSS licence −40 % (5,000 → 3,000 $/s), switching lock 60 → 30 s.']),
    n('lazarett', 'med', 1, 350_000, [], ['Feldlazarett', 'Field hospital'], ['Sanitäts-LKW heilt 60 statt 40 HP/s, Reichweite 400 → 500.', 'Medic truck heals 60 instead of 40 HP/s, range 400 → 500.']),
    n('sanis', 'med', 2, 600_000, ['lazarett'], ['Kampfsanitäter', 'Combat medics'], ['Infanterie regeneriert 3 HP/s, wenn sie 5 s nicht getroffen wurde.', 'Infantry regenerates 3 HP/s when not hit for 5 s.']),
    n('combat', 'inf', 1, 250_000, [], ['Taktisches Training', 'Tactical training'], ['Sturmsoldat +100 Reichweite, +10 Tempo.', 'Assault trooper +100 range, +10 speed.']),
    n('javblock', 'inf', 2, 500_000, ['combat'], ['Javelin Block II', 'Javelin Block II'], ['Javelin +25 % Schaden, +150 Reichweite. Nur gegen Fahrzeuge sinnvoll.', 'Javelin +25 % damage, +150 range. Only useful against vehicles.']),
    n('feuerleit', 'tank', 1, 400_000, [], ['Feuerleitrechner', 'Fire control computer'], ['Kampfpanzer und Mastodon laden 10 % schneller nach.', 'Main battle tank and Mastodon reload 10 % faster.']),
    n('era', 'tank', 2, 600_000, ['feuerleit'], ['Reaktivpanzerung (ERA)', 'Reactive armor (ERA)'], ['Kampfpanzer und Mastodon nehmen 25 % weniger Schaden von Javelin, Panzerfaust, RPG und Panzerabwehr.', 'Main battle tank and Mastodon take 25 % less damage from Javelin, Panzerfaust, RPG and anti-tank.']),
    n('stahl', 'tank', 3, 1_400_000, ['feuerleit', 'era'], ['Schwerer Stahl', 'Heavy steel'], ['Mastodon +25 % Leben und +20 % Splash-Radius, Kampfpanzer +15 % Leben.', 'Mastodon +25 % health and +20 % splash radius, main battle tank +15 % health.'], 'top'),
    n('logistik', 'air', 1, 300_000, [], ['Flugplatz-Logistik', 'Airfield logistics'], ['Bomber laden in 3 statt 5 s nach.', 'Bombers reload in 3 instead of 5 s.']),
    n('luftkampf', 'air', 2, 500_000, ['logistik'], ['Luftkampfprogramm', 'Air combat programme'], ['Mosquito und Cobra +20 % Schaden gegen Luftziele, +15 % Leben.', 'Mosquito and Cobra +20 % damage against air targets, +15 % health.']),
    n('herrschaft', 'air', 3, 1_500_000, ['logistik', 'luftkampf'], ['Luftherrschaft', 'Air supremacy'], ['Bombenteppich 12 statt 8 Bomben, Mosquito und Cobra +10 % Tempo. Braucht Flugplatz-Ausbau (3 Landeplätze).', 'Bomb carpet 12 instead of 8 bombs, Mosquito and Cobra +10 % speed. Needs airfield upgrades (3 landing places).'], 'top'),
  ],
  cartel: [
    n('schmier', 'street', 1, 400_000, [], ['Schmiergeld-Netz', 'Bribe network'], ['+60 $/s je gehaltenem Haus (höchstens +3.000 $/s).', '+60 $/s per held house (at most +3,000 $/s).']),
    n('erpresserring', 'street', 2, 450_000, ['schmier'], ['Erpresserring', 'Racketeering ring'], ['Schutzgelderpresser kassieren 280 statt 200 $/s.', 'Racketeers collect 280 instead of 200 $/s.']),
    n('pakt', 'street', 3, 900_000, ['erpresserring'], ['Hausbesitzer-Pakt', 'Landlord pact'], ['Gegner brauchen 4,5 statt 3 s, um deine Häuser einzunehmen, du nur 2 s.', 'Enemies need 4.5 instead of 3 s to take your houses, you only 2 s.']),
    n('konto', 'hoard', 1, 500_000, [], ['Schwarzgeld-Konto', 'Black money account'], ['Zins: +0,15 % des Kontostands pro Sekunde, höchstens +2.000 $/s.', 'Interest: +0.15 % of the balance per second, at most +2,000 $/s.']),
    n('fracht', 'hoard', 2, 300_000, ['konto'], ['Doppelte Fracht', 'Double freight'], ['Diamantensplitter des Schmugglers sind beim Durchbruch 50 % mehr wert (15.000 statt 10.000 $), +10 Tempo.', "The smuggler's diamond shards are worth 50 % more on breakthrough (15,000 instead of 10,000), +10 speed."]),
    n('pax', 'hoard', 3, 1_200_000, ['erpresserring', 'konto'], ['Pax Mafiosa', 'Pax Mafiosa'], ['Erpresser 400 $/s, Schmiergeld +100 $/s je Haus, Zins bis +3.000 $/s.', 'Racketeers 400 $/s, bribes +100 $/s per house, interest up to +3,000 $/s.'], 'top'),
    n('diy', 'fight', 1, 250_000, [], ['Handfeuerwaffen DIY', 'DIY firearms'], ['Hoodlum +20 % Feuerrate.', 'Hoodlum +20 % fire rate.']),
    n('westen', 'fight', 2, 300_000, ['diy'], ['Schwarzmarkt-Westen', 'Black market vests'], ['Hoodlum, Schmuggler, Erpresser und Biker +30 % Leben.', 'Hoodlum, smuggler, racketeer and biker +30 % health.']),
    n('koks', 'veh', 1, 300_000, [], ['Auf Koks', 'On coke'], ['Alle Einheiten +20 % Tempo.', 'All units +20 % speed.']),
    n('kuh', 'veh', 2, 400_000, ['koks'], ['Kuhfänger & Platten', 'Bull bars & plates'], ['Narco-Pickup +35 % Leben, Biker +25 % Leben.', 'Narco pickup +35 % health, biker +25 % health.']),
    n('capo', 'capo', 2, 500_000, [], ['Capo-Dekret', 'Capo decree'], ['Boss gibt +30 % Einkommen (statt 20) und +20 % Feuerrate (statt 15); Leibwache 5 → 7 Hoodlum.', 'Boss gives +30 % income (instead of 20) and +20 % fire rate (instead of 15); guard 5 → 7 hoodlums.']),
    n('junta', 'capo', 3, 1_300_000, ['capo', 'kuh'], ['Narco-Junta', 'Narco junta'], ['Búfalo, Matador und Halcón: +20 % Leben, −15 % Preis.', 'Búfalo, Matador and Halcón: +20 % health, −15 % price.'], 'top'),
  ],
  krasny: [
    n('motoren', 'oil', 1, 450_000, [], ['Sparsame Motoren', 'Economical engines'], ['Ölverbrauch aller Fahrzeuge −20 %.', 'Oil use of all vehicles −20 %.']),
    n('opec', 'oil', 2, 750_000, ['motoren'], ['OPEC-Deal', 'OPEC deal'], ['Ölförderung +50 %.', 'Oil output +50 %.'], undefined, { only: ['krasny'] }),
    n('gazprom', 'oil', 3, 1_000_000, ['opec'], ['Gazprom-Aktien', 'Gazprom shares'], ['+800 $/s für jede Stufe des Bohrturms.', '+800 $/s for every level of the oil tower.']),
    n('napalm', 'fire', 1, 250_000, [], ['Napalm', 'Napalm'], ['Scorcher und Lobster +25 % Schaden.', 'Scorcher and Lobster +25 % damage.']),
    n('lader', 'fire', 2, 600_000, ['napalm'], ['Automatlader', 'Autoloader'], ['Zar lädt 12 % schneller, BTR-97 schießt 10 % schneller.', 'Zar reloads 12 % faster, BTR-97 fires 10 % faster.']),
    n('thermo', 'fire', 3, 800_000, ['napalm'], ['Thermobarische Ladung', 'Thermobaric charge'], ['Lobster-Flamme: Splash 50 → 80 %, Radius +30.', 'Lobster flame: splash 50 → 80 %, radius +30.']),
    n('wehr', 'inf', 1, 400_000, [], ['Wehrpflicht-Dekret', 'Conscription decree'], ['Rekruten-Trupp: 4 statt 3 Mann je Karte, gleicher Preis.', 'Recruit squad: 4 instead of 3 men per card, same price.']),
    n('speznas', 'inf', 2, 450_000, ['wehr'], ['Speznas-Schule', 'Spetsnaz school'], ['Elitesoldat: Salve 4 statt 3 Schuss; Ochotnik lädt in 4,5 statt 5,5 s nach.', 'Elite soldier: burst of 4 instead of 3 shots; Ochotnik reloads in 4.5 instead of 5.5 s.']),
    n('raketen', 'inf', 3, 900_000, [], ['Raketenschule', 'Rocket school'], ['Babushka lädt in 7,5 statt 10 s nach, Vostok-7 feuert 6 statt 4 Raketen, K2-Volga alle 16 statt 20 s.', 'Babushka reloads in 7.5 instead of 10 s, Vostok-7 fires 6 instead of 4 rockets, K2 Volga every 16 instead of 20 s.']),
    n('warhead', 'bigA', 3, 1_200_000, ['raketen'], ['Atomares Arsenal', 'Atomic arsenal'], ['K2-Volga trägt einen Atomsprengkopf, Fallout 15 s.', 'K2 Volga carries an atomic warhead, fallout 15 s.'], 'top'),
    n('walze', 'bigB', 3, 1_100_000, ['lader', 'motoren'], ['Ölwalze', 'Oil steamroller'], ['Zar, BTR-97, Lobster und Babushka +20 % Leben und +10 % Tempo, aber +25 % Ölverbrauch.', 'Zar, BTR-97, Lobster and Babushka +20 % health and +10 % speed, but +25 % oil use.'], 'top'),
  ],
  freedom: [
    n('schrott', 'scrap', 1, 300_000, [], ['Schrottplatz-Netz', 'Scrapyard network'], ['Sammeltempo +50 % (10 → 15 Schrott je 0,1 s je Einheit am Wrack).', 'Collecting speed +50 % (10 → 15 scrap per 0.1 s per unit at a wreck).']),
    n('recycling', 'scrap', 2, 400_000, ['schrott'], ['Recycling-Werkstatt', 'Recycling workshop'], ['Infanterie macht 0,2 statt 0,1 Schrott/s; Wracks geben +25 % Schrott.', 'Infantry makes 0.2 instead of 0.1 scrap/s; wrecks give +25 % scrap.']),
    n('koenige', 'scrap', 3, 1_200_000, ['recycling'], ['Schrottkönige', 'Scrap kings'], ['Fahrzeug-Karten kosten 25 % weniger Schrott, Wracks geben +50 % Schrott, Panzerkarre und Planierpanzer +10 % Schaden.', 'Vehicle cards cost 25 % less scrap, wrecks give +50 % scrap, Panzerkarre and Planierpanzer +10 % damage.'], 'top'),
    n('recruit', 'folk', 1, 500_000, [], ['Anwerbekampagne', 'Recruitment drive'], ['Alle Einheitenkarten −15 % (Geld, Chips, Schrott).', 'All unit cards −15 % (money, chips, scrap).']),
    n('kav', 'folk', 2, 350_000, ['recruit'], ['Kavallerie-Ausbildung', 'Cavalry training'], ['Berittener Guerillero: Pferd +60 Leben (300 → 360), +10 % Tempo.', 'Mounted guerrilla: horse +60 health (300 → 360), +10 % speed.']),
    n('volk', 'folk', 3, 1_200_000, ['recruit', 'kav'], ['Volksheer', 'People’s army'], ['Guerillero, Molotow, Panzerfaust, Heckenschütze +25 % Leben und +10 % Tempo.', 'Guerrilla, Molotov, Panzerfaust, Hedge sniper +25 % health and +10 % speed.'], 'top'),
    n('stuetz', 'tunnel', 1, 250_000, [], ['Stützbalken', 'Support beams'], ['Tunneleingang 400 statt 100 Leben, Gräber 75 statt 50 Länge/s.', 'Tunnel entrance 400 instead of 100 health, digger 75 instead of 50 length/s.']),
    n('tarn', 'tunnel', 2, 500_000, ['stuetz'], ['Tarnnetze', 'Camouflage nets'], ['Gegner sehen Rebellen-Infanterie erst auf 80 % der Sichtweite.', 'Enemies see Rebel infantry only at 80 % of their sight.']),
    n('spreng', 'tunnel', 3, 800_000, ['tarn'], ['Sprengfallen', 'Booby traps'], ['Eigene Fahrzeugwracks explodieren einmal, wenn ein Gegner näher als 100 kommt: 300 Schaden.', 'Own vehicle wrecks explode once when an enemy comes closer than 100: 300 damage.']),
    n('molo', 'guer', 1, 250_000, [], ['Molotow II', 'Molotov II'], ['Brandfläche 25 statt 15 HP/s, 7 statt 5 s.', 'Fire patch 25 instead of 15 HP/s, 7 instead of 5 s.']),
    n('schule', 'guer', 2, 350_000, ['molo'], ['Scharfschützen-Schule', 'Sniper school'], ['Heckenschütze +100 Reichweite (1.100 → 1.200), +20 % Schaden.', 'Hedge sniper +100 range (1,100 → 1,200), +20 % damage.']),
    n('platten', 'guer', 3, 700_000, [], ['Platten aus Wracks', 'Plates from wrecks'], ['Panzerkarre, Planierpanzer und DIY-Heli +20 % Leben.', 'Panzerkarre, Planierpanzer and DIY helicopter +20 % health.']),
  ],
};

const ALL = new Map(); // key -> the node as the concept lists it for a faction without an override
for (const nd of COMMON) ALL.set(nd.k, nd);
for (const list of Object.values(TREES)) for (const nd of list) if (!ALL.has(nd.k)) ALL.set(nd.k, nd);
/** Researches that need the weapons factory (concept section 6): the whole armour branch of Terra Firma, the autoloader and the oil steamroller of Krasny Vektor. */
export const NEEDS_BUILD = { // research -> [building, level]: the weapons factory ('fact', level 1 to 3) or the airfield ('air', built) must stand (Bene 18.12.2026)
  feuerleit: ['fact', 1], era: ['fact', 2], stahl: ['fact', 3], lader: ['fact', 1], walze: ['fact', 3],
  logistik: ['air', 1], luftkampf: ['air', 1], herrschaft: ['air', 1],
  pax: ['meth', 1], capo: ['meth', 1], junta: ['meth', 1], // the Cartel: its take-off is the drug lab (Bene 18.12.2026)
};
/** Factions that build the weapons factory and the airfield (all of them, the Cartel and the Rebels with their own improvised models and for 150,000 instead of 250,000). */
export const CHEAP_WORKS = ['cartel', 'freedom'];
export const WORKS_FACTIONS = ['aegis', 'krasny', 'aurora', 'cartel', 'freedom'];
/** Why a research is blocked by a missing building: '' | 'fact' | 'airf' | 'meth'. built: { fact: level, air: 0|1, meth: 0|1 }. */
export const buildBlock = (key, faction, built) => {
  const n = NEEDS_BUILD[key];
  if (!n || (n[0] === 'meth' ? faction !== 'cartel' : faction && !WORKS_FACTIONS.includes(faction))) return '';
  return (built?.[n[0]] ?? 0) >= n[1] ? '' : n[0] === 'fact' ? 'fact' : n[0] === 'air' ? 'airf' : 'meth';
};
export const RESEARCH_BASE = Object.fromEntries([...ALL.values()].map((nd) => [nd.k, nd.c])); // the base price of every key (RT.research)
export const RESEARCH_KEYS = [...ALL.keys()];

/** The nodes of a faction's page: the common ones that apply, then its tree. No faction (tutorial, tests): everything, with the first node of each key. */
export function nodesOf(faction) {
  if (!faction) return RESEARCH_KEYS.map((k) => ALL.get(k));
  const tree = TREES[faction] ?? [];
  const own = new Set(tree.map((nd) => nd.k));
  return [...COMMON.filter((nd) => !nd.not?.includes(faction) && !own.has(nd.k)), ...tree.filter((nd) => !nd.only || nd.only.includes(faction))];
}
export const nodeOf = (key, faction) => nodesOf(faction).find((nd) => nd.k === key) ?? (faction ? undefined : ALL.get(key));
/** Is the key on the page of the faction? (No faction: yes.) */
export const researchOpen = (key, faction) => !faction || !!nodeOf(key, faction);
/** Price of a research for a faction. */
export const researchCost = (key, faction) => nodeOf(key, faction)?.c ?? RESEARCH_BASE[key];
/** Research time in ticks: tier I 20 s, II 30 s, III 45 s. */
export const researchTime = (key, faction) => [0, 20, 30, 45][nodeOf(key, faction)?.t ?? 1] * 60;
/** Why a research cannot be started: '' (it can), 'req' (a precondition is missing), 'fork' (the other top was chosen). `have` = done and under way, `done` = researched. */
export function researchBlock(key, faction, done = {}, study = {}) {
  const nd = faction ? nodeOf(key, faction) : null;
  if (!nd) return '';
  const has = (k) => !!(done[k] || study[k]);
  if (nd.req.some((k) => !done[k])) return 'req'; // a precondition must be finished, not only under way
  if (nd.fork && nodesOf(faction).some((o) => o.fork === nd.fork && o.k !== key && has(o.k))) return 'fork';
  return '';
}
/** The other top of the fork of a node (or null). */
export const forkOther = (key, faction) => { const nd = nodeOf(key, faction); return nd?.fork ? nodesOf(faction).find((o) => o.fork === nd.fork && o.k !== key) ?? null : null; };
