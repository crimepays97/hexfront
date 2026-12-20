import { DurableObject } from "cloudflare:workers";
import { clockTick, LEAD, rtEntry, SPEEDS, TACTICS, type RtLogEntry } from "../public/rt.js";
import { canon, cleanFlat, type Flat } from "../public/match-stats.js";
import { FACTION_IDS, PLAYABLE_IDS } from "../public/factions.js";
import { cleanDesign } from "../public/flag-design.js";
import { forbiddenIn } from "../public/flag-check.js";

type Team = 0 | 1;

interface Attachment {
  seat: Team | null;
  /** The signed-in account of this connection (from the worker, index.ts), if any. */
  uid?: string;
  uname?: string;
  avatar?: string;
}

type ClientMessage =
  | { type: "join"; name?: string; token?: string; color?: string }
  /** The colour this seat chose for its own side; the opponent sees it in that colour by default. */
  | { type: "color"; color: string }
  /** The seat's own flag design (public/flag-design.js), or null to take it away. */
  | { type: "flag"; flag: unknown }
  /** The faction of this seat, once, while the pick screen is up (after both are ready). */
  | { type: "faction"; faction: string; color?: string }
  /** The two tactical strikes this seat takes into the match (after the faction, while the tactics screen is up). */
  | { type: "tactics"; keys: string[] }
  | { type: "name"; name: string }
  /** Play against the computer: it takes the free seat (lobby only). The human's browser plays the bot. */
  | { type: "bot"; level?: string; lang?: string }
  /** `as`: the bot seat, only allowed for the one human of a bot match. */
  | { type: "action"; action: unknown; as?: number }
  /** This browser has built the field and drawn it once; the countdown starts when both seats said so. */
  | { type: "loaded" }
  /** A browser saw a unit enter the enemy strip; the first claim ends the match. */
  | { type: "over"; winner: number; tick: number; stats?: unknown; detail?: unknown }
  /** After the end: "play again". Against a human both have to send it (cancel: true takes it back); against the bot it starts at once. */
  | { type: "restart"; cancel?: boolean }
  /** "I am ready": against a human the match starts when both seats sent it. */
  | { type: "ready" }
  /** P: halts the match for both (against a human at most PAUSE_MS at a time); resume goes on. */
  | { type: "pause" }
  | { type: "resume" }
  /** Speed of the match: against the bot at once, against a human once both chose the same. */
  | { type: "speed"; v: number };

interface Player {
  name: string;
  token: string;
  /** The flag design the player made (public/flag-design.js, checked by cleanDesign). */
  flag?: { b: string; l: unknown[] };
  color?: string;
  bot?: "easy" | "medium" | "hard" | "veryhard" | "tutorial";
  /** Signed-in account (Discord) and its picture, for the statistics and the ready screen. */
  uid?: string;
  avatar?: string;
}

/** What the Durable Object stores. */
interface Stored {
  v: number;
  phase: "lobby" | "pick" | "tac" | "play" | "over";
  players: [Player | null, Player | null];
  seed: number;
  /** Server time (ms) at which tick 0 of the match happens. */
  startAt: number;
  /** While the browsers build the field: which seats are done (bots always). Cleared when both are, or at `loadEnd`. */
  loaded?: [boolean, boolean];
  loadEnd?: number;
  log: RtLogEntry[];
  winner: Team | null;
  endTick: number;
  /** Server time the match was halted at, 0 while it runs. Resuming moves startAt on by the pause, so the ticks go on where they stopped. */
  pausedAt?: number;
  /** Speed of the match and where it changed: tick `speedTick` at server time `speedAt` (0: never changed, clock from startAt). */
  speed?: number;
  speedAt?: number;
  speedTick?: number;
  /** The speed each seat asks for (a human match changes once both agree). */
  votes?: [number, number];
  /** The factions the running match was started with (fixed at the start). */
  factions?: [string | null, string | null];
  /** The pick screen (after both are ready): what each seat chose so far and when the 30 s are over (the rest is drawn by lot). */
  picks?: [string | null, string | null];
  pickEnd?: number;
  /** The tactics screen (after the faction pick): the two strikes each seat chose so far and when the 15 s are over (the rest is drawn by lot). */
  tacPicks?: [string[] | null, string[] | null];
  tacEnd?: number;
  /** The two tactical strikes each seat plays with (fixed at the start; null: all four, as in the tutorial). */
  tactics?: [string[] | null, string[] | null];
  /** Seats that clicked "ready" (human matches only). */
  ready?: [boolean, boolean];
  /** The winner each seat reported at the end; the result counts for the statistics when both agree. */
  claims?: [number | null, number | null];
  /** What the end page shows of the match (JSON text, cleaned and size-limited) as the first reporting browser sent it, for the history of the players. */
  detail?: string | null;
  /** The statistics of both teams as each browser calculated them (cleaned): [seat 0's report, seat 1's report]. */
  cstats?: [[Flat, Flat] | null, [Flat, Flat] | null];
  /** The result was counted (or disputed): never again. */
  counted?: boolean;
  /** After the end, against a human: who asked for a rematch. It starts when both did; nobody is pulled off the end page before. */
  again?: [boolean, boolean];
}

/** The end-page data a browser reports (series, events, strength, names ...): only plain JSON of a sane size, else nothing is kept. */
function cleanDetail(x: unknown): string | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const series = Array.isArray(o.series) ? o.series.slice(0, 1200) : [];
  const events = Array.isArray(o.events) ? o.events.slice(0, 2000) : [];
  const keep = { series, events, power: o.power ?? null, secs: Number(o.secs) || 0, names: o.names ?? null, facs: o.facs ?? null, stats: o.stats ?? null };
  try {
    const t = JSON.stringify(keep);
    return t.length <= 400_000 ? t : null;
  } catch { return null; }
}

