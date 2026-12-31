// research-tree.js - the research trees of the factions (Bene 18.12.2026, concept NoMansTable-Forschung-Konzept.pdf). Pure data and rules, no DOM, no three.
// Every faction has its own tree of three tiers (I needs nothing, II needs tier I of its branch, III needs what `req` names); in each tree two tier-III tops are a fork:
// only one of them can be researched (final). No research is shared between factions any more (Bene 19.12.2026); COMMON only holds the hidden radio research (satellite station). AURORA has only the common ones until it has units of its own.
// The numbers are the concept's start values, not balanced yet. Effects sit in sim.js (statsFor, hpFactor), rt.js (income, oil, limits) and houses.js.
import { statIcon } from './stat-icons.js';
// the texts that differ by mode: `wh` is Endless Spawn, `alt` the new "Classic" (read through whOf). Numbers are plain here (this file is loaded before sim.js has its values); test/research-texts.test.ts holds them to the game.
const PAX_ALT = ['Zins bis +3.000 $/s\nAlle Einheiten: {Panzerung} +5', 'Interest up to +3,000 $/s\nAll units: {Armor} +5'];
const n = (k, br, t, c, req, nm, wh, fork, extra) => ({ k, br, t, c, req, nm, wh, fork, ...extra });

/** Open to every faction (Bene 19.12.2026: only the hidden radio research is left). `not`: factions that cannot use it. t = tier (research time 20 / 30 / 45 s). */
export const COMMON = [
  n('radio', 'all', 1, 100_000, [], ['Funkaufklärung', 'Signals intelligence'], ['Zeigt die zwei Taktiken des Gegners und deren Abklingzeit.', 'Shows the enemy’s two tactics and their cooldowns.'], undefined, { hide: true }), // researched in the satellite station, not in the tree (Bene 19.12.2026)
];

/** The branches (rows) of each tree: id, German and English name. */
export const BRANCHES = {
  all: [['all', 'Allgemein', 'General']],
  aegis: [['tech', 'Technik & Wirtschaft', 'Technology & economy'], ['med', 'Lazarett', 'Field hospital'], ['inf', 'Infanterie & Waffen', 'Infantry & weapons'], ['tank', 'Panzer', 'Armour'], ['air', 'Luft (Flugplatz)', 'Air (airfield)']],
  cartel: [['street', 'Straße & Häuser', 'Street & houses'], ['hoard', 'Hort & Fracht', 'Hoard & freight'], ['fight', 'Straßenkampf', 'Street fighting'], ['veh', 'Fahrzeuge', 'Vehicles'], ['capo', 'Capo & Militär', 'Capo & military']],
  krasny: [['oil', 'Ölmacht', 'Oil power'], ['fire', 'Feuerkraft', 'Firepower'], ['inf', 'Infanterie & Spezial', 'Infantry & specialists'], ['bigA', 'Weiche A: Atom', 'Fork A: Atom'], ['bigB', 'Weiche B: Walze', 'Fork B: Steamroller']],
  freedom: [['scrap', 'Schrott & Werkstatt', 'Scrap & workshop'], ['tunnel', 'Tunnel & Täuschung', 'Tunnels & deception'], ['guer', 'Guerilla', 'Guerrilla']],
};

