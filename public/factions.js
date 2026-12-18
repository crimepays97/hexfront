// The four factions a player chooses before the match. Pure data (no DOM): the rules (rt.js, sim.js), the server and the start screen use it.
// The bonuses are the only things that change the rules; descriptions, special units, resources and buildings are placeholders for now.

export const FACTION_IDS = ['aegis', 'cartel', 'aurora', 'krasny', 'freedom'];
export const DEFAULT_FACTION = 'aegis';
export const FACTION_SOON = ['aurora']; // shown greyed out as "coming soon": nobody can pick it, the lot and the bots skip it (Ben 17.12.2026)
export const PLAYABLE_IDS = FACTION_IDS.filter((f) => !FACTION_SOON.includes(f));

/** Rule changes of a faction: noWorkers: cannot hire workers, income: added to the base income per second; hp and spd multiply, sat / gnss multiply the price of the satellite station / of the GNSS licence, oil: starts with that oil tower level. */
const MODS = {
  aegis: { hp: 1.1 },
  cartel: { spd: 1.1, noWorkers: 1, income: 2000 }, // no workers at all, for that 2.000 $/s more base income (Bene 18.12.2026)
  aurora: { sat: 0.5, gnss: 0.5 },
  krasny: { oil: 1, oilMax: 7 }, // one derrick upgrade more than everyone else
  freedom: { startWorkers: 2 }, // two workers from the start (Ben 17.12.2026, replaces the 10 % discount); the first one bought still costs 20.000 and the price climbs as usual, 50 stays the maximum
};

/** The rule values of a faction id (anything unknown plays like no faction at all). */
export const facMods = (id) => ({ hp: 1, spd: 1, sat: 1, gnss: 1, oil: 0, oilMax: 6, disc: 1, startWorkers: 0, noWorkers: 0, income: 0, ...(MODS[id] || {}) });
export const cleanFaction = (id) => (FACTION_IDS.includes(id) ? id : DEFAULT_FACTION);

const LOGO = {
  // shield with a chevron and a star: western PMC
  aegis: '<path d="M32 4 55 12v18c0 15-9 25-23 30C18 55 9 45 9 30V12z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 12 47 17v12c0 10-6 17-15 21-9-4-15-11-15-21V17z" fill="currentColor" opacity=".18"/><path d="M19 35 32 24l13 11M19 44 32 33l13 11" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="square"/>',
  // skull: cartel
  cartel: '<path d="M32 6C18 6 10 16 10 28c0 8 4 13 9 16v8h26v-8c5-3 9-8 9-16C54 16 46 6 32 6z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="23" cy="29" r="5.5" fill="currentColor"/><circle cx="41" cy="29" r="5.5" fill="currentColor"/><path d="M32 35 28 43h8z" fill="currentColor"/><path d="M24 52v-6M32 52v-6M40 52v-6" stroke="currentColor" stroke-width="2.5"/><path d="M6 56 58 8M58 56 6 8" stroke="currentColor" stroke-width="2" opacity=".35"/>',
  // eye under a rising sun: intelligence service
  aurora: '<path d="M4 38c9-14 19-20 28-20s19 6 28 20c-9 12-19 18-28 18S13 50 4 38z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="37" r="9" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="37" r="3.5" fill="currentColor"/><path d="M32 3v8M16 8l4 7M48 8l-4 7M5 20l7 4M59 20l-7 4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  // hexagon with a star and a vector arrow: eastern European PMC
  krasny: '<path d="M32 3 56 17v30L32 61 8 47V17z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 14l4.4 9.2 10.1 1.3-7.4 7 1.9 10L32 36.500 23 41.500l1.900-10-7.400-7 10.100-1.300z" fill="currentColor"/><path d="M14 52 50 52M44 46l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/>',
  // a raised fist inside a broken ring: freedom fighters
  freedom: '<path d="M18 31V21a3.500 3.500 0 0 1 7 0v-4a3.500 3.500 0 0 1 7 0v1a3.500 3.500 0 0 1 7 0v3a3.500 3.500 0 0 1 7 0v15c0 6-3 9-6 11v7H24v-7c-4-2-6-5-6-11z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M25 21v11M32 18v14M39 21v11M19 34h26" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/><path d="M24 55h16" stroke="currentColor" stroke-width="3" stroke-linecap="square"/><path d="M6 36A27 27 0 0 1 14 12M58 28A27 27 0 0 1 50 52" fill="none" stroke="currentColor" stroke-width="2" opacity=".35"/>',
};
export const logoSvg = (id) => `<svg class="fc-logo" viewBox="0 0 64 64" aria-hidden="true">${LOGO[id] || ''}</svg>`;