/** Bumped when the rules change: a stored match of an older version restarts with the same players. */
export const VERSION = 513; // Closing scene: slow camera orbit round the table while the statistics show, the generals laugh and toast with champagne,Cartel boss hideout: roof pool upgrade for 1 million (house window),Cartel boss card: gold VIP tag in the unit bar and the units menu,Babushka: reload 10 s -> 7.5 s,Babushka: impact sound (whistle and explosion) for every rocket,13-launch Katyusha sound kit for the rockets, speed 90 -> 70,Realistic explosions and new craters (ragged rim, deep core, size by strength), Flag designer: bolt shape removed, forbidden symbols (hooked cross, SS runes, wolf hook) are detected and refused, Cartel text without speed bonus, Krasny sells oil at 25 times the price again, Atom bomb: real explosion recording at the impact, louder shell shock,Krasny: Gazprom research became a trait (800 $/s per oil tower level), oil price back to 20 times, Quicksell button under oil and chips (last sell percent, default 50), bigger and airier head quarters research window, Krasny sells oil at 25 times the price (was 20), Opponent-found screen: slam-in cards, VS shock rings, ring and READY stamp on accept, both-accepted launch flash,Windows-style windows (drag, pin, reset UI, saved positions), head quarters card opens research, building pictures per faction, weapons factory renamed vehicle factory, unit bar tiers as rows, resources with bar head,Atom bomb: shell shock shortened to 6 s,Atom bomb: new shell shock recording (20 s, quieter gain),Research view: own picture on the OPEC deal and field hospital cards,Research view: bigger names, centred headings and decision names,Research view: lines from the tier II preconditions to the tier III decision,Research view: own picture on each tier III decision card,Research view: background picture behind the tier III decision too,Research view: a background picture behind every branch,Mastodon shell impact: new sound (recording),Start page rearranged: big title, gold main match button, flat side bar, developer note as a card, Discord button bottom right, Research view: columns as separate bands, tier III decision labelled on the left, recruit card picture shows two men, Page headers unified (Close left), account card in the main menu, Mastodon: new gun shot sound (recording),Terra Firma battle tank: new shot sound (recording),Assault soldier: dull tone removed from the shot sound,English research-complete voice line,Molotov bottle: own impact sound (recording),Technical: M2 Browning sound, fire rate 0.15 s and damage 12.5 (same DPS),Artillery emplacement stands bigger at higher levels,Artillery shells throw up soil, sand and rocks,Atomic bomb: ringing in the ears for everybody, Zar: own shell impact sound,Boss move: the SUV drives straight to the new house, guards stay at the hideout,Burning wrecks do no damage any more (only the look stays), Burning wrecks: a destroyed ground vehicle leaves a small fire (radius 30, 10 HP/s, 5 s) and its flames are smaller, End screen: the best unit is a live 3D model instead of a blurry picture, Recruit squad of Krasny Vektor: two men per card, three with the conscription decree, Camera modes on the keys 1 to 4 (normal, analysis, action, cinema) with buttons top left, the unit hotkeys are gone, Double click highlights all units of the same kind, helicopters can be clicked on the model, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Match time limit 30 min, Order trimmed when places bonus ends, Winner crowned at once, Points shown in full again, Boss hideout can be shot, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Faction pick menu, build-site fix, discount shown in unit bar, Discounts by vehicle/air instead of tier, Building condition shown on research cards, Green discount tag on unit cards, Weapons factory menu: discount and upgrade only, Research bonuses as lists, Research conditions Krasny/Terra/Cartel, Pax Mafiosa Hoodlum level-up, Krasny worker 250, Rebels: recruit/recycling swapped, Flicker fix in performance mode (analysis wipe), Only one research at a time, Krasny without chips, Rebel tree and sniper camo, factory/airfield discounts, Card HP shows research, Narco armour model, Cartel: Hitman network research, Cartel: Capo decree removed, Terra Firma: ERA removed, Krasny research slimmed, Research window: slimmer head, Units menu shows research tree, Research: forks as own red decision block, Units menu without AURORA, Units menu: big faction tiles, Boss hideout 2000 HP instead of 5000; Narco junta gate, Briefing shake off, No shared researches, Boss hideout, research tidied (13 removed), emplacement upgrades for money, radio recon in the satellite station, Cartel without microchips; // Units overview: page per faction; End screen: best unit with model, top 3 trained; Rebels: range bonus +100 (was +200); Rebel vehicles +100 base range (Technical 800, armoured cart 900, dozer tank 1000, DIY helicopter 750); large tunnel exit: spawning at the base can be chosen again; Sicario (Cartel tier II, C4), Hoodlum brakes 80 % later; Drug lab: diamond shards (3 levels, 10.000 $ build), smuggler pays only the shards; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3 HQ: lamp and fire light toned down, house walls no longer orange; unit cards checked in game; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3/** Countdown between "both players are here" and tick 0. */, Boss hideout can be evacuated and moved, Match time limit 30 min, Order trimmed when places bonus ends, End screen: the best unit is a live 3D model instead of a blurry picture, Recruit squad of Krasny Vektor: two men per card, three with the conscription decree, Camera modes on the keys 1 to 4 (normal, analysis, action, cinema) with buttons top left, the unit hotkeys are gone, Double click highlights all units of the same kind, helicopters can be clicked on the model, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Match time limit 30 min, Order trimmed when places bonus ends, Winner crowned at once, Points shown in full again, Boss hideout can be shot, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Faction pick menu, build-site fix, discount shown in unit bar, Discounts by vehicle/air instead of tier, Building condition shown on research cards, Green discount tag on unit cards, Weapons factory menu: discount and upgrade only, Research bonuses as lists, Research conditions Krasny/Terra/Cartel, Pax Mafiosa Hoodlum level-up, Krasny worker 250, Rebels: recruit/recycling swapped, Flicker fix in performance mode (analysis wipe), Only one research at a time, Krasny without chips, Rebel tree and sniper camo, factory/airfield discounts, Card HP shows research, Narco armour model, Cartel: Hitman network research, Cartel: Capo decree removed, Terra Firma: ERA removed, Krasny research slimmed, Research window: slimmer head, Units menu shows research tree, Research: forks as own red decision block, Units menu without AURORA, Units menu: big faction tiles, Boss hideout 2000 HP instead of 5000; Narco junta gate, Briefing shake off, No shared researches, Boss hideout, research tidied (13 removed), emplacement upgrades for money, radio recon in the satellite station, Cartel without microchips; // Units overview: page per faction; End screen: best unit with model, top 3 trained; Rebels: range bonus +100 (was +200); Rebel vehicles +100 base range (Technical 800, armoured cart 900, dozer tank 1000, DIY helicopter 750); large tunnel exit: spawning at the base can be chosen again; Sicario (Cartel tier II, C4), Hoodlum brakes 80 % later; Drug lab: diamond shards (3 levels, 10.000 $ build), smuggler pays only the shards; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3 HQ: lamp and fire light toned down, house walls no longer orange; unit cards checked in game; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3/** Countdown between "both players are here" and tick 0. */,>>>>>>> origin/staging,Shared loading screen before the countdown (server waits for both browsers, `loaded` message, 15 s limit), online count in the search window (/api/online), menu loads fast (shown after 0.6 s, modules preloaded in parallel, background battle starts later), game UI scaled down on phones and tablets, search button shine sweeps across fully, darker menu background; before: Mastodon shell impact: new sound (recording),Start page rearranged: big title, gold main match button, flat side bar, developer note as a card, Discord button bottom right, Research view: columns as separate bands, tier III decision labelled on the left, recruit card picture shows two men, Page headers unified (Close left), account card in the main menu, Mastodon: new gun shot sound (recording),Terra Firma battle tank: new shot sound (recording),Assault soldier: dull tone removed from the shot sound,English research-complete voice line,Molotov bottle: own impact sound (recording),Technical: M2 Browning sound, fire rate 0.15 s and damage 12.5 (same DPS),Artillery emplacement stands bigger at higher levels,Artillery shells throw up soil, sand and rocks,Atomic bomb: ringing in the ears for everybody, Zar: own shell impact sound,Boss move: the SUV drives straight to the new house, guards stay at the hideout,Burning wrecks do no damage any more (only the look stays), Burning wrecks: a destroyed ground vehicle leaves a small fire (radius 30, 10 HP/s, 5 s) and its flames are smaller, End screen: the best unit is a live 3D model instead of a blurry picture, Recruit squad of Krasny Vektor: two men per card, three with the conscription decree, Camera modes on the keys 1 to 4 (normal, analysis, action, cinema) with buttons top left, the unit hotkeys are gone, Double click highlights all units of the same kind, helicopters can be clicked on the model, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Match time limit 30 min, Order trimmed when places bonus ends, Winner crowned at once, Points shown in full again, Boss hideout can be shot, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Faction pick menu, build-site fix, discount shown in unit bar, Discounts by vehicle/air instead of tier, Building condition shown on research cards, Green discount tag on unit cards, Weapons factory menu: discount and upgrade only, Research bonuses as lists, Research conditions Krasny/Terra/Cartel, Pax Mafiosa Hoodlum level-up, Krasny worker 250, Rebels: recruit/recycling swapped, Flicker fix in performance mode (analysis wipe), Only one research at a time, Krasny without chips, Rebel tree and sniper camo, factory/airfield discounts, Card HP shows research, Narco armour model, Cartel: Hitman network research, Cartel: Capo decree removed, Terra Firma: ERA removed, Krasny research slimmed, Research window: slimmer head, Units menu shows research tree, Research: forks as own red decision block, Units menu without AURORA, Units menu: big faction tiles, Boss hideout 2000 HP instead of 5000; Narco junta gate, Briefing shake off, No shared researches, Boss hideout, research tidied (13 removed), emplacement upgrades for money, radio recon in the satellite station, Cartel without microchips; // Units overview: page per faction; End screen: best unit with model, top 3 trained; Rebels: range bonus +100 (was +200); Rebel vehicles +100 base range (Technical 800, armoured cart 900, dozer tank 1000, DIY helicopter 750); large tunnel exit: spawning at the base can be chosen again; Sicario (Cartel tier II, C4), Hoodlum brakes 80 % later; Drug lab: diamond shards (3 levels, 10.000 $ build), smuggler pays only the shards; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3 HQ: lamp and fire light toned down, house walls no longer orange; unit cards checked in game; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3/** Countdown between "both players are here" and tick 0. */, Boss hideout can be evacuated and moved, Match time limit 30 min, Order trimmed when places bonus ends, End screen: the best unit is a live 3D model instead of a blurry picture, Recruit squad of Krasny Vektor: two men per card, three with the conscription decree, Camera modes on the keys 1 to 4 (normal, analysis, action, cinema) with buttons top left, the unit hotkeys are gone, Double click highlights all units of the same kind, helicopters can be clicked on the model, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Match time limit 30 min, Order trimmed when places bonus ends, Winner crowned at once, Points shown in full again, Boss hideout can be shot, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Faction pick menu, build-site fix, discount shown in unit bar, Discounts by vehicle/air instead of tier, Building condition shown on research cards, Green discount tag on unit cards, Weapons factory menu: discount and upgrade only, Research bonuses as lists, Research conditions Krasny/Terra/Cartel, Pax Mafiosa Hoodlum level-up, Krasny worker 250, Rebels: recruit/recycling swapped, Flicker fix in performance mode (analysis wipe), Only one research at a time, Krasny without chips, Rebel tree and sniper camo, factory/airfield discounts, Card HP shows research, Narco armour model, Cartel: Hitman network research, Cartel: Capo decree removed, Terra Firma: ERA removed, Krasny research slimmed, Research window: slimmer head, Units menu shows research tree, Research: forks as own red decision block, Units menu without AURORA, Units menu: big faction tiles, Boss hideout 2000 HP instead of 5000; Narco junta gate, Briefing shake off, No shared researches, Boss hideout, research tidied (13 removed), emplacement upgrades for money, radio recon in the satellite station, Cartel without microchips; // Units overview: page per faction; End screen: best unit with model, top 3 trained; Rebels: range bonus +100 (was +200); Rebel vehicles +100 base range (Technical 800, armoured cart 900, dozer tank 1000, DIY helicopter 750); large tunnel exit: spawning at the base can be chosen again; Sicario (Cartel tier II, C4), Hoodlum brakes 80 % later; Drug lab: diamond shards (3 levels, 10.000 $ build), smuggler pays only the shards; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3 HQ: lamp and fire light toned down, house walls no longer orange; unit cards checked in game; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3/** Countdown between "both players are here" and tick 0. */,>>>>>>> origin/staging
export const COUNTDOWN_MS = 3_000;
/** The longest wait for a slow browser to build the field before the countdown starts anyway. */
export const LOAD_MAX_MS = 15_000;
/** Time to choose a faction after both are ready. */
export const PICK_MS = 30_000;
export const TAC_MS = 15_000;
/** A bot never draws AURORA: it has only the radar truck, which attacks nothing and the bot does not buy. */
const BOT_FACTIONS = FACTION_IDS.filter((f: string) => f !== "aurora");
const twoOf = (): string[] => { const k = [...TACTICS]; const a = k.splice(Math.floor(Math.random() * k.length), 1)[0]; return [a, k[Math.floor(Math.random() * k.length)]]; };
/** Against a human a pause lasts at most this long at a time; against the bot it lasts until resumed. */
export const PAUSE_MS = 30_000;
/** Matches without activity and without connections are deleted after this time. */
export const EXPIRE_MS = 7 * 24 * 60 * 60 * 1000;
export const NAME_LENGTH = 16;
/** More actions than this in one match are refused (keeps storage and the replay of a late joiner bounded). */
const MAX_LOG = 6000;