export const TREES = {
  aegis: [
    n('fabrik', 'tech', 1, 175_000, [], ['Fertigungsautomatisierung', 'Production automation'], ['Chipfabrik +30 % Chips pro Sekunde.', 'Chip factory +30 % chips per second.']),
    n('liefer', 'tech', 2, 300_000, ['fabrik'], ['Lieferverträge', 'Supply contracts'], ['Alle Chip-Preise der Karten −15 %.', 'All chip prices of the cards −15 %.']),
    n('lazarett', 'med', 1, 175_000, [], ['Feldlazarett', 'Field hospital'], ['Sanitäts-LKW heilt 30 statt 20 HP/s\nReichweite 20,6 → 23,5 m', 'Medic truck heals 30 instead of 20 HP/s\nRange 20.6 → 23.5 m'], undefined, { alt: ['Sanitäts-LKW heilt 30 statt 20 HP/s\nReichweite 40 → 42,9 m', 'Medic truck heals 30 instead of 20 HP/s\nRange 40 → 42.9 m'] }),
    n('sanis', 'med', 2, 300_000, ['lazarett'], ['Kampfsanitäter', 'Combat medics'], ['Infanterie regeneriert 3 HP/s, wenn sie 5 s nicht getroffen wurde.', 'Infantry regenerates 3 HP/s when not hit for 5 s.']),
    n('combat', 'inf', 1, 125_000, [], ['Taktisches Training', 'Tactical training'], ['Sturmsoldat +2,9 m Reichweite\nSturmsoldat +1,1 km/h Tempo', 'Assault trooper +2.9 m range\nAssault trooper +1.1 km/h speed']),
    n('javblock', 'inf', 2, 250_000, ['combat'], ['Javelin Block II', 'Javelin Block II'], ['Javelin +25 % Schaden\nJavelin +4,4 m Reichweite', 'Javelin +25 % damage\nJavelin +4.4 m range']),
    n('stahl', 'tank', 3, 700_000, ['liefer'], ['Schwerer Stahl', 'Heavy steel'], ['Mastodon +25 % Leben\nMastodon +20 % Splash-Radius\nKampfpanzer +15 % Leben', 'Mastodon +25 % health\nMastodon +20 % splash radius\nMain battle tank +15 % health'], 'top'),
    n('luftkampf', 'air', 3, 500_000, ['javblock'], ['Luftkampfprogramm', 'Air combat programme'], ['Mosquito und Cobra +20 % Schaden gegen Luftziele\nMosquito und Cobra +15 % Leben', 'Mosquito and Cobra +20 % damage against air targets\nMosquito and Cobra +15 % health'], 'top'),
  ],
  cartel: [
    n('schmier', 'street', 1, 200_000, [], ['Schmiergeld-Netz', 'Bribe network'], ['+60 $/s je gehaltenem Haus (höchstens +3.000 $/s).', '+60 $/s per held house (at most +3,000 $/s).']),
    n('erpresserring', 'street', 2, 225_000, ['schmier'], ['Erpresserring', 'Racketeering ring'], ['Erpresser kassieren 350 statt 250 $/s.', 'Racketeers collect 350 instead of 250 $/s.'], undefined, { alt: ['Erpresser kassieren 280 statt 200 $/s.', 'Racketeers collect 280 instead of 200 $/s.'] }),
    n('konto', 'hoard', 1, 250_000, [], ['Schwarzgeld-Konto', 'Black money account'], ['Zins: +0,15 % des Kontostands pro Sekunde\nHöchstens +2.000 $/s', 'Interest: +0.15 % of the balance per second\nAt most +2,000 $/s']),
    n('fracht', 'hoard', 2, 150_000, ['konto'], ['Doppelte Fracht', 'Double freight'], ['Diamantensplitter der Schmuggler 50 % mehr wert (15.000 statt 10.000 $)\nSchmuggler +1,1 km/h Tempo', "The smugglers' diamond shards are worth 50 % more (15,000 instead of 10,000)\nSmuggler +1.1 km/h speed"]),
    n('pax', 'hoard', 3, 600_000, ['erpresserring', 'konto', 'killer'], ['Pax Mafiosa', 'Pax Mafiosa'], ['Bestell-Limit +5 Plätze\nZins bis +3.000 $/s\nAlle Einheiten: {Panzerung} +5', 'Deployment limit +5 places\nInterest up to +3,000 $/s\nAll units: {Armor} +5'], 'top', { alt: PAX_ALT }),
    n('killer', 'veh', 2, 375_000, ['kuh'], ['Auftragskillernetz', 'Hitman network'], ['Narco-Pickup ist mit Sicarios statt Hoodlums besetzt\n+20 % Feuerkraft\nReichweite 19,1 → 22,1 m', 'Narco pickup is crewed by Sicarios instead of Hoodlums\n+20 % firepower\nRange 19.1 → 22.1 m'], undefined, { alt: ['Narco-Pickup ist mit Sicarios statt Hoodlums besetzt\n+20 % Feuerkraft\nReichweite 35 → 37,9 m', 'Narco pickup is crewed by Sicarios instead of Hoodlums\n+20 % firepower\nRange 35 → 37.9 m'] }),
    n('diy', 'fight', 1, 125_000, [], ['Handfeuerwaffen DIY', 'DIY firearms'], ['Hoodlum +20 % Feuerrate.', 'Hoodlum +20 % fire rate.']),
    n('westen', 'fight', 2, 150_000, ['diy'], ['Schwarzmarkt-Westen', 'Black market vests'], ['Hoodlum, Schmuggler, Erpresser und Biker +30 % Leben.', 'Hoodlum, smuggler, racketeer and biker +30 % health.']),
    n('kuh', 'veh', 1, 200_000, [], ['Kuhfänger & Platten', 'Bull bars & plates'], ['Narco-Pickup +35 % Leben\nBiker +25 % Leben', 'Narco pickup +35 % health\nBiker +25 % health']),
    n('junta', 'capo', 3, 650_000, ['kuh', 'westen'], ['Narco-Junta', 'Narco junta'], ['Schaltet Búfalo, Matador, Halcón und Artilleriestellungen frei (ohne Junta gesperrt).', 'Unlocks Búfalo, Matador, Halcón and artillery emplacements (locked without junta).'], 'top'),
  ],
  krasny: [
      n('opec', 'oil', 1, 375_000, [], ['OPEC-Deal', 'OPEC deal'], ['Ölförderung +50 %.', 'Oil output +50 %.'], undefined, { only: ['krasny'] }),
    n('gazprom', 'oil', 2, 250_000, [], ['Gazprom-Aktien', 'Gazprom shares'], ['+800 $/s für jede Stufe des Bohrturms.', '+800 $/s for every level of the oil tower.'], undefined, { only: ['krasny'] }),
    n('napalm', 'fire', 1, 125_000, [], ['Napalm', 'Napalm'], ['Scorcher und Lobster +25 % Schaden.', 'Scorcher and Lobster +25 % damage.']),
    n('thermo', 'fire', 2, 400_000, ['napalm'], ['Thermobarische Ladung', 'Thermobaric charge'], ['Lobster-Flamme: Radius +0,9 m\nUmkreis-Schaden 80 statt 50 %', 'Lobster flame: radius +0.9 m\nSplash damage 80 instead of 50 %']),
    n('wehr', 'inf', 1, 200_000, [], ['Wehrpflicht-Dekret', 'Conscription decree'], ['Rekruten-Trupp: 3 statt 2 Mann je Karte\nGleicher Preis', 'Recruit squad: 3 instead of 2 men per card\nSame price']),
    n('speznas', 'inf', 2, 225_000, ['wehr'], ['Speznas-Schule', 'Spetsnaz school'], ['Elitesoldat: Salve 4 statt 3 Schuss\nOchotnik lädt in 4,5 statt 5,5 s nach', 'Elite soldier: burst of 4 instead of 3 shots\nOchotnik reloads in 4.5 instead of 5.5 s']),
    n('warhead', 'bigA', 3, 600_000, ['thermo'], ['Atomares Arsenal', 'Atomic arsenal'], ['K2-Volga trägt einen Atomsprengkopf\nFallout 12 s', 'K2 Volga carries an atomic warhead\nFallout 12 s'], 'top'),
    n('walze', 'bigB', 3, 550_000, ['opec'], ['Ölwalze', 'Oil steamroller'], ['Zar, BTR-97, Lobster und Babushka +20 % Leben\nZar, BTR-97, Lobster und Babushka +10 % Tempo\nAber +25 % Ölverbrauch', 'Zar, BTR-97, Lobster and Babushka +20 % health\nZar, BTR-97, Lobster and Babushka +10 % speed\nBut +25 % oil use'], 'top'),
  ],
  freedom: [
    n('recycling', 'scrap', 2, 200_000, ['recruit'], ['Recycling-Werkstatt', 'Recycling workshop'], ['Infanterie macht 0,2 statt 0,1 Schrott/s\nWracks geben +25 % Schrott', 'Infantry makes 0.2 instead of 0.1 scrap/s\nWrecks give +25 % scrap']),
    n('koenige', 'scrap', 3, 600_000, ['recycling'], ['Schrottkönige', 'Scrap kings'], ['Fahrzeug-Karten kosten 25 % weniger Schrott\nWracks geben +50 % statt +25 % Schrott\nPanzerkarre und Planierpanzer +10 % Schaden\nPanzerkarre, Planierpanzer und DIY-Heli +20 % Leben', 'Vehicle cards cost 25 % less scrap\nWrecks give +50 % instead of +25 % scrap\nPanzerkarre and Planierpanzer +10 % damage\nPanzerkarre, Planierpanzer and DIY helicopter +20 % health'], 'top'),
    n('recruit', 'scrap', 1, 250_000, [], ['Anwerbekampagne', 'Recruitment drive'], ['Alle Einheitenkarten −15 % (Geld, Chips, Schrott).', 'All unit cards −15 % (money, chips, scrap).']),
    n('kav', 'guer', 2, 175_000, ['schule'], ['Kavallerie-Ausbildung', 'Cavalry training'], ['Berittener Guerillero +20 % Leben (300 → 360)\nBerittener Guerillero +10 % Tempo', 'Mounted guerrilla +20 % health (300 → 360)\nMounted guerrilla +10 % speed']),
    n('volk', 'scrap', 3, 600_000, ['recruit', 'kav'], ['Volksheer', 'People’s army'], ['Guerillero, Molotow, Panzerfaust, Heckenschütze +25 % Leben\nGuerillero, Molotow, Panzerfaust +10 % Tempo\nHeckenschütze ist getarnt und nicht anvisierbar, wenn er 5 s nicht geschossen hat', 'Guerrilla, Molotov, Panzerfaust, Hedge sniper +25 % health\nGuerrilla, Molotov, Panzerfaust +10 % speed\nThe hedge sniper is camouflaged and cannot be targeted when he has not fired for 5 s'], 'top'),
    n('stuetz', 'tunnel', 1, 125_000, [], ['Stützbalken', 'Support beams'], ['Tunneleingang 400 statt 100 Leben\nGräber 7,5 statt 5 m/s', 'Tunnel entrance 400 instead of 100 health\nDigger 7.5 instead of 5 m/s']),
    n('spreng', 'tunnel', 2, 400_000, ['stuetz'], ['Sprengfallen', 'Booby traps'], ['Eigene Fahrzeugwracks explodieren einmal, wenn ein Gegner näher als 2,9 m kommt: 300 Schaden.', 'Own vehicle wrecks explode once when an enemy comes closer than 2.9 m: 300 damage.']),
    n('schule', 'guer', 1, 175_000, [], ['Scharfschützen-Schule', 'Sniper school'], ['Heckenschütze +2,9 m Reichweite (35,3 → 38,2 m)\nHeckenschütze +20 % Schaden', 'Hedge sniper +2.9 m range (35.3 → 38.2 m)\nHedge sniper +20 % damage'], undefined, { alt: ['Heckenschütze +2,9 m Reichweite (90 → 92,9 m)\nHeckenschütze +20 % Schaden', 'Hedge sniper +2.9 m range (90 → 92.9 m)\nHedge sniper +20 % damage'] }),
    n('drill', 'guer', 2, 200_000, ['schule'], ['Taktisches Training', 'Tactical training'], ['Guerillero +10 % Tempo\nGuerillero +15 % Feuerrate', 'Guerrilla +10 % speed\nGuerrilla +15 % fire rate']),
  ],
};