/** Texts (placeholders apart from the bonus line): name, tag line, description, advantages, special units, own resources, own buildings. */
export const FACTIONS = {
  aegis: {
    color: '#3fa34d',
    de: { name: 'Terra Firma', tag: 'Private Militärfirma, westlicher Stil', desc: 'Platzhalter: Eine professionelle, gut ausgerüstete Söldnerfirma. Schwer zu brechen, teuer im Unterhalt.', perks: ['+10 % Lebenspunkte für alle Einheiten', 'Platzhalter: weitere Vorteile folgen'], units: 'Sturmsoldat, Grenadier, Scharfschütze (etwas mehr Reichweite als der Ochotnik), Sanitäts-LKW (heilt 40 HP/s), Javelin, Mosquito, Kampfpanzer, Cobra, Mastodon, Bomber', res: 'Platzhalter: eigene Ressource folgt', bld: 'Platzhalter: eigenes Gebäude folgt' },
    en: { name: 'Terra Firma', tag: 'Private military company, western style', desc: 'Placeholder: a professional, well equipped mercenary firm. Hard to break, expensive to keep.', perks: ['+10% hit points for all units', 'Placeholder: more advantages to come'], units: 'Assault trooper, grenadier, sniper (a little more range than the Ochotnik), medic truck (heals 40 HP/s), Javelin, Mosquito, battle tank, Cobra, Mastodon, bomber', res: 'Placeholder: own resource to come', bld: 'Placeholder: own building to come' },
  },
  cartel: {
    color: '#08080a',
    de: { name: 'Das Drogenkartell', tag: 'Organisierte Kriminalität', desc: 'Platzhalter: Skrupellos, schnell und überall. Das Kartell kauft, was es nicht erobern kann.', perks: ['+10 % Bewegungsgeschwindigkeit für alle Einheiten', 'Keine Arbeiter, dafür +2.000 $/s Grundeinkommen', 'Platzhalter: weitere Vorteile folgen'], units: 'Hoodlum: billiger Schütze mit Uzi (30.000). Macheten-Biker: rast mit der Machete an Infanterie vorbei und köpft sie (70.000)', res: 'Platzhalter: eigene Ressource folgt', bld: 'Platzhalter: eigenes Gebäude folgt' },
    en: { name: 'The Drug Cartel', tag: 'Organised crime', desc: 'Placeholder: ruthless, fast and everywhere. The cartel buys what it cannot conquer.', perks: ['+10% movement speed for all units', 'No workers, but +2,000 $/s base income', 'Placeholder: more advantages to come'], units: 'Hoodlum: cheap gunman with an Uzi (30,000). Machete Biker: races past infantry and beheads them with a machete (70,000)', res: 'Placeholder: own resource to come', bld: 'Placeholder: own building to come' },
  },
  aurora: {
    color: '#3558b0',
    de: { name: 'AURORA Intelligence', tag: 'Geheimdienst', desc: 'Platzhalter: Wer alles sieht, muss nicht alles bekämpfen. Aufklärung vor Feuerkraft.', perks: ['Satellitenstation zum halben Preis', 'GNSS-Lizenz zum halben Preis', 'Platzhalter: weitere Vorteile folgen'], units: 'Radar-LKW: ortet mit seinem Drehstrahl Gegner bis 1.400 weit, auch im Nebel (180.000). Weitere Einheiten folgen', res: 'Platzhalter: eigene Ressource folgt', bld: 'Platzhalter: eigenes Gebäude folgt' },
    en: { name: 'AURORA Intelligence', tag: 'Intelligence service', desc: 'Placeholder: who sees everything does not have to fight everything. Recon before firepower.', perks: ['Satellite station at half price', 'GNSS licence at half price', 'Placeholder: more advantages to come'], units: 'Radar truck: its sweeping beam finds enemies up to 1,400 away, even in the fog (180,000). More units to come', res: 'Placeholder: own resource to come', bld: 'Placeholder: own building to come' },
  },
  freedom: {
    color: '#f2cb1d',
    de: { name: 'Rebellen', tag: 'Widerstandsbewegung', desc: 'Platzhalter: Aus dem Nichts gebaut und aus Schrott geflickt. Wer wenig hat, nutzt alles.', perks: ['Zwei Arbeiter von Anfang an (der erste gekaufte kostet trotzdem 20.000)', 'Platzhalter: weitere Vorteile folgen'], units: 'Guerillero: kampferfahrener Zivilist mit M2-Karabiner, Werte wie der Sturmsoldat (60.000). Tunnelgräber: gräbt Tunnel (30.000). Panzerfaust: Lenkrakete gegen Fahrzeuge, billiger Javelin (200.000). Berittener Guerillero: schnell, mit Pferd als Zusatzleben (150.000). Pionier: repariert Wracks, auch gegnerische (70.000). Technical: schnelles Fahrzeug mit MG (180.000). Befestigung Tunnel: Eingang und Ausgang bis 2000 weit, nur für eigene Infanterie, unsichtbar und unzerstörbar', res: 'Platzhalter: eigene Ressource folgt', bld: 'Platzhalter: eigenes Gebäude folgt' },
    en: { name: 'Rebels', tag: 'Resistance movement', desc: 'Placeholder: built from nothing and patched up from scrap. Who has little uses everything.', perks: ['Two workers from the start (the first one bought still costs 20,000)', 'Placeholder: more advantages to come'], units: 'Guerrillero: battle-hardened civilian with an M2 carbine, the numbers of the assault trooper (60,000). Tunnel digger: digs tunnels (30,000). Panzerfaust: guided rocket against vehicles, a cheaper Javelin (200,000). Mounted Guerrillero: fast, the horse as extra health (150,000). Pioneer: repairs wrecks, enemy ones too (70,000). Technical: fast vehicle with a machine gun (180,000). Emplacement Tunnel: entrance and exit up to 2000 apart, own infantry only, unseen and indestructible', res: 'Placeholder: own resource to come', bld: 'Placeholder: own building to come' },
  },
  krasny: {
    color: '#e0302a',
    de: { name: 'Krasny Vektor', tag: 'Private Militärfirma, osteuropäisch', desc: 'Platzhalter: Rau, genügsam und gut versorgt. Krasny Vektor lebt vom Öl und vom langen Atem.', perks: ['Startet mit Bohrturm Stufe 1', 'Eine Bohrturmstufe mehr als alle anderen: Stufe 7 mit 80 Öl/s'], units: 'Rekruten-Trupp: 5 Soldaten pro Bestellung (100.000). Ochotnik: Scharfschütze mit etwas mehr Schaden. Scorcher: Flammenwerfer. Lobster: Flammenpanzer. BTR-97: Truppentransporter mit schwerem MG und Schützen an beiden Seiten. Babushka: Raketenwerfer', res: 'Platzhalter: eigene Ressource folgt', bld: 'Platzhalter: eigenes Gebäude folgt' },
    en: { name: 'Krasny Vektor', tag: 'Private military company, eastern European', desc: 'Placeholder: rough, frugal and well supplied. Krasny Vektor lives on oil and a long breath.', perks: ['Starts with oil tower level 1', 'One oil tower upgrade more than anyone else: level 7 with 80 oil/s'], units: 'Recruit squad: 5 soldiers per order (100,000). Ochotnik: sniper with a little more damage. Scorcher: flamethrower. Lobster: flame tank. BTR-97: armoured carrier with a heavy machine gun and riflemen on both sides. Babushka: rocket launcher', res: 'Placeholder: own resource to come', bld: 'Placeholder: own building to come' },
  },
};