const cleanName = (n: unknown) => (typeof n === "string" ? n.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, NAME_LENGTH) : "");
const cleanColor = (c: unknown) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : undefined);
const fresh = (): Stored => ({ v: VERSION, phase: "lobby", players: [null, null], seed: 0, startAt: 0, log: [], winner: null, endTick: 0, ready: [false, false] });

/**
 * One Durable Object per match, built to cost as little as possible: it is only a relay. It does NOT run the simulation and has no
 * alarm loop. It keeps seed, start time and the log of player actions, stamps each action with the tick it applies at (server clock
 * + LEAD) and forwards it. The browsers run the same deterministic simulation (public/rt.js) from seed and log.
 * Requests per match: one incoming message per click; storage: one write per action.
 */
export class GameRoom extends DurableObject<Env> {
  private g: Stored | null = null;
  /** Name of this room (the part after #/ in the link), told by index.ts: the admin page links to it so that a running match can be watched. */
  private gameName: string | null = null;

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    this.gameName = request.headers.get("x-hf-game") ?? this.gameName;
    if (this.gameName) this.ctx.waitUntil(this.ctx.storage.put("gameName", this.gameName)); // kept, because the room may sleep before the end of the match
    const uid = request.headers.get("x-hf-uid") ?? undefined;
    let uname: string | undefined;
    try { uname = decodeURIComponent(request.headers.get("x-hf-name") ?? "") || undefined; } catch { uname = undefined; }
    server.serializeAttachment({ seat: null, uid, uname, avatar: request.headers.get("x-hf-avatar") ?? undefined } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** For the lobby: is exactly one player waiting here for an opponent? */
  async isWaiting(): Promise<boolean> {
    const g = await this.load();
    return g.phase === "lobby" && g.players.filter((p) => p !== null).length === 1 && this.online().some(Boolean);
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    } catch {
      return send(ws, { type: "error", code: "bad" });
    }
    const g = await this.load();

    if (msg?.type === "join") {
      const att = ws.deserializeAttachment() as Attachment;
      const seat = this.join(g, cleanName(msg.name) || cleanName(att.uname), msg.token, att);
      ws.serializeAttachment({ ...att, seat } satisfies Attachment);
      if (seat !== null && cleanColor(msg.color) && (g.phase === "lobby" || g.phase === "pick" || !g.players[seat]!.color)) g.players[seat]!.color = cleanColor(msg.color); // fixed during a match
      send(ws, { type: "joined", seat, token: seat === null ? undefined : g.players[seat]!.token });
      this.startIfFull(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    const { seat } = ws.deserializeAttachment() as Attachment;
    if (seat === null) return send(ws, { type: "error", code: "spect" });

    if (msg?.type === "name") {
      g.players[seat]!.name = cleanName(msg.name);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "flag") { // the player's own flag design (flag-designer): checked and bounded, both sides see it; null takes it away
      const flag = msg.flag === null ? null : cleanDesign(msg.flag);
      if (flag && forbiddenIn(flag)) return; // forbidden symbol (public/flag-check.js): the server never stores or shows it, whatever a client sends
      if (flag === undefined || (msg.flag !== null && !flag) || JSON.stringify(flag ?? null) === JSON.stringify(g.players[seat]!.flag ?? null)) return;
      if (flag) g.players[seat]!.flag = flag; else delete g.players[seat]!.flag;
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "color") {
      const color = cleanColor(msg.color);
      if (!color || g.players[seat]!.color === color || (g.phase !== "lobby" && g.phase !== "pick")) return; // the colour is chosen before the game
      g.players[seat]!.color = color;
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "faction") {
      if (g.phase !== "pick" || !g.picks || g.picks[seat] || !PLAYABLE_IDS.includes(msg.faction)) return; // one choice, final (not a faction that is still to come)
      g.picks = [...g.picks] as [string | null, string | null];
      g.picks[seat] = msg.faction;
      if (cleanColor(msg.color)) g.players[seat]!.color = cleanColor(msg.color);
      if (g.picks[0] && g.picks[1]) this.toTactics(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "tactics") {
      const keys = Array.isArray(msg.keys) ? msg.keys : [];
      if (g.phase !== "tac" || !g.tacPicks || g.tacPicks[seat] || keys.length !== 2 || keys[0] === keys[1] || !keys.every((k) => TACTICS.includes(k))) return; // one choice, final: exactly two different strikes
      g.tacPicks = [...g.tacPicks] as [string[] | null, string[] | null];
      g.tacPicks[seat] = [...keys];
      if (g.tacPicks[0] && g.tacPicks[1]) this.begin(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "ready") {
      if (g.phase !== "lobby" || g.players.some((p) => p === null)) return;
      g.ready = [...(g.ready ?? [false, false])] as [boolean, boolean];
      g.ready[seat] = true;
      this.startIfFull(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "bot") {
      const free = g.players.findIndex((p) => p === null);
      // Only while waiting in the lobby, with a seat free, and only the three levels that exist.
      const level = msg.level;
      if (g.phase !== "lobby" || free === -1 || (level !== "easy" && level !== "medium" && level !== "hard" && level !== "veryhard" && level !== "tutorial")) return send(ws, { type: "error", code: "bad" });
      const label = { easy: ["easy", "leicht"], medium: ["medium", "mittel"], hard: ["hard", "schwer"], veryhard: ["very hard", "sehr schwer"], tutorial: ["tutorial", "Tutorial"] }[level];
      g.players[free] = { name: `Bot (${msg.lang === "en" ? label[0] : label[1]})`, token: crypto.randomUUID(), bot: level };
      this.startIfFull(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "pause" || msg?.type === "resume") {
      this.pauseDue(g);
      const now = Date.now();
      if (msg.type === "pause") {
        if (g.phase !== "play" || g.pausedAt || now < g.startAt) return;
        g.pausedAt = now;
      } else if (g.pausedAt) this.resume(g, now);
      else return;
      await this.persist(g);
      if (g.pausedAt && !this.botMatch(g)) await this.ctx.storage.setAlarm(g.pausedAt + PAUSE_MS);
      this.broadcast();
      return;
    }

    if (msg?.type === "speed") {
      if (g.phase !== "play" || g.pausedAt || !SPEEDS.includes(msg.v)) return;
      const votes: [number, number] = [...(g.votes ?? [1, 1])] as [number, number];
      votes[seat] = msg.v;
      if (this.botMatch(g)) votes[0] = votes[1] = msg.v;
      g.votes = votes;
      if (votes[0] === votes[1] && votes[0] !== (g.speed ?? 1)) {
        const now = Math.max(Date.now(), g.startAt);
        g.speedTick = clockTick(g, now); g.speedAt = now; g.speed = votes[0];
      }
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "loaded") {
      if (!this.loadingNow(g) || !g.loaded) return;
      g.loaded[seat] = true;
      if (g.loaded[0] && g.loaded[1]) this.endLoading(g, Date.now());
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "action") {
      if (this.pauseDue(g)) { await this.persist(g); this.broadcast(); }
      if (g.pausedAt) return send(ws, { type: "error", code: "paused" });
      if (g.phase !== "play" || g.log.length >= MAX_LOG) return send(ws, { type: "error", code: "bad" });
      // a human plays his own seat; the one human of a bot match may also play the bot's seat
      let team: Team = seat;
      if (msg.as !== undefined && msg.as !== seat) {
        const bot = msg.as as Team;
        if ((bot !== 0 && bot !== 1) || !g.players[bot]?.bot || g.players[seat]?.bot) return send(ws, { type: "error", code: "bad" });
        team = bot;
      }
      const last = g.log.length ? g.log[g.log.length - 1].tick : 0;
      const tick = Math.max(last, Math.floor(clockTick(g, Date.now())) + LEAD, LEAD);
      // the test cheats (+/- money) exist only on the test worker and locally: on the live site they never reach the log
      if ((msg.action as { type?: string } | undefined)?.type === "give" && this.env.STAGING !== "1" && this.env.DISCORD_FAKE !== "1") return send(ws, { type: "error", code: "bad" });
      const entry = rtEntry(tick, team, msg.action);
      if (!entry) return send(ws, { type: "error", code: "bad" });
      g.log.push(entry);
      await this.persist(g);
      this.sendAll({ type: "act", entry });
      return;
    }

    if (msg?.type === "over") {
      if ((msg.winner !== 0 && msg.winner !== 1) || !Number.isFinite(msg.tick)) return;
      if (g.phase === "play") {
        g.phase = "over";
        g.pausedAt = 0;
        g.winner = msg.winner;
        g.endTick = Math.max(0, Math.round(msg.tick));
      } else if (g.phase !== "over") return;
      // every browser reports what it saw; the result counts for the statistics only if both humans saw the same
      g.claims = [...(g.claims ?? [null, null])] as [number | null, number | null];
      if (g.claims[seat] === null) {
        g.claims[seat] = msg.winner;
        const st = msg.stats as unknown[] | undefined;
        g.cstats = [...(g.cstats ?? [null, null])] as [[Flat, Flat] | null, [Flat, Flat] | null];
        g.cstats[seat] = Array.isArray(st) ? [cleanFlat(st[0]), cleanFlat(st[1])] : null;
        if (!g.detail) g.detail = cleanDetail(msg.detail);
      }
      await this.settle(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "restart") {
      if (g.phase !== "over") return;
      if (!this.botMatch(g)) {
        // against a human a rematch needs both: one click is only an offer, the other one keeps looking at the statistics and answers when he wants
        const again = [...(g.again ?? [false, false])] as [boolean, boolean];
        again[seat] = msg.cancel !== true;
        g.again = again;
        if (!(again[0] && again[1])) { await this.persist(g); this.broadcast(); return; }
      }
      g.again = [false, false];
      g.phase = "lobby";
      g.ready = [true, true]; // asking for / accepting the rematch is the ready click
      g.log = []; g.winner = null; g.endTick = 0;
      this.startIfFull(g);
      await this.persist(g);
      this.broadcast();
    }
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    // 1005/1006 are reserved and may not be sent back.
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "closing");
    } catch {
      // already closed
    }
    const g = await this.load();
    const att = ws.deserializeAttachment() as Attachment | null;
    if (g.phase === "over" && att && att.seat !== null && g.again?.[att.seat] && !this.online(ws)[att.seat]) {
      g.again = [...g.again] as [boolean, boolean];
      g.again[att.seat] = false; // whoever left no longer offers a rematch
      await this.persist(g);
    }
    if (g.phase === "lobby" && att && att.seat !== null && g.ready?.[att.seat] && !this.online(ws)[att.seat]) {
      g.ready = [...g.ready] as [boolean, boolean];
      g.ready[att.seat] = false; // whoever left is no longer ready
      await this.persist(g);
    }
    this.broadcast(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.broadcast(ws);
  }

  /** The only alarm: the clean-up of an abandoned match. */
  async alarm(): Promise<void> {
    const g = await this.load();
    if (g.phase === "pick" && g.pickEnd && Date.now() >= g.pickEnd) { // the 30 s are over: the factions are drawn by lot, the tactics screen follows
      this.toTactics(g);
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (g.phase === "tac" && g.tacEnd && Date.now() >= g.tacEnd) { // the 15 s are over: the strikes are drawn by lot, the match starts
      this.begin(g);
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (g.phase === "play" && g.loaded && Date.now() >= (g.loadEnd ?? 0)) { // a browser took too long to build the field: the countdown runs on as planned
      g.loaded = undefined; g.loadEnd = 0;
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (this.pauseDue(g)) { // the end of a pause against a human
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (this.ctx.getWebSockets().length === 0) {
      const touched = (await this.ctx.storage.get<number>("touched")) ?? 0;
      if (Date.now() >= touched + EXPIRE_MS) {
        this.g = null;
        await this.ctx.storage.deleteAlarm();
        await this.ctx.storage.deleteAll();
        return;
      }
    }
    await this.ctx.storage.setAlarm(Date.now() + EXPIRE_MS);
  }

  /** Which seats have at least one open connection (a bot is always there). */
  private online(gone?: WebSocket): [boolean, boolean] {
    const on: [boolean, boolean] = [!!this.g?.players[0]?.bot, !!this.g?.players[1]?.bot];
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone || socket.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      if (seat !== null) on[seat] = true;
    }
    return on;
  }

  /** Returns the seat for this player, reusing it if the token matches. */
  private join(g: Stored, name: string, token: string | undefined, who: Attachment): Team | null {
    const account = (p: Player) => { if (who.uid) { p.uid = who.uid; if (who.avatar) p.avatar = who.avatar; } };
    const existing = g.players.findIndex((p) => p && token && p.token === token);
    if (existing !== -1) {
      if (name) g.players[existing]!.name = name;
      account(g.players[existing]!);
      return existing as Team;
    }
    const free = g.players.findIndex((p) => p === null);
    if (free === -1) return null; // spectator
    g.players[free] = { name, token: crypto.randomUUID() };
    account(g.players[free]!);
    return free as Team;
  }

  private botMatch(g: Stored): boolean {
    return g.players.some((p) => !!p?.bot);
  }

  /** Ends the pause and moves the start on by its length (at most PAUSE_MS against a human). */
  private resume(g: Stored, now: number): void {
    const held = now - (g.pausedAt ?? now);
    const shift = this.botMatch(g) ? held : Math.min(held, PAUSE_MS);
    g.startAt += shift;
    if (g.speedAt) g.speedAt += shift;
    g.pausedAt = 0;
  }

  /** True if a pause against a human has run out (and ends it). */
  private pauseDue(g: Stored): boolean {
    if (!g.pausedAt || this.botMatch(g) || Date.now() < g.pausedAt + PAUSE_MS) return false;
    this.resume(g, Date.now());
    return true;
  }

  private startIfFull(g: Stored): void {
    if (g.phase !== "lobby" || g.players.some((p) => p === null)) return;
    const tutorial = g.players.some((p) => p?.bot === "tutorial");
    if (!tutorial && !g.players.every((p, i) => p!.bot || g.ready?.[i])) return; // every human has to click ready, against the bot too
    g.ready = [false, false];
    if (tutorial) { g.picks = [null, null]; this.begin(g); return; } // the tutorial has no factions
    g.phase = "pick";
    g.pickEnd = Date.now() + PICK_MS;
    g.picks = [0, 1].map((i) => (g.players[i]!.bot ? BOT_FACTIONS[Math.floor(Math.random() * BOT_FACTIONS.length)] : null)) as [string | null, string | null];
  }

  /** From the faction pick to the tactics screen: whoever has not chosen a faction gets one by lot; bots choose their two strikes at once. */
  private toTactics(g: Stored): void {
    g.factions = (g.picks ?? [null, null]).map((p) => p ?? PLAYABLE_IDS[Math.floor(Math.random() * PLAYABLE_IDS.length)]) as [string | null, string | null];
    g.picks = undefined; g.pickEnd = 0;
    g.phase = "tac";
    g.tacEnd = Date.now() + TAC_MS;
    g.tacPicks = [0, 1].map((i) => (g.players[i]!.bot ? twoOf() : null)) as [string[] | null, string[] | null];
    if (g.tacPicks[0] && g.tacPicks[1]) this.begin(g);
  }

  /** Starts the match from the tactics screen (or from the lobby in the tutorial): whoever has not chosen gets two strikes by lot. */
  private begin(g: Stored): void {
    const tutorial = g.players.some((p) => p?.bot === "tutorial");
    if (g.phase !== "tac") g.factions = (g.picks ?? [null, null]).map((p) => (tutorial ? null : p ?? PLAYABLE_IDS[Math.floor(Math.random() * PLAYABLE_IDS.length)])) as [string | null, string | null];
    g.tactics = tutorial ? [null, null] : (g.tacPicks ?? [null, null]).map((p) => p ?? twoOf()) as [string[] | null, string[] | null];
    g.picks = undefined; g.pickEnd = 0; g.tacPicks = undefined; g.tacEnd = 0;
    g.phase = "play";
    g.claims = [null, null];
    g.cstats = [null, null];
    g.counted = false;
    g.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    // the browsers build the field first (shared loading screen); the countdown starts when both are done, at the latest after LOAD_MAX_MS
    g.loaded = [!!g.players[0]?.bot, !!g.players[1]?.bot];
    g.loadEnd = Date.now() + LOAD_MAX_MS;
    g.startAt = g.loadEnd + COUNTDOWN_MS;
    if (g.loaded[0] && g.loaded[1]) this.endLoading(g, Date.now());
    this.ctx.waitUntil(this.report(g));
    g.log = [];
    g.winner = null;
    g.endTick = 0;
    g.pausedAt = 0;
    g.speed = 1; g.speedAt = 0; g.speedTick = 0; g.votes = [1, 1];
  }

  /** Ends the loading wait: the countdown runs from `now`. */
  private endLoading(g: Stored, now: number): void {
    g.startAt = now + COUNTDOWN_MS;
    g.loaded = undefined;
    g.loadEnd = 0;
  }

  /** True while the match waits for a browser to build the field. */
  private loadingNow(g: Stored): boolean {
    return g.phase === "play" && !!g.loaded && Date.now() < (g.loadEnd ?? 0);
  }

  /** Tells the admin page that a match is running (best effort, never blocks the match). */
  private async report(g: Stored): Promise<void> {
    try {
      const tutorial = g.players.some((p) => p?.bot === "tutorial");
      if (tutorial) return;
      const bot = g.players.find((p) => p?.bot);
      await this.env.STATS.get(this.env.STATS.idFromName("main")).liveStart(`${this.ctx.id.toString()}:${g.seed}`, bot ? `bot:${bot.bot}` : "human",
        [g.players[0]?.name ?? "", g.players[1]?.name ?? ""], g.factions ?? [null, null], g.v, this.gameName);
    } catch (e) { console.error("live", e); }
  }

  /** Counts the result for the signed-in players once both humans reported the same winner (one human against a bot: that one report). */
  private async settle(g: Stored): Promise<void> {
    if (g.counted || g.phase !== "over" || g.winner === null) return;
    this.ctx.waitUntil(this.env.STATS.get(this.env.STATS.idFromName("main")).liveEnd(`${this.ctx.id.toString()}:${g.seed}`).catch(() => {}));
    const claims = g.claims ?? [null, null];
    const bot = g.players.find((p) => p?.bot);
    const humans = ([0, 1] as const).filter((i) => g.players[i] && !g.players[i]!.bot);
    if (humans.some((i) => claims[i] !== null && claims[i] !== g.winner)) { g.counted = true; return; } // browsers disagree: not counted
    if (!humans.every((i) => claims[i] === g.winner)) return; // still waiting for the other report
    g.counted = true;
    if (bot?.bot === "tutorial") return; // the tutorial does not count
    const uids = g.players.map((p) => p?.uid ?? null) as [string | null, string | null];
    // a match with a player who is not signed in goes to the guest list of the admin page (no account, so no statistics of their own)
    const guests = humans.filter((i) => !uids[i]).length;
    if (guests > 0) {
      try {
        await this.env.STATS.get(this.env.STATS.idFromName("main")).recordGuest({ mask: humans.reduce<number>((m, i) => (uids[i] ? m : m | (1 << i)), 0), id: `${this.ctx.id.toString()}:${g.seed}`, kind: bot ? `bot:${bot.bot}` : "human", names: [g.players[0]?.name ?? "", g.players[1]?.name ?? ""], guests, facs: g.factions ?? [null, null], winner: g.winner, dur: Math.round(g.endTick / 60), ver: VERSION });
      } catch (e) { console.error("guest", e); }
    }
    if (!uids[0] && !uids[1]) return;
    try {
      // statistics count only when every human browser reported the same numbers for both teams
      const reports = humans.map((i) => g.cstats?.[i] ?? null);
      const agree = reports.every((r) => r && canon(r[0]) === canon((reports[0] as [Flat, Flat])[0]) && canon(r[1]) === canon((reports[0] as [Flat, Flat])[1]));
      const stats = agree ? (reports[0] as [Flat, Flat]) : null;
      await this.env.STATS.get(this.env.STATS.idFromName("main")).record({
        id: `${this.ctx.id.toString()}:${g.seed}`, winner: g.winner, uids, stats, dur: Math.round(g.endTick / 60),
        oppUids: [g.players[1]?.uid ?? null, g.players[0]?.uid ?? null],
        names: [g.players[0]?.name ?? "", g.players[1]?.name ?? ""], kind: bot ? `bot:${bot.bot}` : "human",
        facs: g.factions ?? [null, null], ver: g.v, detail: stats ? g.detail ?? null : null,
        ranked: !bot && !!uids[0] && !!uids[1] && (await this.isRankedRoom()), // the lobby says it, never a browser
      });
    } catch (e) {
      console.error("stats", e);
    }
  }

  /** Whether the ranked search paired this match (the lobby remembers it by the id of the match). */
  private async isRankedRoom(): Promise<boolean> {
    const name = this.gameName ?? (await this.ctx.storage.get<string>("gameName")) ?? null;
    return name ? this.env.LOBBY.get(this.env.LOBBY.idFromName("main")).wasRanked(name) : false;
  }

  private async load(): Promise<Stored> {
    if (!this.g) {
      const stored = await this.ctx.storage.get<Stored>("game");
      const running = stored && (stored.phase === "pick" || stored.phase === "tac" || stored.phase === "play");
      if (stored && stored.v !== VERSION && !running) { // a match that is running is NOT reset by a new deploy (Ben 18.12.2026): the browsers hold the rules, the room only relays, so the two players finish on the version they started with (g.v stays the old one, also for the statistics)
        // Stored by an older version of the rules: same players, new match.
        this.g = { ...fresh(), players: stored.players };
        this.startIfFull(this.g);
      } else this.g = { ...fresh(), ...stored };
    }
    return this.g;
  }

  private async persist(g: Stored): Promise<void> {
    this.g = g;
    await this.ctx.storage.put({ game: g, touched: Date.now() });
    await this.ctx.storage.setAlarm(g.phase === "pick" && g.pickEnd ? g.pickEnd + 200 : g.phase === "tac" && g.tacEnd ? g.tacEnd + 200 : g.phase === "play" && g.loaded && g.loadEnd ? g.loadEnd + 200 : Date.now() + EXPIRE_MS);
  }

  /** Everything a browser needs to run the match itself: seed, start time, the log of actions, and the server clock. */
  private broadcast(gone?: WebSocket): void {
    const g = this.g;
    if (!g) return;
    const online = this.online(gone);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      try {
        send(socket, {
          type: "state",
          state: {
            v: g.v, ph: g.phase, seat, seed: g.seed, startAt: g.startAt, loading: this.loadingNow(g), now: Date.now(), log: g.log,
            names: g.players.map((p) => p?.name ?? null), colors: g.players.map((p) => p?.color ?? null), flags: g.players.map((p) => p?.flag ?? null), bots: g.players.map((p) => !!p?.bot), botLv: g.players.map((p) => p?.bot ?? null), online,
            factions: g.phase === "pick" ? (g.picks ?? [null, null]).map((p, i) => (i === seat ? p : null)) : g.factions ?? [null, null], picked: (g.picks ?? [null, null]).map(Boolean), pickEnd: g.pickEnd ?? 0, tacEnd: g.tacEnd ?? 0, tacPicked: (g.tacPicks ?? [null, null]).map(Boolean), tacChosen: g.tacPicks?.[seat ?? 0] ?? null, tactics: g.tactics ?? [null, null], ready: g.ready ?? [false, false], again: g.again ?? [false, false], avatars: g.players.map((p) => p?.avatar ?? null), accounts: g.players.map((p) => !!p?.uid),
            winner: g.winner, endTick: g.endTick, pausedAt: g.pausedAt ?? 0, pauseMax: this.botMatch(g) ? 0 : PAUSE_MS,
            speed: g.speed ?? 1, speedAt: g.speedAt ?? 0, speedTick: g.speedTick ?? 0, votes: g.votes ?? [1, 1],
          },
        });
      } catch {
        // socket already gone
      }
    }
  }

  private sendAll(msg: unknown): void {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        send(socket, msg);
      } catch {
        // socket already gone
      }
    }
  }
}

function send(ws: WebSocket, msg: unknown): void {
  ws.send(JSON.stringify(msg));
}
