// sound-registry.js - one list of every sound of the game (package docs/packages/sound-mixer.md).
// The sound page (/sound, test system only) builds its mixer channels from here. `kind` is not a matter of taste: test/sound-registry.test.ts
// measures it against game.js ('sample' = the branch of sfx()/uiSnd() calls a recording module, 'synth' = drawn by the 8-bit generator),
// and fails when a key of sfx()/uiSnd() is missing here or marked wrongly. Events (ev: true) are sounds outside sfx()/uiSnd().
//   key    the key game.js passes to sfx()/uiSnd(), or an event name
//   fn     'sfx' | 'ui' | 'ev'  (how the game plays it)
//   group  mixer section
//   file   the recording in public/audio/ (samples only)
//   units  unit types/weapons whose shot plays this key (stage list)
export const GROUPS = [
  { id: 'guns', de: 'Schüsse', en: 'Gunshots' },
  { id: 'blasts', de: 'Explosionen & Einschläge', en: 'Blasts & impacts' },
  { id: 'vehicles', de: 'Luft', en: 'Air' },
  { id: 'build', de: 'Bau & Boden', en: 'Building & ground' },
  { id: 'events', de: 'Ereignisse', en: 'Events' },
  { id: 'ui', de: 'Oberfläche', en: 'Interface' },
];

const S = (key, group, de, en, file, units = []) => ({ key, fn: 'sfx', group, de, en, kind: 'sample', file, units });
const Y = (key, group, de, en, units = []) => ({ key, fn: 'sfx', group, de, en, kind: 'synth', units });
const U = (key, de, en) => ({ key, fn: 'ui', group: 'ui', de, en, kind: 'synth', units: [] });
const E = (key, de, en, kind, file) => ({ key, fn: 'ev', group: 'events', de, en, kind, file, ev: true, units: [] });

