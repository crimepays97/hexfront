// Seite /regelwerk, Changelog: liest die Tabellenwerte EINES Stands. Derselbe Weg beim Bauen
// (tools/regelwerk-verlauf.mjs, alter Stand aus git) und im Browser (ausgelieferter Stand), damit beide vergleichbar sind.
// Regel: Feld fehlt = NICHT AUSLESBAR; null = gibt es in diesem Stand nicht. Nie verwechseln.

/** Version des Auslesewegs: nur Stände mit derselben Zahl werden im Browser mit einem frischen Stand verglichen. */
export const READER = 1;
export const TABLES = ['einheiten', 'forschung', 'explosionen', 'ereignisse', 'geraeusche', 'taktik', 'fraktionen', 'fenster', 'regeln'];
// Rohwerte mit verständlichem Namen (Feldnamen in regelwerk-vergleich.js). Alles andere ist intern und steht unter "regeln".
export const UNIT_EXTRA = ['splash', 'blast', 'min', 'heal', 'rocket', 'rocketCd', 'scud.splash', 'scud.raise', 'scud.back', 'scud.flight', 'rockets.n', 'rockets.splash', 'rockets.load', 'pods.n', 'pods.d', 'pods.cd', 'pods.splash', 'cruise.n', 'cruise.load', 'cruise.splash', 'cruise.speed'];
export const FAC_EXTRA = ['hp', 'range', 'disc', 'spd', 'fuel', 'startWorkers', 'income', 'oil', 'oilMax', 'oilSell', 'chipMul', 'workerStep', 'workerOil', 'noWorkers', 'noChips'];

/**
 * text(datei): Inhalt aus public/ oder null, wenn es die Datei nicht gibt. load(datei): das Modul.
 * views: die Fensterliste prüft nur, ob Dateien da sind; das geht zuverlässig nur beim Bauen.
 */
export async function readState({ text, load: importer, views = true }) {
const TEXTS = new Map();
const pull = async (f) => { if (TEXTS.has(f)) return; try { const t = await text(f); if (t != null) TEXTS.set(f, t); } catch { /* nicht lesbar: zählt als nicht da, die Tabelle meldet es */ } };
await Promise.all(['sim.js', 'rt-cards.js', 'rt.js', 'research-tree.js', 'card-tip.js', 'factions.js', 'sound-registry.js', 'tac-pick.js', 'game.js'].map(pull));
for (const seen = ['rt.js'], queue = ['rt.js']; queue.length;) {
  const f = queue.shift(); await pull(f);
  for (const m of (TEXTS.get(f) ?? '').matchAll(/from ["']\.\/([\w./-]+\.js)["']/g)) if (!seen.includes(m[1])) { seen.push(m[1]); queue.push(m[1]); }
}
const has = (f) => TEXTS.has(f);
const src = (f) => { if (!TEXTS.has(f)) throw new Error(`Datei nicht lesbar: ${f}`); return TEXTS.get(f); };
const broken = []; // Dateien, die da sind, aber nicht ausgeführt werden können
const load = async (f) => { if (!has(f)) return null; try { return await importer(f); } catch (e) { broken.push(`${f}: ${String(e.message).split('\n')[0]}`.slice(0, 100)); return null; } };
const r2 = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 1000) / 1000 : n);
const plain = (s) => String(s).replace(/\u00ad/g, '').replace(/<[^>]*>/g, '').replace(/\{\w+\|([^}]*)\}/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const attempt = (fn) => { try { const v = fn(); return v; } catch { return undefined; } };
const set = (f, k, v) => { if (v !== undefined && !(typeof v === 'number' && !Number.isFinite(v))) f[k] = r2(v); };
function flat(obj, pre, out, depth = 0) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = pre ? `${pre}.${k}` : k;
    if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length < 40)) out[key] = r2(v);
    else if (v && typeof v === 'object' && depth < 3 && Object.keys(v).length <= 24 && !(v instanceof Set) && !(v instanceof Map)) flat(v, key, out, depth + 1);
  }
  return out;
}