/** The two or three researches of a branch below the big ones are bought as one package (Bene 31.12.2026): its name per faction and branch. */
export const PACK_NAMES = {
  aegis: { tech: ['Industrieprogramm', 'Industry programme'], med: ['Sanitätsdienst', 'Medical service'], inf: ['Infanterieprogramm', 'Infantry programme'] },
  cartel: { street: ['Straßennetz', 'Street network'], hoard: ['Schwarzes Geld', 'Black money'], fight: ['Straßenkämpfer', 'Street fighters'], veh: ['Kampfwerkstatt', 'War garage'] },
  krasny: { oil: ['Ölimperium', 'Oil empire'], fire: ['Brandwaffen', 'Incendiaries'], inf: ['Kaderschule', 'Cadre school'] },
  freedom: { scrap: ['Volkswerkstatt', 'People’s workshop'], tunnel: ['Tunnelkrieg', 'Tunnel war'], guer: ['Guerillaschule', 'Guerrilla school'] },
};
/** The researches bought together with `key` (itself included), or null when it stands alone (a big one, a common one, no faction). */
export function packOf(key, faction) {
  const nd = faction ? nodeOf(key, faction) : null;
  if (!nd || nd.fork || nd.t >= 3 || !PACK_NAMES[faction]?.[nd.br]) return null;
  return nodesOf(faction).filter((o) => o.br === nd.br && !o.fork && o.t < 3 && !o.hide);
}
/** What one order pays and starts: the keys of the package, or the key alone. */
export const orderKeys = (key, faction) => packOf(key, faction)?.map((o) => o.k) ?? [key];
/** How many orders are under way (a package counts once). */
export const studyCount = (study, faction) => new Set(Object.keys(study ?? {}).map((k) => orderKeys(k, faction)[0])).size;