export const REGISTRY = [
  // gunshots
  S('m16', 'guns', 'Sturmgewehr M16', 'M16 assault rifle', 'm16-shots.m4a', ['m16']),
  S('eli', 'guns', 'Elitesoldat, 3er-Feuerstoß', 'Elite soldier burst', 'eli-burst.wav', ['eli']),
  S('sic', 'guns', 'Sicario, Feuerstoß', 'Sicario burst', 'sic-burst.wav', ['sic']),
  S('btr', 'guns', 'BTR-97, Maschinenkanone', 'BTR-97 autocannon', 'btr-loop.wav', ['btr']),
  S('apc', 'guns', 'Búfalo, Maschinenkanone', 'Búfalo autocannon', 'apc-loop.wav', ['apc']),
  S('vosmg', 'guns', 'Vostok-7, Bug-MG', 'Vostok-7 nose gun', 'vos-loop.wav', ['vos']),
  S('dhe', 'guns', 'DIY-Helikopter, Minigun (Schleife)', 'DIY helicopter minigun (loop)', 'dhe-loop.wav', ['dhe']),
  S('fal', 'guns', 'Guerillero FAL', 'Guerrilla FAL', 'fal-shots.m4a', ['fal']),
  S('bab', 'guns', 'Babushka: Raketenstart (13 Katjuscha-Starts)', 'Babushka: rocket launch (13 Katyusha launches)', 'babushka-rockets.m4a', ['bab']),
  S('babhit', 'guns', 'Babushka: Raketeneinschlag (Anflug und Explosion)', 'Babushka: rocket impact (approach and explosion)', 'babushka-impact.m4a', ['babhit']),
  S('rek', 'guns', 'Rekrutentrupp (Halbautomat)', 'Recruit squad (semi-auto)', 'rek-shots.m4a', ['rek']),
  S('uzi', 'guns', 'Uzi / Kleinkaliber (Schleife)', 'Uzi / small calibre (loop)', 'uzi-loop.m4a', ['uzi']),
  S('pis', 'guns', 'Pistole', 'Pistol', 'pistol-shots.m4a', ['pis']),
  S('och', 'guns', 'Ochotnik, Scharfschütze', 'Ochotnik sniper', 'ochotnik.m4a', ['och']),
  S('mgn', 'guns', 'MG-Nest (Browning)', 'MG nest (Browning)', 'm1919-shot.mp3', ['mgn']),
  S('hmr', 'guns', 'HUM-R, Maschinenkanone', 'HUM-R autocannon', 'humr-loop.wav', ['hmr']),
  S('tgr', 'guns', 'Tigr, Maschinengewehr', 'Tigr machine gun', 'tigr-loop.wav', ['tgr']),
  S('tec', 'guns', 'Technical, M2 Browning', 'Technical, M2 Browning', 'tec-loop.wav', ['tec']),
  S('min', 'guns', 'Mosquito, Minigun (Feuer)', 'Mosquito minigun (fire)', 'mini-fire.mp3', ['min']),
  S('minw', 'guns', 'Mosquito, Minigun (Anlauf)', 'Mosquito minigun (spin-up)', 'mini-spin.mp3', ['minw']),
  S('zar', 'guns', 'Zar, Kampfpanzer', 'Zar battle tank', 'zar-shot.mp3', ['zar']),
  S('mor', 'guns', 'Mörser, Abschuss', 'Mortar launch', 'mortar-shot.mp3', ['mor']),
  S('rpgf', 'guns', 'RPG, Abschuss', 'RPG launch', 'rpg.m4a', ['rpgf']),
  S('snp', 'guns', 'Scharfschütze', 'Sniper', 'sniper-shot.mp3', ['snp']),
  Y('sol', 'guns', 'Soldat / Technical (Salve)', 'Soldier / Technical (burst)', ['sol']),
  Y('stg', 'guns', 'Panzerfaust / Rakete', 'Panzerfaust / rocket', ['stg']),
  Y('gl', 'guns', 'Granatwerfer', 'Grenade launcher', ['gl']),
  S('flame', 'guns', 'Scorcher, Flammenwerfer (Schleife)', 'Scorcher flamethrower (loop)', 'flame-sco.wav', ['flame']),
  S('flob', 'guns', 'Lobster, Flammenwerfer (Schleife)', 'Lobster flamethrower (loop)', 'flame-lob.wav', ['lob']),
  S('kpz', 'guns', 'Kampfpanzer (Terra Firma)', 'Battle tank (Terra Firma)', 'kampfpanzer-shot.mp3', ['kol', 'plz', 'shm']),
  Y('kol', 'guns', 'Panzerkanone (Pak, Schutzpanzer)', 'Cannon (anti-tank gun, other tanks)', ['pak']),
  E('drvmas', 'Mastodon, Fahrgeräusch (Schleife)', 'Mastodon engine (loop)', 'sample', 'mastodon-drive.wav'),
  E('drvtank', 'Kampfpanzer und Zar, Fahrgeräusch (Schleife)', 'Battle tank and Zar engine (loop)', 'sample', 'tank-drive.wav'),
  E('drvcar', 'Boss-SUV, Fahrgeräusch (Schleife)', 'Boss SUV engine (loop)', 'sample', 'car-drive.wav'),
  E('drvheli', 'Alle Helikopter, Rotor (Schleife)', 'All helicopters, rotor (loop)', 'sample', 'heli-rotor.wav'),
  E('drvj1', 'Mosquito, BTR-97, Babushka, Fahrgeräusch (Schleife)', 'Mosquito, BTR-97, Babushka engine (loop)', 'sample', 'jeep-drive1.wav'),
  E('drvj2', 'Tigr, HUM-R, Sanitäts-LKW, Fahrgeräusch (Schleife)', 'Tigr, HUM-R, medic truck engine (loop)', 'sample', 'jeep-drive2.wav'),
  E('drvj3', 'Narco-Pickup und Technical, Fahrgeräusch (Schleife)', 'Narco pickup and Technical engine (loop)', 'sample', 'jeep-drive3.wav'),
  E('drvbik', 'Macheten-Biker, Fahrgeräusch (Schleife)', 'Machete biker engine (loop)', 'sample', 'biker-drive.wav'),
  S('mas', 'guns', 'Mastodon, Kanone', 'Mastodon gun', 'mastodon-shot.m4a', ['mas']),
  S('jav', 'guns', 'Javelin, Abschuss', 'Javelin launch', 'javelin-shot.mp3', ['jav']),
  S('javf', 'guns', 'Javelin, Flug (Rakete steigt auf)', 'Javelin flight (missile climbs)', 'javelin-flight.mp3'),
  Y('dro', 'guns', 'Drohne / Kampfhubschrauber', 'Drone / gunship', ['dro']),
  Y('heli', 'guns', 'Hubschrauber, Bordwaffe', 'Helicopter gun', ['heli']),
  // blasts and impacts
  S('fle', 'blasts', 'Fleisch-Treffer', 'Flesh hit', 'flesh-hits.m4a'),
  S('rpgx', 'blasts', 'RPG, Einschlag', 'RPG impact', 'rpg.m4a'),
  S('mfall', 'blasts', 'Mörser, Pfeifen', 'Mortar whistle', 'mortar.mp3'),
  S('mbang', 'blasts', 'Artillerie, Einschlag', 'Artillery bang', 'artillery-hit.mp3'),
  Y('boom', 'blasts', 'Explosion', 'Explosion'),
  Y('bomb', 'blasts', 'Bombe', 'Bomb'),
  S('molo', 'blasts', 'Molotow, Einschlag', 'Molotov, impact', 'molotov-hit.mp3'),
  Y('nade', 'blasts', 'Handgranate', 'Hand grenade'),
  Y('c4', 'blasts', 'C4 haftet (Sicario)', 'C4 sticks (Sicario)'),
  Y('shell', 'blasts', 'Panzergranate, Einschlag', 'Tank shell impact'),
  S('kpzhit', 'blasts', 'Kampfpanzer, Granaten-Einschlag', 'Battle tank shell impact', 'kpz-hit.mp3'),
  S('bfall', 'blasts', 'Nordstar: Pfeifen und Einschlag der Bombe', 'Nordstar: whistling bomb and explosion', 'bomb-fall.mp3'),
  S('vosf', 'guns', 'Vostok-7, Raketenabschuss', 'Vostok-7 rocket launch', 'vos-rocket.mp3', ['vos']),
  S('vosx', 'blasts', 'Vostok-7, Raketeneinschlag', 'Vostok-7 rocket impact', 'vos-hit.mp3'),
  S('zarhit', 'blasts', 'Zar, Granaten-Einschlag', 'Zar shell impact', 'zar-hit.mp3'),
  Y('imp', 'blasts', 'Treffer (Luft)', 'Impact (air)'),
  S('javx', 'blasts', 'Javelin, Einschlag', 'Javelin impact', 'javelin-hit.mp3'),
  S('volgaf', 'blasts', 'K2-Volga: Start und Flug', 'K2-Volga: launch and flight', 'volga-launch.mp3'),
  S('volgax', 'blasts', 'K2-Volga: Einschlag', 'K2-Volga: impact', 'volga-hit.mp3'),
  S('masi', 'blasts', 'Mastodon, Einschlag', 'Mastodon impact', 'mastodon-hit.mp3'),
  Y('masx', 'blasts', 'Raketenschlag, Einschlag', 'Rocket strike impact'),
  Y('empset', 'blasts', 'EMP, Aufbau', 'EMP charge'),
  Y('emphit', 'blasts', 'EMP, Treffer', 'EMP hit'),
  Y('whi', 'blasts', 'Pfeifen (Artillerie)', 'Whistle (artillery)'),
  S('die', 'blasts', 'Soldat fällt (sechs Schreie, zufällig)', 'Soldier dies (six cries, random)', 'death-kit.wav', ['die']),
  // air
  Y('jet', 'vehicles', 'Flugzeug, Überflug', 'Aircraft fly-over'),
  // building and ground
  Y('step', 'build', 'Schritt (Sand)', 'Footstep (sand)'),
  Y('pick', 'build', 'Schrott aufheben', 'Pick up scrap'),
  Y('ham', 'build', 'Hammer, Haus-Ausbau', 'Hammer, house upgrade'),
  Y('site', 'build', 'Baustelle', 'Building site'),
  Y('tex', 'build', 'Tunnelausgang von Nunca Voltar entsteht', 'Nunca Voltar tunnel exit appears'),
  // events
  Y('alarm', 'events', 'Alarm (Luftschlag)', 'Alarm (air strike)'),
  E('upgrade', 'Forschung fertig', 'Research complete', 'sample', 'upgrade.m4a'),
  E('nuke', 'Atombombe: Explosion (Einschlag)', 'Atomic bomb: explosion (impact)', 'sample', 'nuke-blast2.mp3'),
  E('nukewave', 'Atombombe: Druckwelle', 'Atomic bomb: blast wave', 'sample', 'nuke-wave.mp3'),
  E('nukehouse', 'Atombombe: Häuser stürzen ein', 'Atomic bomb: houses collapse', 'sample', 'house-collapse1.mp3'),
  E('nukewarn', 'Atombombe: Warnsignal (ab dem Auslösen)', 'Atomic bomb: warning signal (from the drop)', 'sample', 'nuke-warning.mp3'),
  E('shock', 'Atombombe: Ohrenfiepen (Shell Shock)', 'Atomic bomb: ringing in the ears (shell shock)', 'sample', 'shell-shock.m4a'),
  E('tick', 'Tick-Klang (20 s)', 'Tick chime (20 s)', 'synth'),
  E('countdown', 'Countdown: 3-2-1', 'Countdown: 3-2-1', 'synth'),
  E('strikevoice', 'Luftschlag: Funkspruch des Piloten', 'Air strike: the pilot\'s call', 'sample', 'strike-order.mp3'),
  E('strikebomb', 'Luftschlag: Anflug und Explosion', 'Air strike: approach and explosion', 'sample', 'strike-bomb.mp3'),
  E('hiss', 'Luftschlag: Jet-Überflug (Zischen)', 'Air strike: jet fly-over (hiss)', 'synth'),
  E('countdownGo', 'Countdown: Start', 'Countdown: go', 'synth'),
  E('fanfare', 'Fanfare', 'Fanfare', 'synth'),
  E('radar', 'Satellit an (GNSS)', 'Satellite on (GNSS)', 'synth'),
  E('radarOff', 'Satellit aus', 'Satellite off', 'synth'),
  E('drumroll', 'Trommelwirbel', 'Drum roll', 'synth'),
  E('tally.count', 'Auswertung: Zähl-Piep', 'Tally: counting blip', 'synth'),
  E('tally.reveal', 'Auswertung: Modell aufgedeckt', 'Tally: model uncovered', 'synth'),
  E('tally.through', 'Auswertung: Durchbruch', 'Tally: breakthrough', 'synth'),
  E('tally.bonus', 'Auswertung: Bonus', 'Tally: bonus', 'synth'),
  E('tally.laugh', 'Auswertung: Lachen', 'Tally: laugh', 'synth'),
  // interface
  { key: 'vsgo', fn: 'ui', group: 'ui', de: 'Beide bereit, Lichtblitz zur Fraktionswahl', en: 'Both ready, flash into the faction pick', kind: 'sample', file: 'vs-go.mp3', units: [] },
  U('hover', 'Karte überfahren', 'Hover a card'),
  U('select', 'Auswählen', 'Select'),
  U('order', 'Bestellen', 'Order'),
  U('unorder', 'Bestellung zurück', 'Un-order'),
  U('open', 'Menü auf', 'Menu open'),
  U('close', 'Menü zu', 'Menu close'),
  U('research', 'Forschung starten', 'Start research'),
  U('build', 'Bauen', 'Build'),
  U('cash', 'Verkaufen / Kasse', 'Sell / cash'),
  U('lack', 'Mangel (Geld/Öl/Chips fehlt)', 'Shortage (money/oil/chips)'),
  U('alarm', 'Warnton', 'Warning tone'),
];

// 'alarm' is both an sfx key (air-strike warning on the field) and a ui key (warning tone): two channels, told apart by fn.
export const channelId = (e) => `${e.fn}:${e.key}`;
export const byChannel = Object.fromEntries(REGISTRY.map((e) => [channelId(e), e]));