const sim = await load('sim.js'), rc = await load('rt-cards.js'), rtm = await load('rt.js'), tree = await load('research-tree.js'),
  tip = await load('card-tip.js'), fac = await load('factions.js');

const facName = (f, l = 'de') => fac?.FACTIONS?.[f]?.[l]?.name ?? fac?.FACTIONS?.[f]?.name ?? f;
const cardName = (k, l) => plain(attempt(() => rc.cardName(k, l)) ?? k);
const unitRaw = {}; // interne Rohwerte je Einheit, landen unter "regeln"

async function einheiten() {
  if (!rc?.UNIT_CARDS) return { status: 'fehlt', why: 'keine Kartenliste (rt-cards.js)' };
  // Befestigungen (FORT_CARDS) gehören dazu: auch ihre Werte ändern sich.
  const keys = [...new Set([...rc.UNIT_CARDS, ...(rc.DRAFT_CARDS ?? []), ...(rc.FORT_CARDS ?? [])])];
  const tipSrc = has('card-tip.js') ? src('card-tip.js') : '';
  const knowsFaction = /function cardStats\([^)]*faction/.test(tipSrc);
  const rows = {};
  for (const k of keys) {
    const f = rc.UNIT_FACTION?.[k] ?? rc.FORT_FACTION?.[k];
    const c = {};
    set(c, 'price', attempt(() => (rc.unitPrice ? rc.unitPrice(k, f, {}) : rc.cardPrice(k))));
    set(c, 'chips', attempt(() => (rc.unitChips ? rc.unitChips(k, f, {}) || null : rc.chipPrice ? rc.chipPrice(k) || null : null)));
    set(c, 'fac', f ? facName(f) : 'Alle');
    const s = tip ? attempt(() => tip.cardStats(k, {}, f)) : undefined;
    const m = fac?.facMods && f ? fac.facMods(f) : null;
    if (s) {
      const bonusUnknown = !knowsFaction && m;
      // Liefert die Karte einen Wert noch gar nicht (Schlüssel fehlt), ist er NICHT AUSLESBAR, nicht "gab es nicht".
      if ('hp' in s && !(bonusUnknown && (m.hp ?? 1) !== 1)) set(c, 'hp', s.hp == null ? null : Math.round(s.hp));
      const dmg = k === 'bmb' && sim?.BMB ? sim.BMB.dmg : s.dmg;
      if ('dmg' in s) set(c, 'dmg', dmg || null);
      if ('cd' in s) set(c, 'cd', dmg ? s.cd ?? null : null);
      if ('range' in s && !(bonusUnknown && m.range)) set(c, 'range', s.range || null);
      if ('speed' in s) set(c, 'speed', s.speed ?? null);
      if ('fuel' in s) set(c, 'fuel', s.fuel || null);
      if ('armorVal' in s) set(c, 'armor', s.armorVal || null);
      if ('penVal' in s) set(c, 'pen', s.penVal || null);
    }
    const html = tip ? attempt(() => tip.cardTip(k, 'de', {}, f)) : undefined;
    const d = typeof html === 'string' ? html.match(/class="ct-desc">([^<]*)</) : null;
    if (d) c.desc = plain(d[1]);
    // übrige Rohwerte aus den Spielregeln (Nachladen, Splitterkreis usw.), ohne die schon oben gezeigten
    const raw = sim?.WEAPONS?.[k] ?? sim?.UNITS?.[k];
    if (raw) for (const [rk, v] of Object.entries(flat(raw, '', {}))) {
      if (['d', 'hp', 'cd', 'r', 's', 'c', 'fuel'].includes(rk)) continue;
      if (UNIT_EXTRA.includes(rk)) c[`x.${rk}`] = v; else (unitRaw[k] ??= {})[`x.${rk}`] = v;
    }
    const draft = (rc.DRAFT_CARDS ?? []).includes(k); // Entwurf: in keiner Partie bestellbar
    rows[k] = { n: cardName(k, 'de') + (draft ? ' (Entwurf)' : ''), en: cardName(k, 'en') + (draft ? ' (draft)' : ''), g: f ? facName(f) : 'Alle', ge: f ? facName(f, 'en') : 'All', f: c };
  }
  return { status: 'ok', rows };
}

