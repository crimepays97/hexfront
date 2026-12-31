// Seite /regelwerk, Changelog: die EINE Vergleichslogik (Abschnitt und Tests). Kein DOM.
// Drei Zustände werden nie verwechselt: Wert bekannt, "gibt es nicht" (null / Zeile 0), NICHT AUSLESBAR (U).
export const U = Symbol('nicht-auslesbar');
export const TABS = {
  einheiten: 'Einheiten', forschung: 'Forschung', explosionen: 'Explosionen', ereignisse: 'Ereignisse', geraeusche: 'Geräusche',
  taktik: 'Taktikschläge', fraktionen: 'Fraktionen', fenster: 'Fensterliste', regeln: 'Weitere Regelwerte',
};
export const TABS_EN = { einheiten: 'Units', forschung: 'Research', explosionen: 'Explosions', ereignisse: 'Events', geraeusche: 'Sounds', taktik: 'Tactical strikes', fraktionen: 'Factions', fenster: 'Views', regeln: 'Other rules' };
export const INTERN_TABS = new Set(['ereignisse', 'fenster']);
const F = (de, en, unit) => ({ de, en, unit });
export const FIELDS = {
  name: F('Name', 'name'), price: F('Preis', 'price'), chips: F('Chips', 'chips'), hp: F('Leben', 'health'), dmg: F('Schaden', 'damage'), cd: F('Pause zwischen Schüssen', 'time between shots', 's'),
  range: F('Reichweite', 'range'), speed: F('Tempo', 'speed'), fuel: F('Öl je Sekunde', 'oil per second'), armor: F('Panzerung', 'armour'), pen: F('Durchschlag', 'penetration'),
  desc: F('Beschreibung', 'description'), fac: F('Fraktion', 'faction'), secs: F('Dauer', 'time', 's'), tier: F('Stufe', 'tier'), req: F('Braucht vorher', 'requires'), fork: F('Entweder/oder mit', 'exclusive with'),
  r: F('Wirkkreis', 'blast radius'), wave: F('Druckwelle bis', 'blast wave reach'), wkill: F('Druckwelle tötet unter (Leben)', 'blast wave kills below (health)'), wdmg: F('Schaden der Druckwelle', 'blast wave damage'),
  radsecs: F('Verstrahlung dauert', 'fallout lasts', 's'), rad: F('Verstrahlung je Sekunde (Anteil Leben)', 'fallout per second (share of health)'), burnsecs: F('Brennt', 'burns', 's'), burn: F('Brandschaden je Sekunde', 'burn damage per second'),
  group: F('Gruppe', 'group'), source: F('Herkunft', 'source'), file: F('Tondatei', 'sound file'), level: F('Lautstärke', 'volume'),
  cool: F('Abklingzeit', 'cooldown', 's'), delay: F('Einschlag nach', 'delay', 's'), count: F('Geschosse', 'projectiles'), hit: F('Umkreis je Einschlag', 'radius per impact'), grow: F('Teurer je Einsatz', 'price increase per use', '%'),
  slow: F('Verlangsamung', 'slowdown', '%'), kill: F('Druckwelle tötet unter (Leben)', 'blast wave kills below (health)'), house: F('Schaden an Häusern', 'damage to houses'), reload: F('Nachladen', 'reload', 's'), flight: F('Flugzeit', 'flight time', 's'),
  diff: F('Schwierigkeit', 'difficulty'), unitCount: F('Zahl eigener Einheiten', 'number of own units'), units: F('Eigene Einheiten', 'own units'), research: F('Zahl der Forschungen', 'number of researches'), researchSum: F('Forschung zusammen', 'total research cost'), worksPrice: F('Preis Waffenfabrik / Flugplatz', 'factory / airfield price'), nuke: F('Atombombe', 'atom bomb'),
  // Rohwerte, die Spieler verstehen (alles andere unter x. gilt als intern)
  'x.splash': F('Splitterkreis', 'splash radius'), 'x.blast': F('Explosionskreis', 'blast radius'), 'x.min': F('Mindestabstand', 'minimum range'), 'x.heal': F('Heilung', 'healing'),
  'x.rocket': F('Raketenschaden', 'rocket damage'), 'x.rocketCd': F('Raketen-Pause', 'rocket cooldown', 's'), 'x.scud.splash': F('Wirkkreis der Rakete', 'missile blast radius'), 'x.scud.raise': F('Aufrichten', 'raise time', 's'), 'x.scud.back': F('Einklappen', 'lower time', 's'), 'x.scud.flight': F('Flugzeit der Rakete', 'missile flight time', 's'),
  'x.rockets.n': F('Raketen je Salve', 'rockets per salvo'), 'x.rockets.splash': F('Wirkkreis je Rakete', 'radius per rocket'), 'x.rockets.load': F('Nachladen der Salve', 'salvo reload', 's'),
  'x.pods.n': F('Raketen je Anflug', 'rockets per run'), 'x.pods.d': F('Raketenschaden', 'rocket damage'), 'x.pods.cd': F('Raketen-Pause', 'rocket cooldown', 's'), 'x.pods.splash': F('Wirkkreis je Rakete', 'radius per rocket'),
  'x.cruise.n': F('Marschflugkörper', 'cruise missiles'), 'x.cruise.load': F('Nachladen', 'reload', 's'), 'x.cruise.splash': F('Wirkkreis', 'blast radius'), 'x.cruise.speed': F('Tempo der Rakete', 'missile speed'),
  'x.hp': F('Leben-Faktor', 'health multiplier', '×'), 'x.range': F('Reichweiten-Bonus', 'range bonus'), 'x.disc': F('Preis-Faktor', 'price multiplier', '×'), 'x.spd': F('Tempo-Faktor', 'speed multiplier', '×'), 'x.fuel': F('Ölverbrauch-Faktor', 'oil consumption multiplier', '×'),
  'x.startWorkers': F('Arbeiter zu Beginn', 'starting workers'), 'x.income': F('Zusatz-Einkommen je Sekunde', 'extra income per second'), 'x.oil': F('Bohrturm zu Beginn', 'starting derrick level'), 'x.oilMax': F('Bohrturm höchstens', 'maximum derrick level'), 'x.oilSell': F('Öl-Verkaufspreis-Faktor', 'oil sale multiplier', '×'), 'x.chipMul': F('Chip-Ausstoß-Faktor', 'chip output multiplier', '×'), 'x.workerStep': F('Aufpreis-Faktor je Arbeiter', 'worker price step', '×'), 'x.workerOil': F('Öl-Plus je Arbeiter', 'oil bonus per worker'), 'x.noWorkers': F('Keine Arbeiter', 'no workers'), 'x.noChips': F('Keine Chips', 'no chips'),
};
// "Weitere Regelwerte": nur Werte, deren Bedeutung am Kommentar im Spielcode geprüft ist, bekommen einen Namen.
// Alles andere (Technik wie Mündungslage, Maße, Unsicheres) bleibt "technisch": eingeklappt, mit Codename, nicht in den Patch Notes.
const R = (s) => Object.fromEntries(s.trim().split('\n').map((l) => { const [k, de, en] = l.split('|').map((x) => x.trim()); return [k, [de, en]]; }));
const RULES = R(`
rt.RT.income | Einkommen je Sekunde ($) | income per second ($)
rt.RT.bonus | Einkommens-Bonus beim Halten der Mitte (Anteil) | income bonus for holding the middle (share)
rt.RT.start | Startgeld ($) | starting money ($)
rt.RT.timeLimit | Zeitlimit einer Partie (60 = 1 Sekunde) | match time limit (60 = 1 second)
rt.RT.tickSecs | Abstand der Truppenwellen (Sekunden) | time between waves (seconds)
rt.RT.zone | Tiefe des Zielstreifens beim Gegner | depth of the winning strip
rt.RT.w | Länge des Spielfelds | field length
rt.RT.h | Breite des Spielfelds | field width
rt.RT.hDuo | Breite des Spielfelds bei 2 gegen 2 | field width in two against two
rt.RT.demolishBack | Geld zurück beim Abreißen einer Stellung (Anteil) | refund for tearing down an emplacement (share)
rt.RT.maxForts | Stellungen höchstens | maximum emplacements
rt.RT.maxPerFort | Stellungen je Art höchstens | maximum emplacements of one kind
rt.RT.maxQueue | Aufstellplätze je Spieler | deployment points per player
rt.RT.maxQueueDuo | Aufstellplätze je Spieler bei 2 gegen 2 | deployment points per player in two against two
rt.RT.fortMargin | Mindestabstand von Stellungen zu Mitte und Rand | minimum distance of emplacements to middle and ends
rt.RT.wreckTicks | Wracks bleiben liegen (60 = 1 Sekunde) | wrecks stay (60 = 1 second)
rt.RT.corpseTicks | Gefallene werden geräumt nach (60 = 1 Sekunde) | the dead are cleared after (60 = 1 second)
rt.RT.lifeCycles | Lebensdauer einer Einheit (in Truppenwellen) | unit lifetime (in waves)
rt.RT.rowSize | Einheiten je Reihe beim Ausrücken | units per row when deploying
rt.RT.oilStart | Öl zu Beginn | starting oil
rt.RT.oilPrice | Erlös je verkauftem Öl ($) | money per oil sold ($)
rt.RT.chipStart | Mikrochips zu Beginn | starting microchips
rt.RT.chipPrice | Erlös je verkauftem Mikrochip ($) | money per microchip sold ($)
rt.RT.sellLot | Menge je Verkauf (Öl, Chips) | amount per sale (oil, chips)
rt.RT.factMax | Waffenfabrik: höchste Stufe | weapons factory: top level
rt.RT.airCost | Flugplatz: Preis je Ausbau ($) | airfield: price per upgrade ($)
rt.RT.airMax | Flugplatz: Zahl der Ausbauten | airfield: number of upgrades
rt.RT.methMax | Drogenlabor: höchste Stufe | drug lab: top level
rt.RT.shardValue | Geld je durchgebrachtem Diamantsplitter ($) | money per diamond shard delivered ($)
rt.RT.shardCarry | Diamantsplitter je Schmuggler höchstens | shards per smuggler at most
rt.RT.strikeCool | Wartezeit zwischen Luftschlägen (60 = 1 Sekunde) | air strike cooldown (60 = 1 second)
rt.RT.gunCool | Wartezeit zwischen Gunship-Einsätzen (60 = 1 Sekunde) | gunship cooldown (60 = 1 second)
rt.RT.empCool | Wartezeit zwischen EMP-Schlägen (60 = 1 Sekunde) | EMP cooldown (60 = 1 second)
rt.RT.nukeCool | Wartezeit zwischen Atombomben (60 = 1 Sekunde) | atom bomb cooldown (60 = 1 second)
rt.RT.tacGrow | Gunship: Preisfaktor je weiterem Einsatz | gunship: price factor per further use
rt.RT.researchTicks | Forschungsdauer (60 = 1 Sekunde) | research time (60 = 1 second)
rt.RT.buildTicks | Bauzeit von Stellungen und Gebäuden (60 = 1 Sekunde) | build time (60 = 1 second)
rt.RT.gnssCost | GNSS-Lizenz: Kosten je Sekunde ($) | GNSS licence per second ($)
rt.RT.gnssLock | GNSS-Lizenz: Sperrzeit nach dem Umschalten (60 = 1 Sekunde) | GNSS licence: lock after switching (60 = 1 second)
rt.RT.gazprom | Gazprom-Aktien: Geld je Bohrturm-Stufe ($/s) | Gazprom shares: money per derrick level ($/s)
rt.RT.workerCost | Preis eines Arbeiters ($) | price of a worker ($)
rt.RT.workerStep | Preisfaktor je weiterem Arbeiter | price factor per further worker
rt.RT.workerPay | Einkommen je Arbeiter und Sekunde ($) | income per worker and second ($)
rt.RT.maxWorkers | Arbeiter höchstens | maximum workers
rt.RT.workerBack | Geld zurück beim Verkauf eines Arbeiters (Anteil) | refund for selling a worker (share)
rt.SCORE.through | Punktefaktor beim Durchbruch | score factor for breaking through
rt.SCORE.bonus | Zusatzpunkte für Sieg durch Durchbruch | bonus points for winning by breakthrough
rt-cards.RECRUIT.wert | Preisfaktor für Einheiten mit Forschung Rekrutierung | unit price factor with recruit research
sim.BAIL_SECONDS.wert | Ausstiegszeit einer Besatzung (Sekunden) | crew bail-out time (seconds)
sim.CAMO.wert | Heckenschütze wieder getarnt nach (Sekunden ohne Schuss) | sniper camouflaged again after (seconds without firing)
sim.CLEANUP_SECONDS.wert | Zeit zum Zerstören verlassener Fahrzeuge am Ende (Sekunden) | time to destroy abandoned vehicles (seconds)
sim.EXT.rate | Schutzgeld je Erpresser und Sekunde ($) | protection money per racketeer and second ($)
sim.FOG_SIGHT.wert | Sichtweite im Nebel ohne GNSS (mal Reichweite) | fog clearing without GNSS (times range)
sim.MARCH_ADD.wert | Zusatz-Tempo fern vom Gegner | extra speed far from the enemy
sim.MARCH_ADD_TOWN.wert | Zusatz-Tempo in der Stadt (Fahrzeuge) | extra speed in town (vehicles)
sim.MARCH_ADD_TOWN_SOL.wert | Zusatz-Tempo in der Stadt (Soldaten) | extra speed in town (soldiers)
sim.MINI.warm | Minigun: Anlaufzeit vor dem ersten Schuss (60 = 1 Sekunde) | minigun spin-up (60 = 1 second)
sim.NO_GO.wert | Sperrzone beim Aufstellen an der Mittellinie | no-deploy strip at the middle line
sim.REPAIR.wert | Reparaturkosten (Anteil vom Preis) | repair cost (share of price)
sim.RETREAT_BOOST.wert | Tempofaktor beim Rückzug | speed factor when retreating
sim.SCRAP.rate | Schrott sammeln je Sekunde | scrap collected per second
sim.SCRAP.search | Suchweite nach Wracks | search radius for wrecks
sim.SIGHT_PAD.wert | Sichtweite am Boden: Zuschlag zur Reichweite | ground sight: added to range
sim.SIGHT_PAD_AIR.wert | Sichtweite in der Luft: Zuschlag zur Reichweite | air sight: added to range
sim.SMUG.pay | Geld je durchgekommenem Schmuggler ($) | money per smuggler getting through ($)
sim.WEAPON_PZ.sic | Panzerung Sicario | armour of the sicario
sim.NAR.d | Narco-Pickup, Schützen auf der Ladefläche: Schaden | narco pickup gunners: damage
sim.NAR.r | Narco-Pickup, Schützen auf der Ladefläche: Reichweite | narco pickup gunners: range
sim.NAR.cd | Narco-Pickup, Schützen auf der Ladefläche: Pause zwischen Schüssen (Sekunden) | narco pickup gunners: time between shots (seconds)
sim.NARK.d | Narco-Pickup mit Forschung Sicarios: Schaden der Schützen | narco pickup with sicario research: gunner damage
sim.NARK.r | Narco-Pickup mit Forschung Sicarios: Reichweite der Schützen | narco pickup with sicario research: gunner range
sim.NARK.cd | Narco-Pickup mit Forschung Sicarios: Pause der Schützen (Sekunden) | narco pickup with sicario research: time between shots (seconds)
sim.BTR.side.d | BTR Seiten-MG: Schaden | BTR side guns: damage
sim.BTR.side.r | BTR Seiten-MG: Reichweite | BTR side guns: range
sim.BTR.side.cd | BTR Seiten-MG: Pause zwischen Schüssen (Sekunden) | BTR side guns: time between shots (seconds)
`);
const stufe = (de, en) => (n) => [`${de} ${n}`, `${en} ${n}`];
const RANGE_NAMES = {"ak":["Sturmsoldat","assault trooper"],"rek":["Rekruten","recruits"],"gl":["Grenadier","grenadier"],"snp":["Scharfschütze","sniper"],"snk":["Ochotnik","Ochotnik"],"fco":["Francotirador","Francotirador"],"rsn":["Heckenschütze","hedge sniper"],"jav":["Javelin","Javelin"],"hmr":["HUM-R","HUM-R"],"tec":["Technical","Technical"],"tgr":["Tigr","Tigr"],"nar":["Narco-Pickup","Narco pickup"],"med":["Sanitäts-LKW","medic truck"],"mini":["Mosquito","Mosquito"],"kol":["Kampfpanzer","battle tank"],"dro":["Cobra","Cobra"],"dar":["DARIA-2","DARIA-2"],"mas":["Mastodon","Mastodon"],"bmb":["Nordstar","Nordstar"],"uzi":["Hoodlum","Hoodlum"],"erp":["Schutzgelderpresser","racketeer"],"smu":["Schmuggler","smuggler"],"bik":["Macheten-Biker","machete biker"],"sic":["Sicario","Sicario"],"bos":["Kartellboss","cartel boss"],"apc":["Búfalo","Búfalo"],"shm":["Matador","Matador"],"hal":["Halcón","Halcón"],"btr":["BTR-97","BTR-97"],"zar":["Zar","Zar"],"bab":["Babushka","Babushka"],"vos":["Vostok-7","Vostok-7"],"lob":["Lobster","Lobster"],"vol":["K2-Volga","K2-Volga"],"gue":["Guerillero","guerrilla"],"grb":["Tunnelgräber","tunnel digger"],"mol":["Molotow-Werfer","Molotov thrower"],"gur":["Berittener Guerillero","mounted guerrilla"],"rkt":["Panzerfaust","Panzerfaust"],"rpg":["RPG-Schütze","RPG gunner"],"pkr":["Panzerkarre","Panzerkarre"],"plz":["Planierpanzer","bulldozer tank"],"dhe":["DIY-Helikopter","DIY helicopter"],"mor":["Artillerie","artillery"],"mg":["MG-Nest","MG nest"],"pak":["Panzerabwehr","anti-tank gun"],"flak":["Flugabwehr","air defense"]};
const PATTERNS = [
  [/^rt\.RT\.oilRate\.(\d+)$/, stufe('Öl je Sekunde, Bohrturm Stufe', 'oil per second, derrick level')],
  [/^rt\.RT\.oilCost\.(\d+)$/, (n) => stufe('Preis Bohrturm Stufe', 'price of derrick level')(+n + 1)],
  [/^rt\.RT\.chipRate\.(\d+)$/, stufe('Mikrochips je Sekunde, Chipfabrik Stufe', 'microchips per second, chip factory level')],
  [/^rt\.RT\.chipCost\.(\d+)$/, (n) => stufe('Preis Chipfabrik Stufe', 'price of chip factory level')(+n + 1)],
  [/^rt\.RT\.factCost\.([12])$/, (n) => stufe('Preis Waffenfabrik Stufe', 'price of weapons factory level')(+n + 1)],
  [/^rt\.RT\.methUpkeep\.([123])$/, stufe('Laufende Kosten je Sekunde, Drogenlabor Stufe', 'upkeep per second, drug lab level')],
  [/^rt\.RT\.methCost\.([12])$/, (n) => stufe('Preis Drogenlabor Stufe', 'price of drug lab level')(+n + 1)],
  [/^rt\.RT\.shardTicks\.([123])$/, (n) => [`Ein Diamantsplitter alle (60 = 1 Sekunde), Labor Stufe ${n}`, `one diamond shard every (60 = 1 second), lab level ${n}`]],
  [/^rt\.SCORE\.thirds\.(\d)$/, (n) => [`Punktefaktor im ${+n + 1}. Feld-Drittel`, `score factor in field third ${+n + 1}`]],
  [/^rt\.FORT_UP_SHARE\.([23])$/, (n) => [`Stellung auf Stufe ${n} ausbauen (Anteil vom Kartenpreis)`, `upgrade emplacement to level ${n} (share of card price)`]],
  [/^rt\.FORT_UP_PRICE\.(mg|pak)$/, (k) => [`${k === 'mg' ? 'MG-Nest' : 'Panzerabwehr'} auf Stufe 2 ausbauen, Preis`, `upgrade ${k === 'mg' ? 'MG nest' : 'anti-tank gun'} to level 2, price`]],
  [/^sim\.FORT_STATS\.(mg|pak)\.([23])\.(d|r)$/, (k, n, f) => [`${k === 'mg' ? 'MG-Nest' : 'Panzerabwehr'} Stufe ${n}: ${f === 'd' ? 'Schaden pro Schuss' : 'Reichweite'}`, `${k === 'mg' ? 'MG nest' : 'anti-tank gun'} level ${n}: ${f === 'd' ? 'damage per shot' : 'range'}`]],
  [/^sim\.GUN_ALT\.(gue|gur|snp|snk|flame)$/, (k) => { const w = { gue: ['Guerillero', 'guerrilla'], gur: ['Berittener Guerillero', 'mounted guerrilla'], snp: ['Scharfschütze', 'sniper'], snk: ['Ochotnik', 'Ochotnik'], flame: ['Scorcher', 'Scorcher'] }[k]; return [`${w[0]}, neuer Classic: Schaden pro Schuss`, `${w[1]}, new Classic: damage per shot`]; }],
  [/^sim\.RANGE_ALT\.(\w+)$/, (k) => { const n = RANGE_NAMES[k] ?? [k, k]; return [`${n[0]}, neuer Classic: Reichweite in Metern`, `${n[1]}, new Classic: range in metres`]; }],
  [/^sim\.SEE_ALT\.(range|near|shot|keep)$/, (k) => ({ range: ['Sicht im Nebel, neuer Classic (mal Reichweite)', 'Sight in the fog, new Classic (times range)'], near: ['Nebel, neuer Classic: so nah verdeckt kein Hügel mehr', 'Fog, new Classic: so near no hill hides anybody'], shot: ['Nebel, neuer Classic: nach einem Schuss sichtbar (60 = 1 Sekunde)', 'Fog, new Classic: seen after a shot (60 = 1 second)'], keep: ['Nebel, neuer Classic: nach dem letzten Sehen noch sichtbar (60 = 1 Sekunde)', 'Fog, new Classic: seen on after the last sight (60 = 1 second)'] }[k])],
  [/^sim\.SHOT_ALT\.tank$/, () => ['Panzer, neuer Classic: Geschosstempo (Faktor)', 'Tanks, new Classic: shell speed (factor)']],
  [/^sim\.SHOT_ALT\.sniper$/, () => ['Scharfschützen, neuer Classic: Kugeltempo (Faktor)', 'Snipers, new Classic: bullet speed (factor)']],
  [/^sim\.SHOT_ALT\.lob$/, () => ['Wurfgranaten und Molotows, neuer Classic: Tempo (Faktor)', 'Grenades and Molotovs, new Classic: speed (factor)']],
  [/^sim\.SHOT_ALT\.all$/, () => ['Alle Geschosse, neuer Classic: Tempo (Faktor)', 'All bullets and shells, new Classic: speed (factor)']],
  [/^sim\.HP_ALT\.(flame|eli|tgr|vos|nar)$/, (k) => { const n = { flame: ['Scorcher', 'Scorcher'], eli: ['Elitesoldat', 'elite soldier'], tgr: ['Tigr', 'Tigr'], vos: ['Vostok-7', 'Vostok-7'], nar: ['Narco-Pickup', 'Narco pickup'] }[k]; return [`${n[0]}, neuer Classic: Leben`, `${n[1]}, new Classic: health`]; }],
  [/^rt-cards\.TIER_ALT\.(snk|flame)$/, (k) => { const n = k === 'snk' ? 'Ochotnik' : 'Scorcher'; return [`${n}, neuer Classic: Tier`, `${n}, new Classic: tier`]; }],
  [/^sim\.FORT_STATS_ALT\.mor\.([23])\.d$/, (n) => [`Artillerie Stufe ${n}, neuer Classic: Schaden pro Schuss`, `artillery level ${n}, new Classic: damage per shot`]],
  [/^rt-cards\.TIER_PLACES\.([1-4])$/, stufe('Aufstellplätze je Einheit der Stufe', 'deployment points per unit of tier')],
  [/^sim\.FORT_LV\.([23])\.(hp|d|r|cd)$/, (n, f) => { const w = { hp: ['Leben', 'health'], d: ['Schaden', 'damage'], r: ['Reichweite', 'range'], cd: ['Schusspause', 'time between shots'] }[f]; return [`Befestigung Stufe ${n}: ${w[0]} (Faktor)`, `fortification level ${n}: ${w[1]} (factor)`]; }],
  [/^rt\.RT\.buildCost\.(chip|lab|sat|meth|fact|air)$/, (k) => { const w = { chip: ['Chipfabrik', 'chip factory'], lab: ['Forschungszentrum', 'research center'], sat: ['Satellitenstation', 'satellite station'], meth: ['Drogenlabor', 'drug lab'], fact: ['Waffenfabrik', 'weapons factory'], air: ['Flugplatz', 'airfield'] }[k]; return [`Baupreis ${w[0]} ($)`, `build price ${w[1]} ($)`]; }],
];
/** Werte je Einheit: der Name der Einheit kommt aus dem Verlauf; ohne ihn bleibt der Wert technisch. */
const PER_UNIT = {
  'rt-cards.CHIP_PRICE': ['Mikrochip-Preis', 'microchip price'], 'rt-cards.SCRAP_PRICE': ['Schrott-Preis', 'scrap price'],
  'rt.VEHICLE': ['Aktivpanzerung wirkt (1 = ja)', 'active armour applies (1 = yes)'], 'sim.PANZERUNG': ['Panzerung', 'armour'], 'sim.DURCHSCHLAG': ['Durchschlag', 'penetration'],
};
/** Verständlicher Name [de, en] eines Werts aus "Weitere Regelwerte" oder null (dann: technisch). */
export function ruleName(names, row, f) {
  const key = `${row}.${f.replace(/^x\./, '')}`;
  if (RULES[key]) return RULES[key];
  for (const [re, make] of PATTERNS) { const m = key.match(re); if (m) return make(...m.slice(1)); }
  const cut = key.lastIndexOf('.'), per = PER_UNIT[key.slice(0, cut)], unit = names[`einheiten|${key.slice(cut + 1)}`];
  return per && unit ? [`${per[0]}: ${unit[0]}`, `${per[1]}: ${unit[1]}`] : null;
}
/** Codename eines technischen Werts, z. B. "TOPGUN.tgr.0 (sim.js)". */
export const codeName = (c) => { const [file, ...rest] = c.row.split('.'); return `${[...rest, c.f.replace(/^x\./, '').replace(/^wert$/, '')].filter(Boolean).join('.')} (${file === 'einheit' || file === 'fraktion' ? c.n.replace(' (interne Werte)', '') : `${file}.js`})`; };