/** The text of a research in German (l = 0) or English (l = 1); spot: the new "Classic" (research.spot). */
export const whOf = (nd, l, spot) => (spot && nd.alt ? nd.alt : nd.wh)[l];
/** The text of a research as HTML: one line per bonus (the texts hold \n between the bonuses; Bene 19.12.2026), every line its own block. */
export const bonusHtml = (s) => String(s).split('\n').map((x) => `<span class="rv-li">${x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{([^}]*)\}/g, (_, w) => `<i class="rv-ic" title="${w}">${statIcon('armor', 14)}</i>`)}</span>`).join('');
/** The same text where only words can stand: {Panzerung} is read as the word. */
export const plainBonus = (s) => String(s).replace(/\{([^}]*)\}/g, '$1');
const ALL = new Map(); // key -> the node as the concept lists it for a faction without an override
for (const nd of COMMON) ALL.set(nd.k, nd);
for (const list of Object.values(TREES)) for (const nd of list) if (!ALL.has(nd.k)) ALL.set(nd.k, nd);
/** Researches that need the weapons factory (concept section 6): the whole armour branch of Terra Firma, the autoloader and the oil steamroller of Krasny Vektor. */
export const NEEDS_BUILD = { // research -> [building, level]: the weapons factory ('fact', level 1 to 3) or the airfield ('air', built) must stand (Bene 18.12.2026)
  stahl: ['fact', 3], walze: ['fact', 3], warhead: ['fact', 3],
  luftkampf: ['air', 3], // the airfield needs all three levels (Bene 19.12.2026) radio: ['sat', 1],
  pax: ['meth', 1], junta: ['meth', 1], // the Cartel: its take-off is the drug lab (Bene 18.12.2026)
};
/** Factions that build the weapons factory and the airfield (all of them, the Cartel and the Rebels with their own improvised models and for 150,000 instead of 250,000). */
export const CHEAP_WORKS = ['cartel', 'freedom'];
export const WORKS_FACTIONS = ['aegis', 'krasny', 'aurora', 'cartel', 'freedom'];
/** Why a research is blocked by a missing building: '' | 'fact' | 'airf' | 'meth'. built: { fact: level, air: 0|1, meth: 0|1 }. */
export const buildBlock = (key, faction, built) => {
  const n = NEEDS_BUILD[key];
  if (n?.[0] === 'sat') return (built?.sat ?? 0) >= 1 ? '' : 'sat';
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
/** Price of an order for a faction: of a package, the sum of its parts. */
export const researchCost = (key, faction) => packOf(key, faction)?.reduce((a, o) => a + o.c, 0) ?? nodeOf(key, faction)?.c ?? RESEARCH_BASE[key];
/** Research time in ticks: always 20 s, whatever the tier (Bene 19.12.2026). */
export const researchTime = () => 20 * 60;
/** How many researches one side may have under way at the same time (Bene 23.12.2026, V661; before: one). */
export const MAX_STUDY = 2;
/** Why a research cannot be started: '' (it can), 'req' (a precondition is missing), 'fork' (the other top was chosen). `have` = done and under way, `done` = researched. */
export function researchBlock(key, faction, done = {}, study = {}) {
  const nd = faction ? nodeOf(key, faction) : null;
  if (!nd) return '';
  const has = (k) => !!(done[k] || study[k]);
  const pack = orderKeys(key, faction); // what a package needs inside itself comes with the same order
  if (pack.some((p) => nodeOf(p, faction).req.some((k) => !done[k] && !pack.includes(k)))) return 'req'; // a precondition must be finished, not only under way
  if (nd.fork && nodesOf(faction).some((o) => o.fork === nd.fork && o.k !== key && has(o.k))) return 'fork';
  return '';
}
/** The other top of the fork of a node (or null). */
export const forkOther = (key, faction) => { const nd = nodeOf(key, faction); return nd?.fork ? nodesOf(faction).find((o) => o.fork === nd.fork && o.k !== key) ?? null : null; };