async function forschung() {
  if (!tree?.nodesOf) return { status: 'fehlt', why: 'research-tree.js gab es noch nicht; ältere Forschung stand an anderem Ort' };
  const rows = {};
  const needs = { fact: 'Waffenfabrik', air: 'Flugplatz', meth: 'Drogenlabor', sat: 'Satellitenstation' };
  for (const f of ['aegis', 'cartel', 'krasny', 'freedom', 'aurora']) {
    if (fac?.FACTION_SOON && (fac.FACTION_SOON.has?.(f) ?? fac.FACTION_SOON.includes?.(f))) continue;
    for (const n of attempt(() => tree.nodesOf(f)) ?? []) {
      const shared = tree.COMMON?.some((x) => x.k === n.k);
      const key = shared ? n.k : `${f}-${n.k}`;
      const c = {};
      set(c, 'price', attempt(() => (tree.researchCost ? tree.researchCost(n.k, f) : n.c)));
      set(c, 'secs', attempt(() => (tree.researchTime ? tree.researchTime(n.k, f) : undefined)));
      set(c, 'tier', n.t ?? null);
      const nb = tree.NEEDS_BUILD?.[n.k];
      set(c, 'req', [...(n.req ?? []).map((r) => attempt(() => tree.nodeOf(r, f).nm[0]) ?? r), ...(nb ? [(needs[nb[0]] ?? nb[0]) + (nb[1] > 1 ? ` Stufe ${nb[1]}` : '')] : [])].join(', ') || null);
      if (tree.forkOther) set(c, 'fork', attempt(() => tree.forkOther(n.k, f)?.nm[0] ?? null));
      if (n.wh) set(c, 'desc', plain(n.wh[0]).replace?.(/[{}]/g, '') ?? plain(n.wh[0]));
      rows[key] = { n: plain(n.nm[0]), en: plain(n.nm[1] ?? n.nm[0]), g: shared ? 'Alle' : facName(f), ge: shared ? 'All' : facName(f, 'en'), f: c };
    }
  }
  return Object.keys(rows).length ? { status: 'ok', rows } : { status: 'fehler', why: 'Forschungsliste leer' };
}