export const label = (f, l = 'de') => (f === '@' ? (l === 'de' ? 'Eintrag' : 'entry') : FIELDS[f]?.[l] ?? (f.startsWith('x.') ? f.slice(2) : f));
export const isIntern = (c) => (c.t === 'regeln' ? !c.rn : INTERN_TABS.has(c.t)) || (c.t !== 'regeln' && c.f.startsWith('x.') && !FIELDS[c.f]) || c.f === 'researchSum';
export const fmt = (v, f, l = 'de') => {
  if (v === null || v === undefined) return '—';
  if (v === true) return l === 'de' ? 'ja' : 'yes';
  if (v === false) return l === 'de' ? 'nein' : 'no';
  if (typeof v !== 'number') return String(v);
  const s = v.toLocaleString(l === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 3 });
  const u = FIELDS[f]?.unit;
  return u === '×' ? `×${s}` : u ? `${s} ${u}` : s;
};
const ONE = new Set(['x.hp', 'x.spd', 'x.sat', 'x.gnss', 'x.disc', 'x.fuel', 'x.chipMul', 'x.oilSell']);
const same = (t, f, a, b) => {
  if (a === b) return true;
  // Ab V632 steckt der frühere Reichweiten-Bonus in den Grundwerten der Einheiten (deren Zeilen zeigen die wirksame Reichweite): sein Wegfall ist kein Verlust.
  if (t === 'fraktionen' && f === 'x.range' && !b) return true;
  // Fraktions-Schalter, den es im alten Stand nicht gab: gleichbedeutend mit "kein Bonus".
  if (t === 'fraktionen' && f.startsWith('x.') && (a === null || b === null)) { const d = ONE.has(f) ? 1 : 0; return (a ?? d) === (b ?? d); }
  return false;
};