async function explosionen() {
  if (!sim?.UNITS) return { status: 'fehlt', why: 'keine Spielregeln (sim.js)' };
  const { NUKE, BMB, STRIKE, GUNSHIP, UNITS, WEAPONS = {}, TANK_SPLASH, MAS_SPLASH, C4, MINE, FIRE, FALLOUT } = sim;
  const rows = {};
  const ex = (id, n, en, o) => { const f = {}; for (const [k, v] of Object.entries(o)) set(f, k, v); rows[id] = { n, en, g: 'Explosionen', ge: 'Explosions', f }; };
  if (NUKE) ex('nuke', 'Atombombe', 'Atom bomb', { dmg: NUKE.dmg ?? null, r: NUKE.r ?? null, wave: NUKE.wave?.r ?? null, wkill: NUKE.wave?.kill ?? null, wdmg: NUKE.wave?.dmg ?? null, radsecs: NUKE.secs ?? null, rad: NUKE.hurt ?? null });
  if (FALLOUT && UNITS.vol) ex('volnuke', 'K2-Volga mit Atomsprengkopf', 'K2-Volga with nuclear warhead', { dmg: UNITS.vol.d, r: UNITS.vol.scud?.splash ?? undefined, radsecs: FALLOUT.secs, rad: FALLOUT.hurt });
  if (UNITS.vol?.scud) ex('vol', 'K2-Volga (normale Rakete)', 'K2-Volga (standard missile)', { dmg: UNITS.vol.d, r: UNITS.vol.scud.splash });
  if (BMB) ex('bomb', 'Fliegerbombe (Nordstar)', 'Aerial bomb (Nordstar)', { dmg: BMB.dmg, r: BMB.splash });
  if (STRIKE) ex('strike', 'Luftschlag (je Bombe)', 'Air strike (per bomb)', { dmg: STRIKE.dmg, r: STRIKE.splash });
  for (const g of GUNSHIP?.guns ?? []) ex(`gun-${g.key}`, g.key === 'heavy' ? 'Kampfflugzeug, schwere Kanone' : 'Kampfflugzeug, leichte Kanone', g.key === 'heavy' ? 'Gunship, heavy gun' : 'Gunship, light gun', { dmg: g.dmg, r: g.r });
  if (UNITS.mor) ex('mor', 'Mörsergranate', 'Mortar shell', { dmg: UNITS.mor.d, r: UNITS.mor.spl ?? undefined });
  if (WEAPONS.gl) ex('nade', 'Handgranate (Grenadier)', 'Hand grenade', { dmg: WEAPONS.gl.d, r: WEAPONS.gl.blast ?? undefined });
  if (WEAPONS.mol) ex('mol', 'Molotow-Flasche', 'Molotov cocktail', { dmg: WEAPONS.mol.d, r: WEAPONS.mol.blast ?? undefined, burnsecs: FIRE?.secs, burn: FIRE?.dps });
  if (WEAPONS.jav) ex('jav', 'Javelin-Rakete', 'Javelin missile', { dmg: WEAPONS.jav.d });
  if (TANK_SPLASH && UNITS.kol) ex('kol', 'Panzergranate (Kampfpanzer)', 'Tank shell', { dmg: TANK_SPLASH.share === undefined ? undefined : UNITS.kol.d * TANK_SPLASH.share, r: TANK_SPLASH.r });
  if (MAS_SPLASH && UNITS.mas) ex('mas', 'Mastodon-Granate', 'Mastodon shell', { dmg: MAS_SPLASH.share === undefined ? undefined : UNITS.mas.d * MAS_SPLASH.share, r: MAS_SPLASH.r });
  if (C4) ex('c4', 'C4-Ladung (Sicario)', 'C4 charge', { dmg: C4.dm });
  if (MINE) ex('mine', 'Sprengfalle (Wrack)', 'Booby trap (wreck)', { dmg: MINE.dm, r: MINE.r });
  return { status: 'ok', rows };
}

// Nur die Frage "gibt es das Ereignis": die Reaktionen (Ton, Bild ...) sind aus altem Code nicht verlässlich ablesbar.
const EVN = { fire: 'Schuss', muzzle: 'Mündungsfeuer', hit: 'Geschoss trifft', ground: 'Geschoss schlägt im Boden ein', death: 'Einheit wird zerstört oder stirbt', swish: 'Macheten-Biker holt aus', chop: 'Macheten-Hieb des Bikers', flame: 'Flammenwerfer-Strahl', zap: 'Schuss mit sichtbarer Linie', spin: 'Minigun läuft an', mortar: 'Artillerie oder Mörser feuert', javfire: 'Panzerabwehr-Rakete startet', javhit: 'Panzerabwehr-Rakete schlägt ein', airhit: 'Rakete platzt in der Luft', stfire: 'Rauchwolke an der Abschussstelle', rkt: 'Rakete fliegt los', rkthit: 'Rakete oder Sprengsatz explodiert', nade: 'Granate oder Molotow-Flasche explodiert', molfire: 'Boden fängt an zu brennen', c4throw: 'C4-Ladung wird geworfen', c4: 'C4-Ladung haftet am Fahrzeug', bmbdrop: 'Nordstar wirft eine Bombe', bmbhit: 'Fliegerbombe schlägt ein', bld: 'Haus stürzt ein', take: 'Haus wird eingenommen', carout: 'Besatzung steigt am Haus aus', evac: 'Kartellboss zieht um', flee: 'Einheit flieht', bail: 'Besatzung verlässt das Fahrzeug', dismount: 'Fahrer steigt ab', home: 'Einheit verlässt das Spielfeld', tunIn: 'Einheit geht in den Tunnel', tunOut: 'Einheit kommt aus dem Tunnel', expire: 'Einheit wird abgezogen', spawn: 'Neue Einheit erscheint', built: 'Bau ist fertig', researched: 'Forschung ist fertig', jet: 'Luftschlag-Flugzeug kommt', strike: 'Luftschlag', impact: 'Luftschlag- oder Artillerie-Einschlag', nuke: 'Atombombe ist unterwegs (Warnung)', nukehit: 'Atombombe schlägt ein', gunship: 'Kampfflugzeug kommt', gunfire: 'Kampfflugzeug feuert', gunhit: 'Geschoss des Kampfflugzeugs schlägt ein', empset: 'EMP-Angriff wird gestartet', emphit: 'EMP schlägt zu', gnssOff: 'Satellitennavigation fällt aus', bounty: 'Geld verdient (+Betrag)', through: 'Durchbruch ins Gegnerende', win: 'Partie ist entschieden' };
async function ereignisse() {
  if (!has('rt.js')) return { status: 'fehlt', why: 'rt.js gab es noch nicht' };
  const files = ['rt.js'];
  for (const f of files) for (const m of src(f).matchAll(/from ["']\.\/([\w./-]+\.js)["']/g)) if (!files.includes(m[1]) && has(m[1])) files.push(m[1]);
  const rows = {}; let unread = 0;
  for (const f of files) {
    const t = src(f);
    for (const m of t.matchAll(/\bev(?:ents)?\??\.push\(/g)) {
      let d = 0, j = m.index + m[0].length - 1;
      for (; j < t.length; j++) { if (t[j] === '(') d++; else if (t[j] === ')' && --d === 0) break; }
      const args = t.slice(m.index, j + 1);
      const found = [...args.matchAll(/\bk: ?(?:[\w.]+ \? )?["'](\w+)["'](?: : ["'](\w+)["'])?/g)].flatMap((x) => [x[1], x[2]]).filter(Boolean);
      if (!found.length) unread++;
      for (const k of found) rows[k] = { n: EVN[k] ?? `Ereignis „${k}“`, en: k, g: 'Ereignisse', ge: 'Events', f: {} };
    }
  }
  return Object.keys(rows).length ? { status: 'ok', rows, unread } : { status: 'fehler', why: 'keine Ereignisse gefunden (andere Schreibweise)' };
}

async function geraeusche() {
  const reg = await load('sound-registry.js');
  if (!reg?.REGISTRY) return { status: 'fehlt', why: 'sound-registry.js (Verzeichnis der Geräusche) gab es noch nicht' };
  const game = src('game.js').split('\n');
  const branch = (key) => game.find((l) => l.startsWith(`else if(k==='${key}')`) || l.startsWith(` else if(k==='${key}')`) || l.startsWith(`if(k==='${key}')`));
  const groups = Object.fromEntries((reg.GROUPS ?? []).map((g) => [g.id, g.de]));
  const rows = {};
  for (const e of reg.REGISTRY) {
    const c = {};
    set(c, 'group', groups[e.group] ?? e.group);
    set(c, 'source', e.kind === 'sample' ? 'Aufnahme (Datei)' : 'im Code erzeugt');
    set(c, 'file', e.kind === 'sample' ? e.file ?? null : null);
    if (e.fn === 'sfx' && e.kind === 'sample') {
      const m = branch(e.key)?.match(/\(AC,o,t,(?:T\|\|[\d.]+,)?(\d*\.?\d+)[,)]/) ?? branch(e.key)?.match(/o\.gain\.value\*(\d*\.?\d+),pn/);
      if (m) c.level = Number(m[1]);
    }
    rows[`${e.fn}-${e.key}`] = { n: e.de ?? e.key, en: e.en ?? e.key, g: 'Geräusche', ge: 'Sounds', f: c };
  }
  return { status: 'ok', rows };
}

async function taktik() {
  if (!rtm?.TACTICS || !sim) return { status: 'fehlt', why: 'keine Liste der Taktikschläge (rt.js TACTICS)' };
  const { STRIKE, EMP, GUNSHIP, NUKE, DT } = sim, { RT, TACTICS, tacPrice } = rtm;
  const sec = (t) => (t === undefined || DT === undefined ? undefined : Math.round(t * DT * 100) / 100);
  const pick = await load('tac-pick.js');
  const EN = { strike: ['Luftschlag', 'Air strike'], emp: ['EMP', 'EMP'], gunship: ['Kampfflugzeug (Gunship)', 'Gunship'], nuke: ['Atombombe', 'Atom bomb'], para: ['Fallschirmabwurf', 'Parachute drop'], recon: ['Radaraufklärung', 'Radar scan'], drive: ['Drive-by-Überfall', 'Drive-by'], mines: ['Minenfeld', 'Minefield'] };
  const tn = await load('tac-new.js');
  const rows = {};
  for (const k of TACTICS) {
    const c = {};
    set(c, 'price', attempt(() => tacPrice?.(null, 0, k)));
    if (k === 'strike' && STRIKE) { set(c, 'cool', sec(RT.strikeCool)); set(c, 'delay', STRIKE.from); set(c, 'dmg', STRIKE.dmg); set(c, 'count', STRIKE.bombs); set(c, 'r', STRIKE.r); set(c, 'hit', STRIKE.splash); }
    if (k === 'emp' && EMP) { set(c, 'cool', sec(RT.empCool)); set(c, 'delay', EMP.delay); set(c, 'secs', EMP.secs); set(c, 'r', EMP.r); set(c, 'slow', EMP.slow === undefined ? undefined : Math.round((1 - EMP.slow) * 100)); }
    if (k === 'gunship' && GUNSHIP) { set(c, 'grow', RT.tacGrow === undefined ? undefined : Math.round((RT.tacGrow - 1) * 100)); set(c, 'cool', sec(RT.gunCool)); set(c, 'secs', GUNSHIP.secs); }
    if (k === 'nuke' && NUKE) { set(c, 'delay', NUKE.delay); set(c, 'secs', NUKE.secs); set(c, 'dmg', NUKE.dmg); set(c, 'r', NUKE.r); set(c, 'wave', NUKE.wave?.r ?? null); set(c, 'kill', NUKE.wave?.kill ?? null); set(c, 'wdmg', NUKE.wave?.dmg ?? null); }
    if (tn?.TAC_NEW?.[k]) { set(c, 'cool', tn.TAC_NEW[k].cool); set(c, 'r', tn.TAC_NEW[k].r); }
    if (k === 'para' && tn?.PARA) { set(c, 'delay', tn.PARA.delay); set(c, 'count', tn.PARA.men.length); }
    if (k === 'recon' && tn?.TAC_NEW) set(c, 'secs', tn.TAC_NEW.recon.life);
    if (k === 'drive' && tn?.DRIVE) { set(c, 'count', tn.DRIVE.n); set(c, 'dmg', tn.DRIVE.hit); }
    if (k === 'mines' && tn?.MINES) { set(c, 'count', tn.MINES.n); set(c, 'dmg', tn.MINES.dmg); set(c, 'secs', tn.MINES.secs); set(c, 'hit', tn.MINES.r); }
    const d = attempt(() => pick?.tacText?.(k, 'de'));
    if (d) c.desc = plain(d);
    rows[k] = { n: EN[k]?.[0] ?? k, en: EN[k]?.[1] ?? k, g: 'Taktikschläge', ge: 'Tactical strikes', f: c };
  }
  for (const g of GUNSHIP?.guns ?? []) {
    const c = {};
    set(c, 'dmg', g.dmg); set(c, 'house', g.house); set(c, 'count', g.rounds); set(c, 'hit', g.r); set(c, 'reload', sec(g.every)); set(c, 'flight', sec(g.flight));
    rows[`gun-${g.key}`] = { n: g.key === 'heavy' ? 'Gunship: Schweres Geschütz' : 'Gunship: Leichtes Geschütz', en: g.key === 'heavy' ? 'Gunship: heavy gun' : 'Gunship: light gun', g: 'Geschütze', ge: 'Guns', f: c };
  }
  return { status: 'ok', rows };
}

async function fraktionen() {
  if (!fac?.FACTIONS || !fac.facMods) return { status: 'fehlt', why: 'factions.js gab es noch nicht' };
  const ids = fac.PLAYABLE_IDS ?? fac.FACTION_IDS;
  const RT = rtm?.RT ?? {};
  const rows = {};
  for (const id of ids) {
    const m = fac.facMods(id), F = fac.FACTIONS[id], lore = fac.LORE?.[id];
    const c = {};
    set(c, 'diff', lore ? fac.DIFF_TXT?.de?.[lore.diff] ?? lore.diff : undefined);
    if (lore?.de) c.desc = plain(lore.de);
    // Rohwerte der Fraktion; fehlt ein Schalter in einem alten Stand, gab es den Bonus nicht (null).
    for (const [k, v] of Object.entries(flat(m, '', {}))) if (FAC_EXTRA.includes(k)) c[`x.${k}`] = v;
    const own = rc?.UNIT_FACTION ? rc.UNIT_CARDS.filter((k) => (rc.cardIn ? rc.cardIn(k, id) : rc.UNIT_FACTION[k] === id)) : null;
    if (own) { c.unitCount = own.length; c.units = own.map((k) => cardName(k, 'de')).sort().join(', '); }
    const nodes = attempt(() => tree?.nodesOf(id));
    if (nodes) { c.research = nodes.length; set(c, 'researchSum', nodes.reduce((a, n) => a + (tree.researchCost ? tree.researchCost(n.k, id) : n.c), 0)); }
    if (tree?.CHEAP_WORKS && RT.buildCost) set(c, 'worksPrice', tree.CHEAP_WORKS.includes(id) ? RT.buildCostCheap : RT.buildCost.fact);
    if (rc?.tacOpen) c.nuke = rc.tacOpen('nuke', id) ? 'ja' : 'nein';
    rows[id] = { n: facName(id), en: facName(id, 'en'), g: facName(id), ge: facName(id, 'en'), f: c };
  }
  return { status: 'ok', rows };
}

// Fensterliste: nur Ansichten mit EIGENER Datei sind rückwirkend belegbar (Datei da = Ansicht da).
const VIEWS = { 'changelog-menu.js': 'Patchnotes', 'units-menu.js': 'Kommandozentrale', 'unit-stage-view.js': 'Vorführraum', 'duel-view.js': 'Duell-Simulator', 'map-editor.js': 'Map-Editor', 'flag-designer.js': 'Flaggen-Designer', 'stats-view.js': 'Statistik', 'leaderboard.js': 'Rangliste', 'benchmark.js': 'Grafik testen', 'waiting.js': 'Warteraum', 'duo-lobby.js': 'Lobby zwei gegen zwei', 'pick.js': 'Fraktionswahl', 'tac-pick.js': 'Taktikwahl', 'tutorial.js': 'Tutorial-Hinweise', 'minimap.js': 'Minikarte', 'wave-bar.js': 'Wellen-Leiste', 'tactic-bar.js': 'Leiste für das Verhalten der Truppen', 'finale.js': 'Schlussszene', 'admin-page.html': 'Admin-Seite', 'sound-page.html': 'Sound-Seite', 'gallery.html': 'Modell-Galerie', 'model-view.html': 'Soldaten-Ansicht', 'fx-lab.html': 'Schuss-Ansicht', 'debris-view.html': 'Trümmer-Ansicht', 'death-view.html': 'Todes-Animationen', 'daria-view.html': 'Entwurf DARIA', 'world-view.html': 'Welt-Ansicht', 'props-view.html': 'Requisiten-Ansicht', 'rt-view.html': 'Spielfeld-Testansicht', 'perf-view.html': 'Leistungs-Messansicht' };
async function fenster() {
  if (!views) return { status: 'fehlt', why: 'wird nur beim Bauen geprüft' };
  await Promise.all(Object.keys(VIEWS).map(pull));
  const rows = {};
  for (const [f, n] of Object.entries(VIEWS)) if (has(f)) rows[f] = { n, en: n, g: 'Fenster', ge: 'Views', f: {} };
  return { status: 'ok', rows };
}

// Regelwerte, die in keiner der acht Tabellen stehen (Wirtschaft, Bauzeiten, Häuser ...): damit beim Vergleich nichts still fehlt.
async function regeln() {
  if (!rtm?.RT || !sim) return { status: 'fehlt', why: 'rt.js RT gab es noch nicht' };
  const rows = {};
  const skip = new Set(['UNITS', 'WEAPONS', 'NUKE', 'STRIKE', 'EMP', 'GUNSHIP', 'BMB', 'C4', 'MINE', 'FIRE', 'FALLOUT', 'TANK_SPLASH', 'MAS_SPLASH']);
  const add = (where, obj) => {
    for (const [name, v] of Object.entries(obj)) {
      if (skip.has(name) || !/^[A-Z][A-Z0-9_]*$/.test(name) || typeof v === 'function') continue;
      const f = typeof v === 'object' && v ? flat(v, '', {}) : typeof v === 'number' ? { wert: r2(v) } : {};
      if (Object.keys(f).length) rows[`${where}.${name}`] = { n: `${name} (${where}.js)`, en: name, g: 'Regelwerte', ge: 'Rules', f: Object.fromEntries(Object.entries(f).map(([k, x]) => [`x.${k}`, x])) };
    }
  };
  add('rt', rtm); add('sim', sim);
  for (const [k, f] of Object.entries(unitRaw)) rows[`einheit.${k}`] = { n: `${cardName(k, 'de')} (interne Werte)`, en: k, g: 'Regelwerte', ge: 'Rules', f };
  for (const id of fac?.PLAYABLE_IDS ?? fac?.FACTION_IDS ?? []) {
    const f = Object.fromEntries(Object.entries(flat(fac.facMods?.(id) ?? {}, '', {})).filter(([k]) => !FAC_EXTRA.includes(k)).map(([k, v]) => [`x.${k}`, v]));
    if (Object.keys(f).length) rows[`fraktion.${id}`] = { n: `${facName(id)} (interne Werte)`, en: id, g: 'Regelwerte', ge: 'Rules', f };
  }
  if (rc) add('rt-cards', { CHIP_PRICE: rc.CHIP_PRICE, TIER_PLACES: rc.TIER_PLACES, SCRAP_PRICE: rc.SCRAP_PRICE, RECRUIT: rc.RECRUIT });
  return { status: 'ok', rows };
}

const flatState = {}, status = {}, names = {};
for (const [t, fn] of Object.entries({ einheiten, forschung, explosionen, ereignisse, geraeusche, taktik, fraktionen, fenster, regeln })) {
  let tab;
  try { tab = await fn(); if (tab.status === 'fehlt' && broken.length) tab = { status: 'fehler', why: `Code dieses Stands lässt sich nicht ausführen (${broken[0]})` }; }
  catch (e) { tab = { status: 'fehler', why: String(e.message).split('\n')[0].slice(0, 160) }; }
  status[t] = tab.status !== 'ok' ? `${tab.status}: ${tab.why ?? ''}` : broken.length ? `teilweise: ein Teil des Codes lief nicht (${broken[0]})` : 'ok';
  for (const [k, row] of Object.entries(tab.rows ?? {})) {
    flatState[`${t}|${k}|@`] = 1;
    names[`${t}|${k}`] = [row.n, row.en, row.g, row.ge];
    flatState[`${t}|${k}|name`] = row.n; // Umbenennung ist eine Änderung, der Schlüssel bleibt gleich
    for (const [f, v] of Object.entries(row.f)) flatState[`${t}|${k}|${f}`] = v;
  }
}
return { flat: flatState, status, names };
}