/** Listen ("Eigene Einheiten") nur mit dem Unterschied: "neu: HUM-R". Sonst null. */
export function listDiff(c, l = 'de') {
  if (c.f !== 'units' || typeof c.old !== 'string' || typeof c.neu !== 'string') return null;
  const a = c.old.split(', ').filter(Boolean), b = c.neu.split(', ').filter(Boolean);
  const add = b.filter((x) => !a.includes(x)), gone = a.filter((x) => !b.includes(x));
  return [add.length && `${l === 'de' ? 'neu' : 'new'}: ${add.join(', ')}`, gone.length && `${l === 'de' ? 'weg' : 'removed'}: ${gone.join(', ')}`].filter(Boolean).join('; ') || (l === 'de' ? 'andere Reihenfolge' : 'reordered');
}

/** D = verlauf.json. Stände liegen als Unterschiede vor; Live ist ein eigener Stand, wenn main abweicht. */
export function createArchive(D) {
  const stands = [], full = [], tabStatus = [];
  let flat = {}, st = {};
  for (const s of D.stands) {
    flat = { ...flat }; for (const k of s.del) delete flat[k]; Object.assign(flat, s.set); st = { ...st, ...s.st };
    stands.push({ v: s.v, c: s.c, d: s.d }); full.push(flat); tabStatus.push(st);
  }
  const latest = stands.length - 1;
  const eq = (i) => D.stands[i].v === D.live.v;
  let liveIndex = D.live.equal ? stands.findLastIndex((_, i) => eq(i)) : -1;
  if (!D.live.equal) { liveIndex = stands.length; stands.push({ v: D.live.v, c: D.live.c, d: D.live.d, extra: true }); full.push(D.live.full); tabStatus.push(D.live.st); }
  const readable = (i, t) => /^(ok|teilweise)/.test(tabStatus[i]?.[t] ?? '');
  const split = (k) => { const a = k.indexOf('|'), b = k.lastIndexOf('|'); return [k.slice(0, a), k.slice(a + 1, b), k.slice(b + 1)]; };
  const known = (i, k) => {
    const [t, row, f] = split(k);
    if (!readable(i, t)) return U;
    if (k in full[i]) return full[i][k];
    if (f === '@') return 0;
    return f.startsWith('x.') && full[i][`${t}|${row}|@`] === 1 ? null : U;
  };
  const allKeys = [...new Set(full.flatMap((s) => Object.keys(s)))];
  const byRow = {};
  for (const k of allKeys) { const [t, row, f] = split(k); if (f !== '@') (byRow[`${t}|${row}`] ??= []).push(k); }
  const meta = (t, row) => { const m = D.names[`${t}|${row}`] ?? [row, row, '', '']; return { n: m[0], en: m[1], g: m[2], ge: m[3] }; };

  /** Netto zwischen zwei Ständen. Neue und entfernte Zeilen verschlucken ihre Einzelfelder. */
  function net(a, b) {
    const out = [], whole = new Set(), pairs = [];
    for (const k of allKeys) { const x = known(a, k), y = known(b, k); if (x !== U && y !== U && x !== y) pairs.push([k, x, y]); }
    for (const [k, x, y] of pairs) {
      const [t, row, f] = split(k);
      if (f !== '@') continue;
      whole.add(`${t}|${row}`);
      const i = y === 1 ? b : a;
      const values = Object.fromEntries((byRow[`${t}|${row}`] ?? []).map((q) => [split(q)[2], known(i, q)]).filter(([, v]) => v !== U && v !== null));
      // "Weitere Regelwerte": jeder Wert steht einzeln da, auch wenn die ganze Gruppe neu ist oder wegfällt.
      if (t === 'regeln') { for (const [q, v] of Object.entries(values)) if (q !== 'name') out.push({ t, row, f: q, old: y === 1 ? null : v, neu: y === 1 ? v : null, kind: y === 1 ? 'new' : 'gone', rn: ruleName(D.names, row, q), ...meta(t, row) }); continue; }
      out.push({ t, row, f, old: x, neu: y, kind: y === 1 ? 'new' : 'gone', values, ...meta(t, row) });
    }
    for (const [k, x, y] of pairs) {
      const [t, row, f] = split(k);
      if (f === '@' || whole.has(`${t}|${row}`) || same(t, f, x, y)) continue;
      const kind = typeof x === 'number' && typeof y === 'number' ? (y > x ? 'up' : 'down') : 'text';
      if (t === 'regeln' && f === 'name') continue;
      out.push({ t, row, f, old: x, neu: y, kind, ...(t === 'regeln' ? { rn: ruleName(D.names, row, f) } : {}), ...meta(t, row) });
    }
    return out;
  }
  /** Lücken eines Vergleichs, je Tabelle: ganz nicht vergleichbar, oder einzelne Werte nur auf einer Seite auslesbar. */
  function gaps(a, b) {
    const out = [];
    for (const t of Object.keys(TABS)) {
      if (!readable(a, t) || !readable(b, t)) {
        const i = readable(a, t) ? b : a;
        out.push({ t, all: true, why: `V${stands[i].v}: ${(tabStatus[i]?.[t] ?? 'nicht erfasst').replace(/^(fehlt|fehler): /, '')}` });
        continue;
      }
      let n = 0; const fields = new Set();
      for (const k of allKeys) {
        const [tt, row, f] = split(k);
        if (tt !== t || f === '@' || full[a][`${t}|${row}|@`] !== 1 || full[b][`${t}|${row}|@`] !== 1) continue;
        if ((known(a, k) === U) !== (known(b, k) === U)) { n++; fields.add(f); }
      }
      if (n) out.push({ t, all: false, why: `${n} Werte nur in einer der beiden Versionen auslesbar (${[...fields].map((f) => label(f)).join(', ')})` });
      for (const i of [a, b]) if (tabStatus[i][t].startsWith('teilweise')) out.push({ t, all: false, why: `V${stands[i].v} ${tabStatus[i][t]}` });
    }
    return out;
  }
  return { D, stands, latest, liveIndex, net, gaps, known, readable };
}

/* ---------- Text für Patch Notes ---------- */
// Atombombe und Geschütze stehen in Explosionen UND Taktik: in den Patch Notes nur einmal.
const doppelt = (c, all) => c.t === 'explosionen' && all.some((o) => o.t === 'taktik' && o.row === c.row && o.f === c.f);
export function patchText(changes, { lang = 'de', from, to } = {}) {
  const de = lang === 'de';
  // Eine umbenannte Fraktion steht einmal da, nicht bei jeder ihrer Einheiten noch einmal.
  const renamed = new Set(changes.filter((c) => c.t === 'fraktionen' && c.f === 'name').map((c) => `${c.old}>${c.neu}`));
  const list = changes.filter((c) => !isIntern(c) && !c.n.endsWith(' (Entwurf)') && !c.rn?.[0].endsWith(' (Entwurf)') && !doppelt(c, changes) && !(c.f === 'fac' && renamed.has(`${c.old}>${c.neu}`)));
  const groups = new Map();
  for (const c of list) {
    const g = ['einheiten', 'forschung', 'fraktionen'].includes(c.t) ? (de ? c.g : c.ge) : (de ? TABS[c.t] : TABS_EN[c.t]);
    if (!groups.has(g)) groups.set(g, new Map());
    const key = c.t === 'regeln' ? `${c.t}|${c.row}|${c.f}` : `${c.t}|${c.row}`;
    if (!groups.get(g).has(key)) groups.get(g).set(key, []);
    groups.get(g).get(key).push(c);
  }
  const out = [`${de ? 'Änderungen' : 'Changes'} V${from} → V${to}`];
  for (const [g, rows] of groups) {
    out.push('', g);
    for (const cs of rows.values()) {
      const c = cs[0];
      let text;
      if (c.t === 'regeln') { out.push(`- ${c.rn[de ? 0 : 1]}: ${fmt(c.old, c.f, lang)} → ${fmt(c.neu, c.f, lang)}`); continue; }
      if (c.kind === 'new') {
        const extra = ['price', 'hp', 'dmg', 'range'].filter((f) => c.values?.[f] != null).map((f) => `${label(f, lang)} ${fmt(c.values[f], f, lang)}`);
        text = `${de ? 'neu' : 'new'}${extra.length ? ` (${extra.join(', ')})` : ''}`;
      } else if (c.kind === 'gone') text = de ? 'entfernt' : 'removed';
      else text = cs.map((x) => (listDiff(x, lang) ? `${label(x.f, lang)}: ${listDiff(x, lang)}` : x.f === 'desc' ? (de ? 'Beschreibung geändert' : 'description changed') : `${label(x.f, lang)} ${fmt(x.old, x.f, lang)} → ${fmt(x.neu, x.f, lang)}`)).join(', ');
      // Eine Fraktion steht schon als Überschrift da: nicht noch einmal ihren Namen wiederholen.
      const who = c.t === 'fraktionen' ? (de ? 'Fraktion' : 'Faction') : `${c.t === 'forschung' ? (de ? 'Forschung ' : 'Research ') : ''}${de ? c.n : c.en}`;
      out.push(`- ${who}: ${text}`);
    }
  }
  if (out.length === 1) out.push('', de ? 'Keine Änderungen.' : 'No changes.');
  return out.join('\n');
}
