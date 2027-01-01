// Baut die Tabellen der Seite im Browser aus den ausgelieferten Spielmodulen: nichts ist eingefroren außer den mit Datum
// gekennzeichneten Angaben. Jede Tabelle wird einzeln gebaut; scheitert eine, zeigt nur sie einen Hinweis.

/** Stand der Angaben, die sich nicht aus ausgelieferten Dateien lesen lassen (Tests, Handskripte, Server-Einstellung). */
import { AUDIT } from './regelwerk-befunde.js';
import { metres, PER_METRE } from './metres.js';
export const FIXED_DATE = '23.12.2026';
/** Von Hand geschriebene Angaben (Namen, Erklärtexte, nachgelesene ja/nein-Felder). Die Zahlen daneben sind aktuell. */
export const HAND_DATE = '22.12.2026';

/** Tabelle: [von Hand gepflegte Spalten, was sonst noch von Hand ist]. Die Spalten bekommen in der Seite ein *. */
const HAND = {
  einheiten: [[], 'die Einteilung in Infanterie, Fahrzeuge und Flugzeuge'],
  forschung: [['req'], 'die Namen der nötigen Gebäude'],
  explosionen: [['name', 'push', 'burn', 'rad', 'house', 'shake', 'sound'], 'welche Explosionen aufgelistet sind (Zahlen für Schaden, Wirkkreis, Krater sind aktuell)'],
  ereignisse: [['name'], 'die Gruppen und einzelne nachgelesene ja/nein-Felder'],
  geraeusche: [['when'], 'die Beschreibung der Auslöser'],
  taktik: [['uses', 'own', 'houses', 'effect'], 'die Erklärungen zu Strategien und Geschützen'],
  fraktionen: [['resource', 'buildings'], null],
  fenster: [['name', 'where', 'de', 'en', 'test', 'hand', 'skript'], `welche Ansichten aufgelistet sind; live geprüft wird nur, ob die Stelle im Code noch da ist. Tests und Skripte: Stand vom ${FIXED_DATE}`],
};
const NOW = 'Beim Öffnen der Seite am Spielcode geprüft.';
const TEST_STAND = {
  "start": [false, "ja", "ui-shots.mjs"],
  "bot": [false, "ja", "ui-shots.mjs"],
  "konto": [false, "nein", null],
  "notiz": [false, "nein", null],
  "neu": [false, "nein", null],
  "einheiten": [false, "nein", null],
  "vorfuehr": [false, "nein", null],
  "duell": [false, "nein", null],
  "flaggen": [false, "nein", null],
  "statistik": [false, "nein", null],
  "rangliste": [false, "nein", null],
  "grafiktest": [false, "ja", "gfx-menu.mjs"],
  "name": [false, "nein", null],
  "warten": [false, "ja", "ui-shots-extra.mjs"],
  "duo": [false, "nein", null],
  "bereit": [false, "ja", "ui-shots-duo.mjs"],
  "fraktion": [false, "ja", "game-check.mjs"],
  "taktikwahl": [false, "nein", null],
  "laden": [false, "nein", null],
  "zuschauer": [false, "ja", "ui-shots-duo.mjs"],
  "tutorial": [false, "ja", "ui-shots-extra.mjs"],
  "konsole": [false, "ja", "ui-shots.mjs"],
  "punkte": [false, "ja", "ui-shots.mjs"],
  "karte": [false, "nein", null],
  "einheitfenster": [false, "ja", "ui-shots-extra.mjs"],
  "kartentipp": [false, "ja", "ui-shots.mjs"],
  "wellen": [false, "nein", null],
  "taktikmodus": [false, "nein", null],
  "pause": [false, "ja", "ui-shots.mjs"],
  "menuefrage": [false, "ja", "ui-shots-duo.mjs"],
  "befehlszeile": [false, "nein", null],
  "kauf-einheiten": [false, "ja", "ui-shots.mjs"],
  "kauf-gebaeude": [false, "ja", "ui-shots.mjs"],
  "kauf-befestigung": [false, "ja", "ui-shots.mjs"],
  "kauf-taktik": [false, "ja", "ui-shots.mjs"],
  "gebaeude": [false, "ungeprüft", "ui-shots.mjs, ui-shots-extra.mjs, ui-states.mjs (suchen den falschen Namen)"],
  "haus": [false, "nein", null],
  "forschung": [false, "nein", null],
  "sound-panel": [false, "nein", null],
  "soundseite": [false, "nein", null],
  "einstellungen": [false, "ja", "ui-shots-duo.mjs"],
  "sprache": [false, "ja", "ui-shots-duo.mjs"],
  "hilfe": [false, "ja", "ui-shots-duo.mjs"],
  "abschluss": [false, "ja", "ui-shots-extra.mjs"],
  "endstatistik": [false, "ja", "ui-shots-duo.mjs"],
  "wiederholung": [false, "ja", "ui-shots-duo.mjs"],
  "vorbei": [false, "ja", "ui-shots-duo.mjs"],
  "admin": [false, "nein", null],
  "galerie": [false, "ja", "gallery-shots.mjs"],
  "soldaten": [false, "ja", "model-shots.mjs"],
  "schuss": [false, "ja", "fx-lab-shots.mjs"],
  "daria": [false, "nein", null],
  "welt": [false, "ja", "world-shots.mjs"],
  "leistung": [false, "ja", "perf.mjs"],
};

/** Dateien, deren Quelltext gelesen wird (relativ zu public/). rt.js und alles, was es einbindet, kommt dazu. */
const READ = ['game.js', 'sim.js', 'rt.js', 'rt-cards.js', 'research-tree.js', 'shot-fx.js', 'nuke-fx.js', 'bomb-fx.js', 'nuke-sfx.js', 'shock-sfx.js', 'tactic-bar.js', 'unit-stage-view.js', 'units-menu.js', 'pick.js', 'duel-view.js', 'research-view.js', 'tally.js', 'start.js', 'flow.js', 'console.js', 'model-biker.js', 'render3d.js'];

/**
 * @param io.text  liefert den Quelltext einer ausgelieferten Datei (Pfad relativ zu public/)
 * @param io.load  importiert ein ausgeliefertes Spielmodul (Pfad relativ zu public/)
 */
export async function build({ text, load }) {
const TEXTS = new Map();
const pull = async (f) => { if (!TEXTS.has(`public/${f}`)) { try { TEXTS.set(`public/${f}`, await text(f)); } catch (e) { console.warn(f, e); } } };
await Promise.all(READ.map(pull));
for (const seen = ['rt.js'], queue = ['rt.js']; queue.length;) {
  const f = queue.shift(); await pull(f);
  for (const m of (TEXTS.get(`public/${f}`) ?? '').matchAll(/from ["']\.\/([\w./-]+\.js)["']/g)) if (!seen.includes(m[1])) { seen.push(m[1]); queue.push(m[1]); }
}
const src = (f) => { if (!TEXTS.has(f)) throw new Error(`Datei nicht lesbar: ${f}`); return TEXTS.get(f); };
const deNum = (s) => (s == null ? null : Number(String(s).replace(/\./g, '').replace(',', '.')));
const module = async (f) => { try { return await load(f); } catch (e) { console.warn(f, e); return null; } };
const [sim, rc, rtm, tree, tip, fac] = await Promise.all(['sim.js', 'rt-cards.js', 'rt.js', 'research-tree.js', 'card-tip.js', 'factions.js'].map(module));
const { ALT_RES } = await module('squad.js'); // unit prices as in "Classic Alternativ"
const { UNITS, WEAPONS, NUKE, FALLOUT, BMB, STRIKE, GUNSHIP, TANK_SPLASH, MAS_SPLASH, SPLASH, C4, MINE, FIRE, REPAIRABLE, EXT } = sim ?? {};
const gameJs = TEXTS.get('public/game.js') ?? '';
const num = (n) => (Math.round(n * 100) / 100).toLocaleString('de-DE');
const facName = (f) => fac?.FACTIONS[f]?.de.name ?? f;
const name = (k) => rc.cardName(k, 'de').replace(/\u00ad/g, '');
// Spalte und Tabelle haben für alle acht Tabellen dieselbe Form.
const C = (k, label, type, o = {}) => ({ k, label, type, edit: type === 'num' || type === 'yn', ...o });
const col = (k, label, type, help, edit = false, unit) => ({ k, label, type, ...(unit ? { unit } : {}), edit, help });
const colorOf = Object.fromEntries(Object.entries(fac?.FACTIONS ?? {}).map(([f, x]) => [facName(f), x.color]));
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/* ---------- Variablen ---------- */
const vars = {};
const V = (id, make) => { try { const o = make(); if (o.game !== undefined && !Number.isNaN(o.game)) vars[id] = { uses: [], ...o }; } catch (e) { console.warn('Variable', id, e); } };
const soft = (f, or) => { try { return f(); } catch (e) { console.warn(e); return or; } };
const per = (research) => soft(() => rtm.extortPer({ research: [research] }, 0), null);
const card = (k, r, f) => soft(() => tip.cardStats(k, r, f), undefined);
const rsnBase = card('rsn', {}, undefined), rsnFac = card('rsn', {}, 'freedom'), rsnRes = card('rsn', { schule: 1 }, 'freedom');
const javBase = card('jav', {}, 'aegis'), javRes = card('jav', { javblock: 1 }, 'aegis');
const snpS = card('snp', {}, 'aegis');
V('fallout', () => ({ title: 'Dauer der Verstrahlung', meaning: 'So lange bleibt der Boden nach einem Atomsprengkopf der K2-Volga verstrahlt. Wer darauf steht, verliert Leben.', unit: ' s', game: FALLOUT.secs, steps: [['Grundwert', `${FALLOUT.secs} s`], ['Fraktion', 'ändert nichts'], ['Forschung', '„Atomares Arsenal“ schaltet den Sprengkopf frei, ändert die Dauer nicht']], code: ['public/sim.js: FALLOUT = { secs, hurt }', 'public/research-tree.js: Text von „warhead“ (Zahl dort von Hand geschrieben)'] }));
V('rsnRange', () => ({ title: 'Reichweite Heckenschütze (mit Forschung)', meaning: 'So weit schießt der Heckenschütze, wenn „Scharfschützen-Schule“ erforscht ist.', unit: '', game: rsnRes.range, steps: [['Grundwert der Waffe', num(rsnBase.range)], ['Forschung „Scharfschützen-Schule“', `+${rsnRes.range - rsnFac.range} → ${num(rsnRes.range)}`]], code: ['public/sim.js: WEAPONS.rsn.r, RSTAT.rsn, statsFor()'] }));
V('rsnRange0', () => ({ title: 'Reichweite Heckenschütze (ohne Forschung)', meaning: 'So weit schießt der Heckenschütze ohne Forschung.', unit: '', game: rsnFac.range, steps: [['Grundwert der Waffe', num(rsnBase.range)], ['Forschung', 'noch keine']], code: ['public/sim.js: WEAPONS.rsn.r, statsFor()'] }));
V('rsnDmg', () => ({ title: 'Schaden pro Schuss, Heckenschütze', meaning: 'So viel Leben nimmt ein Treffer (vor Abzug der Panzerung).', unit: '', game: rsnFac.dmg, steps: [['Grundwert der Waffe', num(rsnFac.dmg)], ['Fraktion', 'ändert den Schaden nicht'], ['Forschung „Scharfschützen-Schule“', `× ${num(rsnRes.dmg / rsnFac.dmg)} → ${num(rsnRes.dmg)}`]], code: ['public/sim.js: WEAPONS.rsn.d', 'public/card-tip.js: Beschreibung „rsn“'] }));
V('snpDmg', () => ({ title: 'Schaden pro Schuss, Scharfschütze', meaning: 'So viel Leben nimmt ein Treffer des Scharfschützen (vor Abzug der Panzerung).', unit: '', game: snpS.dmg, steps: [['Grundwert der Waffe', num(snpS.dmg)], ['Fraktion', 'ändert den Schaden nicht'], ['Forschung', 'ändert den Schaden nicht']], code: ['public/sim.js: WEAPONS.snp.d'] }));
V('c4dmg', () => ({ title: 'Schaden der C4-Ladung', meaning: 'So viel Schaden macht die Ladung des Sicario an dem Fahrzeug, an dem sie klebt.', unit: '', game: C4.dm, steps: [['Grundwert', num(C4.dm)], ['Fraktion', 'ändert nichts'], ['Forschung', 'ändert nichts']], code: ['public/sim.js: C4.dm'] }));
V('c4cd', () => ({ title: 'Pause zwischen zwei C4-Würfen', meaning: 'So oft wirft ein Sicario eine Ladung.', unit: ' s', game: C4.cd, steps: [['Grundwert', `${C4.cd} s`], ['Fraktion', 'ändert nichts'], ['Forschung', 'ändert nichts']], code: ['public/sim.js: C4.cd'] }));
V('javRange', () => ({ title: 'Zusatz-Reichweite Javelin Block II', meaning: 'So viel weiter schießt der Javelin nach der Forschung.', unit: '', game: javRes.range - javBase.range, steps: [['Grundwert Javelin', num(javBase.range)], ['Fraktion', 'ändert die Reichweite nicht'], ['Forschung „Javelin Block II“', `+${javRes.range - javBase.range} → ${num(javRes.range)}`]], code: ['public/sim.js: WEAPONS.jav.r, RSTAT.jav'] }));
V('javDmg', () => ({ title: 'Zusatz-Schaden Javelin Block II', meaning: 'Um so viel Prozent steigt der Schaden des Javelin nach der Forschung.', unit: ' %', game: Math.round((javRes.dmg / javBase.dmg - 1) * 100), steps: [['Grundwert Javelin', num(javBase.dmg)], ['Fraktion', 'ändert den Schaden nicht'], ['Forschung „Javelin Block II“', `→ ${num(javRes.dmg)}`]], code: ['public/sim.js: WEAPONS.jav.d, RSTAT.jav'] }));
V('extort', () => ({ title: 'Grundwert Schutzgeld', meaning: 'So viel Geld bringt ein Erpresser pro Sekunde in einem Haus, ohne Forschung.', unit: ' $/s', game: EXT.rate, steps: [['Grundwert', `${num(EXT.rate)} $/s`], ['Forschung „Erpresserring“', `${num(per({ erpresserring: 1 }) ?? 0)} $/s`], ['Forschung „Pax Mafiosa“', `${num(per({ pax: 1 }) ?? 0)} $/s`]], code: ['public/sim.js: EXT.rate', 'public/rt.js: extortPer()'] }));

const chip = (t, id) => ({ t, v: id });
// Textstellen, in denen eine Zahl an eine Variable gebunden ist: [Fundstelle im Satz, Variable, Zahl im Text]
const bind = {
  'u:rsn': [['40', 'rsnDmg', 40], ['150', 'snpDmg', 150]],
  'u:sic': [['6 s', 'c4cd', 6], ['300', 'c4dmg', 300]],
  'u:erp': [['250 $/s', 'extort', 250]],
  'r:warhead': [['15 s', 'fallout', 15]],
  'r:schule': [['1.100', 'rsnRange0', 1100], ['1.200', 'rsnRange', 1200]],
  'r:javblock': [['25 %', 'javDmg', 25], ['150', 'javRange', 150]],
  'r:erpresserring': [['250', 'extort', 250]],
};
function segments(text, key, table, rowId, col, label) {
  let parts = [text];
  for (const [lit, id, said] of bind[key] ?? []) {
    let hit = false;
    parts = parts.flatMap((p) => {
      if (typeof p !== 'string' || hit) return [p];
      const i = p.indexOf(lit);
      if (i < 0) return [p];
      hit = true;
      if (!vars[id]) return [p];
      return [p.slice(0, i), { ...chip(lit, id), said, bad: said !== vars[id].game }, p.slice(i + lit.length)];
    });
    if (hit) vars[id].uses.push({ table, row: rowId, col, label: `${label} (Text sagt ${lit})` });
  }
  return parts.filter((p) => p !== '');
}


/* ==================== Tabelle: Einheiten ==================== */
function tabelleEinheiten() {
const units = rc.WIKI_CARDS.map((k) => {
  const f = rc.UNIT_FACTION[k];
  const s = tip.cardStats(k, {}, f) ?? {};
  const html = tip.cardTip(k, 'de', {}, f) ?? '';
  const m = html.match(/class="ct-desc">([^<]*)</);
  const id = k;
  const dmg = k === 'bmb' ? BMB.dmg : s.dmg;
  return {
    id, fac: facName(f), draft: rc.DRAFT_CARDS.includes(k),
    // „ähnlich“ für den Vergleich: gleiche Art (Infanterie, Fahrzeug, Luft) und gleiche Stufe, beides aus den Spieldaten
    tier: rc.tierIn(k, true) ?? null, kind: WEAPONS[k] || k === 'rek' ? 'Infanterie' : UNITS[k]?.air ? 'Flugzeuge und Hubschrauber' : 'Fahrzeuge',
    c: {
      name: name(k), fac: facName(f), price: rc.unitPrice(k, f, ALT_RES), chips: rc.unitChips(k, f, ALT_RES) || null,
      hp: s.hp == null ? null : Math.round(s.hp), dmg: dmg || null, cd: dmg ? s.cd : null, range: s.range || null, speed: s.speed ?? null,
      desc: m ? segments(unesc(m[1]), `u:${k}`, 'einheiten', id, 'desc', name(k)) : null,
    },
  };
});
const findings = [];
const said = deNum((tip.cardTip('rsn', 'de', {}, 'freedom') ?? '').match(/class="ct-desc">[^<]*?([\d.]+) Schaden/)?.[1]);
if (said != null && rsnFac && rsnFac.dmg !== said) findings.push({ id: 'heckeSchaden', cls: 'Widerspruch', text: `Heckenschütze: Die Beschreibung nennt ${num(said)} Schaden je Treffer, im Spiel sind es ${num(rsnFac.dmg)}.`, checked: NOW, code: ['card-tip.js: Beschreibung „rsn“', 'sim.js: WEAPONS.rsn.d'], go: { table: 'einheiten', row: 'rsn', col: 'desc' } });
if (UNITS.shm && UNITS.apc && REPAIRABLE && !REPAIRABLE.has('shm') && !REPAIRABLE.has('apc')) findings.push({ id: 'wrack', cls: 'Prüfen', text: `${name('shm')} und ${name('apc')} hinterlassen kein Wrack, andere Panzer schon. Absicht?`, checked: NOW, code: ['sim.js: REPAIRABLE ohne „shm“ und „apc“'], go: { table: 'einheiten', row: 'shm', col: 'name' } });
  return { id: 'einheiten', title: 'Einheiten', noun: 'Einheiten', nameLabel: 'Einheit', groupBy: 'Fraktion', note: 'Werte und Preise wie in „Classic“: mit Fraktionsbonus, ohne Forschung.',
    columns: [
      C('price', 'Preis $', 'num', { bar: true, full: 'Preis in $', help: 'So viel kostet eine Karte.' }), C('chips', 'Chips', 'num', { sparse: true, help: 'Mikrochips zusätzlich zum Geld.' }),
      C('hp', 'Leben', 'num', { bar: true }), C('dmg', 'Schaden je Treffer', 'num', { bar: true, full: 'Schaden je Treffer' }), C('cd', 'Pause s', 'num', { full: 'Pause zwischen Schüssen (s)', help: 'Sekunden zwischen zwei Schüssen.' }),
      C('range', 'Reich­weite', 'num', { bar: true, full: 'Reichweite' }), C('speed', 'Tempo', 'num'), C('desc', 'Beschreibung im Spiel', 'long', { edit: false })],
    rows: units.map((u) => ({ id: u.id, group: u.fac, color: colorOf[u.fac], draft: u.draft, meta: `${u.fac} · ${u.kind}, Stufe ${u.tier}`,
      similar: u.tier && !u.draft ? { key: `${u.kind}|${u.tier}`, label: `${u.kind} der Stufe ${u.tier}` } : u.tier ? { key: `${u.kind}|${u.tier}`, label: `${u.kind} der Stufe ${u.tier}`, skip: true } : null, c: u.c })),
    findings };
}

/* ==================== Tabelle: Forschung ==================== */
function tabelleForschung() {
const branchName = (f, b) => tree.BRANCHES[f]?.find((x) => x[0] === b)?.[1] ?? 'Allgemein';
const roman = ['', 'I', 'II', 'III'];
const needs = { fact: 'Waffenfabrik', air: 'Flugplatz', meth: 'Drogenlabor', sat: 'Satellitenstation' };
const research = [];
for (const f of ['aegis', 'cartel', 'krasny', 'freedom']) {
  for (const n of tree.nodesOf(f)) {
    if (n.k === 'radio') continue;
    const id = `${f}-${n.k}`;
    const nb = tree.NEEDS_BUILD[n.k];
    const other = tree.forkOther(n.k, f);
    research.push({ id, fac: facName(f), c: {
      name: n.nm[0], fac: facName(f), branch: branchName(f, n.br), tier: roman[n.t], price: tree.researchCost(n.k, f), secs: tree.researchTime(n.k, f) / 60,
      req: [...n.req.map((r) => tree.nodeOf(r, f)?.nm[0] ?? r), ...(nb ? [needs[nb[0]] + (nb[1] > 1 ? ` Stufe ${nb[1]}` : '')] : [])].join(', ') || null,
      fork: other ? other.nm[0] : null,
      desc: segments(n.wh[0].replace(/[{}]/g, ''), `r:${n.k}`, 'forschung', id, 'desc', n.nm[0]),
    } });
  }
}
const radio = tree.COMMON.find((n) => n.k === 'radio');
research.push({ id: 'radio', fac: 'Alle', c: { name: radio.nm[0], fac: 'Alle', branch: 'Satellitenstation', tier: roman[radio.t], price: radio.c, secs: tree.researchTime('radio') / 60, req: tree.NEEDS_BUILD.radio ? 'Satellitenstation' : null, fork: null, desc: [radio.wh[0]] } });
const findings = [];
if (tree.buildBlock('radio', 'aegis', {}) === '') findings.push({ id: 'funk', cls: 'Fehler', text: '„Funkaufklärung“ soll eine Satellitenstation verlangen, die Spielregel prüft das aber nicht: Die Bedingung steht versehentlich in einem Kommentar.', checked: NOW + ' Die Oberfläche bietet die Forschung nur in der Station an.', code: ['public/research-tree.js, NEEDS_BUILD: „radio: [\'sat\', 1]“ steht hinter //'], go: { table: 'forschung', row: 'radio', col: 'req' } });
const promised = deNum(research.find((r) => r.id === 'krasny-warhead')?.c.desc.map((s) => s.t ?? s).join('').match(/Fallout ([\d.]+) s/)?.[1]);
if (promised != null && promised !== FALLOUT.secs) findings.push({ id: 'arsenal', cls: 'Widerspruch', text: `„Atomares Arsenal“: Der Text verspricht ${num(promised)} Sekunden Verstrahlung, im Spiel sind es ${FALLOUT.secs}.`, checked: NOW, code: ['research-tree.js: Text von „warhead“', `sim.js: FALLOUT.secs = ${FALLOUT.secs}`], go: { table: 'forschung', row: 'krasny-warhead', col: 'desc' } });
const span2 = research.find((r) => r.id === 'freedom-schule')?.c.desc.map((s) => s.t ?? s).join('').match(/([\d.]+) → ([\d.]+)/);
if (span2 && rsnFac && rsnRes && (span2[1] !== metres(rsnFac.range, 'de', true) || span2[2] !== metres(rsnRes.range, 'de', true))) findings.push({ id: 'hecke', cls: 'Widerspruch', text: `Heckenschütze: Der Forschungstext nennt Reichweite ${span2[1]} → ${span2[2]} m (1 m = ${PER_METRE} Einheiten), im Spiel sind es ${num(rsnFac.range)} → ${num(rsnRes.range)}.`, checked: NOW, code: ['research-tree.js: Text von „schule“'], go: { table: 'forschung', row: 'freedom-schule', col: 'desc' } });
  return { id: 'forschung', title: 'Forschung', noun: 'Forschungen', nameLabel: 'Forschung', groupBy: 'Fraktion', note: 'Jede Fraktion hat ihren eigenen Forschungsbaum.',
    columns: [
      C('tier', 'Stufe', 'tier', { edit: false, help: 'Stufe im Forschungsbaum, I bis III.' }), C('price', 'Preis $', 'num', { bar: true, full: 'Preis in $' }), C('secs', 'Dauer s', 'num', { full: 'Dauer in Sekunden' }),
      C('desc', 'Wirkung', 'desc', { edit: false }), C('req', 'Braucht vorher', 'text'), C('fork', 'Entweder/oder mit', 'text', { help: 'Von beiden kann nur eine erforscht werden.' })].map((c) => c.type === 'text' ? { ...c, edit: false } : c),
    rows: research.map((r) => ({ id: r.id, group: r.fac === 'Alle' ? 'Für alle Fraktionen' : r.fac, sub: r.fac === 'Alle' ? null : r.c.branch, color: colorOf[r.fac], always: r.fac === 'Alle', meta: `${r.fac === 'Alle' ? 'Alle Fraktionen' : r.fac} · ${r.c.branch} · Stufe ${r.c.tier}`, c: r.c })),
    findings };
}

/* ==================== Tabelle: Explosionen ==================== */
function tabelleExplosionen() {
// Bild-Eigenschaften (Krater, Wackeln, Ton) stehen als feste Zahlen in public/game.js.
// Sie werden dort herausgelesen; findet sich die Stelle nicht, steht "ungeprüft".
const seg = (startsWith) => gameJs.split('\n').find((l) => l.startsWith(startsWith)) ?? '';
const L = {
  nade: seg("else if(e.k==='nade')"), bomb: seg("else if(e.k==='bmbhit')"), rkt: seg("else if(e.k==='rkthit')"), nuke: seg("else if(e.k==='nukehit')"),
  gun: seg("else if(e.k==='gunhit')"), impact: seg("else if(e.k==='impact')"), mortar: seg('else{S.fx.push({x:e.x,y:e.y,sp:U.mor.sp'),
  shell: seg('function shellHit('), mas: seg('function masHit('),
  jav: gameJs.slice(gameJs.indexOf('function javHit('), gameJs.indexOf('function soilBlast(')),
};
const span = (line, re) => { const m = line.match(re); return m ? `${m[1]}–${+m[1] + +m[2]}` : null; };
const craterRe = /r:(\d+)\+Math\.random\(\)\*(\d+)/;
const crater = (l, re = craterRe) => span(l, re) ?? span(l, /r:(\d+)\+R2?\(\)\*(\d+)/) ?? 'ungeprüft';
const has = (l, s) => (l.includes(s) ? 'ja' : 'ungeprüft');
const unk = 'ungeprüft', no = 'nein', yes = 'ja';
const gunHeavy = GUNSHIP.guns[1], gunLight = GUNSHIP.guns[0];
const mor = UNITS.mor, kol = UNITS.kol, mas = UNITS.mas, vol = UNITS.vol;
const ex = (id, n, o, code) => ({ id, fac: null, code, c: { name: n, ...o } });
const fall = `${FALLOUT.secs} s, ${num(FALLOUT.hurt * 100)} % Leben je s`;
const explosions = [
  ex('nuke', 'Atombombe', { dmg: NUKE.dmg, r: NUKE.r, crater: unk, push: NUKE.wave.dmg ? `ja, ${num(NUKE.wave.dmg)} Schaden bis ${num(NUKE.wave.r)}` : `ja, bis ${num(NUKE.wave.r)}`, burn: unk, rad: `${NUKE.secs} s, ${num(NUKE.hurt * 100)} % Leben je s`, house: yes, shake: unk, sound: 'eigene Aufnahme' }, ['sim.js: NUKE, nukeWave()', 'game.js: nukehit', 'nuke-fx.js']),
  ex('volnuke', 'K2-Volga mit Atomsprengkopf', { dmg: vol.d, r: vol.scud.splash, crater: crater(L.rkt), push: no, burn: unk, rad: fall, house: yes, shake: has(L.rkt, 'SHK='), sound: 'wie K2-Volga, dazu Blitz' }, ['sim.js: scudStep(), FALLOUT', 'game.js: rkthit']),
  ex('vol', 'K2-Volga (normale Rakete)', { dmg: vol.d, r: vol.scud.splash, crater: crater(L.rkt), push: no, burn: unk, rad: no, house: yes, shake: has(L.rkt, 'SHK='), sound: 'Explosion und Javelin-Einschlag' }, ['sim.js: UNITS.vol.scud', 'game.js: rkthit']),
  ex('bomb', 'Fliegerbombe (Nordstar)', { dmg: BMB.dmg, r: BMB.splash, crater: crater(L.bomb), push: no, burn: unk, rad: no, house: yes, shake: has(L.bomb, 'SHK='), sound: 'Bombe und Explosion' }, ['sim.js: BMB', 'game.js: bmbhit', 'bomb-fx.js']),
  ex('strike', 'Luftschlag (je Bombe)', { dmg: STRIKE.dmg, r: STRIKE.splash, crater: (() => { const m = L.impact.match(/c\.r=(\d+)\+Math\.random\(\)\*(\d+)/); return m ? `${m[1]}–${+m[1] + +m[2]}` : unk; })(), push: no, burn: no, rad: no, house: yes, shake: has(L.impact, 'SHK='), sound: 'Treffer (Luft)' }, ['sim.js: STRIKE', 'game.js: impact (air)']),
  ex('gunh', 'Kampfflugzeug, schwere Kanone', { dmg: gunHeavy.dmg, r: gunHeavy.r, crater: crater(L.gun), push: no, burn: no, rad: no, house: yes, shake: has(L.gun, 'SHK='), sound: 'Explosion' }, ['sim.js: GUNSHIP.guns[1]', 'game.js: gunhit']),
  ex('gunl', 'Kampfflugzeug, leichte Kanone', { dmg: gunLight.dmg, r: gunLight.r, crater: (() => { const m = L.gun.match(/else\{sfx\('imp'.*?r:(\d+)\+Math\.random\(\)\*(\d+)/) ?? seg("else{sfx('imp'").match(craterRe); return m ? `${m[1]}–${+m[1] + +m[2]}` : unk; })(), push: no, burn: no, rad: no, house: yes, shake: yes, sound: 'Treffer (Luft)' }, ['sim.js: GUNSHIP.guns[0]', 'game.js: gunhit']),
  ex('mor', 'Mörsergranate', { dmg: mor.d, r: mor.spl, crater: span(L.mortar, /CR\[CR\.length-1\]\.r=(\d+)\+Math\.random\(\)\*(\d+)/) ?? unk, push: no, burn: no, rad: no, house: yes, shake: has(L.impact, 'SHK='), sound: 'Artillerie-Einschlag' }, ['sim.js: UNITS.mor (spl)', 'game.js: impact']),
  ex('nade', 'Handgranate (Grenadier)', { dmg: WEAPONS.gl.d, r: WEAPONS.gl.blast, crater: crater(L.nade), push: no, burn: no, rad: no, house: yes, shake: has(L.nade, 'SHK='), sound: 'Handgranate' }, ['sim.js: WEAPONS.gl', 'game.js: nade']),
  ex('mol', 'Molotow-Flasche', { dmg: WEAPONS.mol.d, r: WEAPONS.mol.blast, crater: crater(L.nade), push: no, burn: `${FIRE.secs} s, ${FIRE.dps} Leben je s`, rad: no, house: yes, shake: has(L.nade, 'SHK='), sound: 'eigene Aufnahme' }, ['sim.js: WEAPONS.mol, FIRE, burnFires()', 'game.js: nade (gleiche Stelle wie Handgranate)']),
  ex('jav', 'Javelin-Rakete', { dmg: WEAPONS.jav.d, r: null, crater: crater(L.jav), push: no, burn: unk, rad: no, house: yes, shake: has(L.jav, 'SHK='), sound: 'eigene Aufnahme' }, ['sim.js: WEAPONS.jav', 'game.js: javHit()']),
  ex('kol', 'Panzergranate (Kampfpanzer)', { dmg: Math.round(kol.d * SPLASH * 100) / 100, r: TANK_SPLASH.r, crater: crater(L.shell), push: no, burn: no, rad: no, house: yes, shake: has(L.shell, 'SHK='), sound: 'Granaten-Einschlag' }, ['sim.js: TANK_SPLASH, splash() (Schaden = Anteil für Nebenstehende)', 'game.js: shellHit()']),
  ex('mas', 'Mastodon-Granate', { dmg: Math.round(mas.d * SPLASH * 100) / 100, r: MAS_SPLASH.r, crater: span(L.mas, /r:(\d+)\+R2\(\)\*(\d+)/) ?? unk, push: no, burn: no, rad: no, house: yes, shake: has(L.mas, 'SHK='), sound: 'eigene Aufnahme' }, ['sim.js: MAS_SPLASH, splash() (Schaden = Anteil für Nebenstehende)', 'game.js: masHit()']),
  ex('c4', 'C4-Ladung (Sicario)', { dmg: C4.dm, r: null, crater: unk, push: no, burn: unk, rad: no, house: no, shake: unk, sound: 'Explosion' }, ['sim.js: C4, c4Step() (trifft nur ein Fahrzeug)', 'game.js: rkthit']),
  ex('mine', 'Sprengfalle (Wrack)', { dmg: MINE.dm, r: MINE.r, crater: unk, push: no, burn: unk, rad: no, house: no, shake: unk, sound: 'Explosion' }, ['sim.js: MINE, mineStep()', 'game.js: rkthit']),
];
const findings = [];
  return { id: 'explosionen', title: 'Explosionen', noun: 'Explosionen', nameLabel: 'Explosion', groupBy: null, note: '„ungeprüft“ heißt: im Code nicht eindeutig belegt. Der Krater ist ein reines Bild.',
    columns: [
      C('dmg', 'Schaden', 'num', { bar: true }), C('r', 'Wirk­kreis', 'num', { bar: true, full: 'Wirkkreis', help: 'So weit reicht der Schaden um den Einschlag.' }),
      C('crater', 'Krater', 'yn', { full: 'Krater (Größe)', help: 'Bleibt ein Loch im Boden? Zahl: Größe des Bildes.' }),
      C('push', 'Druck­welle schadet', 'yn', { full: 'Druckwelle macht Schaden' }), C('burn', 'Brennt nach', 'yn'), C('rad', 'Ver­strahlt', 'yn', { full: 'Verstrahlt den Boden' }),
      C('house', 'Trifft Häuser', 'yn'), C('shake', 'Bild wackelt', 'yn'), C('sound', 'Ton', 'text', { edit: true })],
    rows: explosions.map((e) => ({ id: e.id, meta: 'Explosion', c: e.c, code: e.code })),
    findings };
}

/* ==================== Tabelle: Ereignisse und Reaktionen ==================== */
async function tabelleEreignisse() {
// HAND: Ereignis -> [deutscher Name, Gruppe]
const NAMES = {
  fire: ['Schuss', 'Kampf'], muzzle: ['Mündungsfeuer', 'Kampf'], hit: ['Geschoss trifft', 'Kampf'], ground: ['Geschoss schlägt im Boden ein', 'Kampf'],
  death: ['Einheit wird zerstört oder stirbt', 'Kampf'], swish: ['Macheten-Biker holt aus', 'Kampf'], chop: ['Macheten-Hieb des Bikers', 'Kampf'], flame: ['Flammenwerfer-Strahl', 'Kampf'],
  zap: ['Schuss mit sichtbarer Linie', 'Kampf'], spin: ['Minigun läuft an', 'Kampf'], mortar: ['Artillerie oder Mörser feuert', 'Kampf'],
  javfire: ['Panzerabwehr-Rakete startet', 'Kampf'], javhit: ['Panzerabwehr-Rakete schlägt ein', 'Kampf'], airhit: ['Rakete platzt in der Luft', 'Kampf'],
  stfire: ['Rauchwolke an der Abschussstelle', 'Kampf'], rkt: ['Rakete fliegt los', 'Kampf'], rkthit: ['Rakete oder Sprengsatz explodiert', 'Kampf'],
  nade: ['Granate oder Molotow-Flasche explodiert', 'Kampf'], molfire: ['Boden fängt an zu brennen', 'Kampf'], c4throw: ['C4-Ladung wird geworfen', 'Kampf'],
  c4: ['C4-Ladung haftet am Fahrzeug', 'Kampf'], bmbdrop: ['Nordstar wirft eine Bombe', 'Kampf'], bmbhit: ['Fliegerbombe schlägt ein', 'Kampf'],
  bld: ['Haus stürzt ein', 'Stadt'], take: ['Haus wird eingenommen', 'Stadt'], carout: ['Besatzung steigt am Haus aus', 'Stadt'], evac: ['Kartellboss zieht um', 'Stadt'],
  flee: ['Einheit flieht', 'Bewegung'], bail: ['Besatzung verlässt das Fahrzeug', 'Bewegung'], dismount: ['Fahrer steigt ab', 'Bewegung'],
  home: ['Einheit verlässt das Spielfeld', 'Bewegung'], tunIn: ['Einheit geht in den Tunnel', 'Bewegung'], tunOut: ['Einheit kommt aus dem Tunnel', 'Bewegung'],
  expire: ['Einheit wird abgezogen', 'Bewegung'],
  spawn: ['Neue Einheit erscheint', 'Bauen und Forschung'], built: ['Bau ist fertig', 'Bauen und Forschung'], researched: ['Forschung ist fertig', 'Bauen und Forschung'],
  jet: ['Luftschlag-Flugzeug kommt', 'Taktikschläge'], strike: ['Luftschlag', 'Taktikschläge'], impact: ['Luftschlag- oder Artillerie-Einschlag', 'Taktikschläge'],
  nuke: ['Atombombe ist unterwegs (Warnung)', 'Taktikschläge'], nukehit: ['Atombombe schlägt ein', 'Taktikschläge'], gunship: ['Kampfflugzeug kommt', 'Taktikschläge'],
  gunfire: ['Kampfflugzeug feuert', 'Taktikschläge'], gunhit: ['Geschoss des Kampfflugzeugs schlägt ein', 'Taktikschläge'],
  empset: ['EMP-Angriff wird gestartet', 'Taktikschläge'], emphit: ['EMP schlägt zu', 'Taktikschläge'],
  tacset: ['Neuer Taktikschlag ist bestellt (Fallschirmabwurf, Radaraufklärung, Drive-by, Minenfeld)', 'Taktikschläge'], jump: ['Fallschirmjäger springen ab', 'Taktikschläge'], touch: ['Fallschirmjäger landet', 'Taktikschläge'], spray: ['Uzi-Biker schießt in den Boden', 'Taktikschläge'],
  gnssOff: ['Satellitennavigation fällt aus (kein Geld mehr)', 'Wirtschaft'], bounty: ['Geld verdient (+Betrag)', 'Wirtschaft'],
  through: ['Durchbruch ins Gegnerende (Punkte)', 'Spielstand'], win: ['Partie ist entschieden', 'Spielstand'],
};
const OPTIONAL = new Set(['strike']); // Name vorgemerkt, muss nicht als Ereignis vorkommen

const COLS = [
  ['ton', 'Ton', 'Hört man etwas, wenn das passiert?'],
  ['bild', 'Bild oder Effekt', 'Sieht man etwas Eigenes, zum Beispiel Blitz, Rauch oder eine Bewegung?'],
  ['boden', 'Bodenspur', 'Bleibt eine Spur auf dem Boden, zum Beispiel ein Krater?'],
  ['wackeln', 'Kamera wackelt', 'Wackelt das Bild?'],
  ['text', 'Meldung oder Text', 'Erscheint eine Schrift oder ein Geldbetrag?'],
  ['umwelt', 'Umgebung reagiert', 'Reagiert die Stadt, zum Beispiel auffliegende Tauben (nur in der schönen Grafik) oder ein beschädigtes Haus?'],
];
  const lineOf = (text, i) => text.slice(0, i).split('\n').length;
  const close = (text, i, a, b) => { let d = 0; for (let j = i; j < text.length; j++) { if (text[j] === a) d++; else if (text[j] === b && --d === 0) return j; } throw new Error('Klammer nicht geschlossen'); };

  // 1. Ereignisse sammeln: alle ev.push(...) in rt.js und allem, was es (auch indirekt) einbindet.
  const files = ['rt.js'];
  for (const f of files) for (const m of src(`public/${f}`).matchAll(/from ["']\.\/([\w./-]+\.js)["']/g)) if (!files.includes(m[1])) files.push(m[1]);
  const events = new Map();
  for (const f of files) {
    const t = src(`public/${f}`);
    for (const m of t.matchAll(/\bev\??\.push\(/g)) {
      const open = m.index + m[0].length - 1;
      const args = t.slice(open, close(t, open, '(', ')') + 1);
      const found = [...args.matchAll(/\bk: ?(?:[\w.]+ \? )?["'](\w+)["'](?: : ["'](\w+)["'])?/g)].flatMap((x) => [x[1], x[2]]).filter(Boolean);
            for (const k of found) if (!events.has(k)) events.set(k, `public/${f}:${lineOf(t, m.index)}: meldet „${k}“`);
    }
  }
  // Neue Ereignisse erscheinen ohne Zutun unter ihrem Kennwort im Spielcode.
  for (const k of events.keys()) NAMES[k] ??= [`${k} (noch ohne deutschen Namen)`, 'Neu im Spiel'];

  // 2. Reaktionen lesen: die Zweige von effect() in game.js samt der Hilfsfunktionen, die sie rufen.
  const game = src('public/game.js');
  const start = game.indexOf('function effect(e){');
  if (start < 0) throw new Error('game.js: effect(e) nicht gefunden');
  const body = game.slice(start, close(game, game.indexOf('{', start), '{', '}') + 1);
  const cuts = [...body.matchAll(/(?:else )?if\(e\.k===/g)].map((m) => m.index);
  const fn = (name) => { const i = game.indexOf(`function ${name}(`); if (i < 0) return ''; return game.slice(i, close(game, game.indexOf('{', i), '{', '}') + 1); };
  const HELPERS = ['javHit', 'shellHit', 'masHit', 'explode', 'houseFall', 'masBlast', 'blowUp', 'studyDone'];
  const expand = (s, seen = new Set()) => HELPERS.reduce((acc, h) => (!seen.has(h) && new RegExp(`\\b${h}\\(`).test(s) ? (seen.add(h), acc + '\n' + expand(fn(h), seen)) : acc), s);
  const branch = new Map();
  cuts.forEach((at, i) => {
    const part = body.slice(at, cuts[i + 1] ?? body.length);
    for (const m of part.matchAll(/e\.k===?'(\w+)'/g)) {
      const b = branch.get(m[1]) ?? { text: '', line: lineOf(game, start + at) };
      if (!b.text.includes(part)) b.text += part + '\n';
      branch.set(m[1], b);
    }
  });
  // shot-fx.js zeichnet für manche Ereignisse zusätzlich Mündungsfeuer und Explosionen.
  const shot = src('public/shot-fx.js');
  const sa = shot.indexOf('api.ev = (e) =>');
  if (sa < 0) throw new Error('shot-fx.js: api.ev nicht gefunden');
  const shotKinds = new Set([...shot.slice(sa, shot.indexOf('api.rig', sa)).matchAll(/e\.k === '(\w+)'/g)].map((m) => m[1]));

  const RE = {
    ton: /\bsfx\(|\bplay[A-Z]\w*\(|\.play\(|\b(?:tn|nz)\(/,
    bild: /PT\.push|S\.fx\.push|R\.flash|R\.debris|R\.rocket|R\.bomb|S\.up\.push|S\.fl\.set|[WC][RP]\.push|nukeFlash/,
    boden: /\bCR\.push|\bTR\.push/,
    wackeln: /\bSHK=/,
    text: /\bmsg\(|\bBOUNTY\.push|DONE\.innerHTML/,
  };

  // HAND: nachgelesen, weil das Spiel hier nicht über die Meldung reagiert, sondern über den Spielzustand.
  const need = (file, snippet) => { const t = src(file); const i = t.indexOf(snippet); return i < 0 ? null : `${file}:${lineOf(t, i)}`; };
  const CHECKED_AT = {
    chop: { v: { bild: 'ja' }, code: [`${need('public/model-biker.js', "bk.ph === 'swing'")}: die Figur holt aus`] },
    win: { v: { ton: 'ja', bild: 'ja', text: 'ja' }, code: [`${need('public/game.js', ';matchEnd()}')}: Banner mit Schlag, für Sieger und Verlierer`] },
    molfire: { v: { bild: 'ja' }, code: [`${need('public/render3d.js', 'molotovFx.update(')}: Feuer am Boden`] },
    nukehit: { v: { umwelt: 'ja', boden: 'ungeprüft' }, code: [`${need('public/sim.js', 'cityBlast(b, s.x, s.y, NUKE.r')}: Häuser nehmen Schaden`] },
    bld: { v: { umwelt: 'ja' }, code: [] },
    researched: { v: { bild: 'ja' }, code: [`${need('public/game.js', 'researchArt(k);')}: Bild zur Forschung in der Meldung`] },
    // Diese Effekte entstehen aus dem Spielzustand (z. B. nukeFx, strikeFx, gunshipFx in render3d.js), nicht aus der Meldung.
    ...Object.fromEntries(['jet', 'nuke', 'gunship', 'gunfire', 'empset', 'emphit', 'tacset', 'jump', 'touch', 'spray'].map((k) => [k, { v: { bild: 'ungeprüft' }, code: [] }])),
  };

  const CHECKED = Object.fromEntries(Object.entries(CHECKED_AT).filter(([, v]) => v.code.every((c) => !c.startsWith('null'))));
  const rows = [...events].map(([k, where]) => {
    const b = branch.get(k);
    const c = { name: NAMES[k][0] };
    const code = [where];
    const text = b ? expand(b.text) : '';
    for (const [col] of COLS) {
      if (col === 'umwelt') {
        // Tauben erschrecken bei Effekten mit sp, wave, x2 oder mg (town-life.js); „NEW||“ wird normalerweise übersprungen.
        c[col] = /(?<!NEW\|\|)S\.fx\.push\(\{[^}]*\b(?:sp|wave|x2|mg):/.test(text) ? 'ja' : 'ungeprüft';
      } else if (!b) c[col] = 'ungeprüft';
      else c[col] = RE[col].test(text) || (col === 'bild' && shotKinds.has(k)) ? 'ja' : 'nein';
    }
    if (b) code.push(`public/game.js:${b.line}: Reaktion in effect()`);
    if (shotKinds.has(k)) code.push('public/shot-fx.js: api.ev');
    if (CHECKED[k]) { Object.assign(c, CHECKED[k].v); code.push(...CHECKED[k].code); }
    return { id: k, group: NAMES[k][1], c, code };
  });
  const order = [...new Set(Object.values(NAMES).map((n) => n[1]))];
  rows.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.c.name.localeCompare(b.c.name, 'de'));

  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  const findings = [];
  const F = (id, row, col, want, text, checked, cls = 'Prüfen') => { if (by[row]?.c[col] === want) findings.push({ id, cls, text, checked, code: by[row].code, go: { table: 'ereignisse', row, col } }); };
  F('luft', 'airhit', 'wackeln', 'nein', 'Platzt eine Rakete in der Luft, knallt und raucht es, aber das Bild wackelt nicht wie bei vielen anderen Explosionen. Absicht?', 'Zweig in effect() gelesen.');
  F('navi', 'gnssOff', 'ton', 'nein', 'Fällt die Satellitennavigation aus, weil das Geld fehlt, erscheint nur eine Schrift. Es gibt keinen Warnton. Absicht?', 'Zweig in effect() und die Funktion msg() gelesen.');

  return {
    id: 'ereignisse', title: 'Ereignisse und Reaktionen', groupBy: 'group',
    note: 'Jede Zeile ist etwas, das im Spiel passiert. „ungeprüft“ heißt: Im Code wurde dafür keine Antwort nachgelesen, es kann trotzdem eine geben.',
    columns: [{ k: 'name', label: 'Ereignis', type: 'text', edit: false, help: 'Was im Spiel passiert.' }, ...COLS.map(([k, label, help]) => ({ k, label, type: 'yn', edit: false, help }))],
    rows, findings,
  };
}

/* ==================== Tabelle: Geräusche ==================== */
async function tabelleGeraeusche() {
// Auslöser je Kanal (fn:key), von Hand nach den Aufrufen in public/game.js beschrieben.
const WHEN = {
  'sfx:bab': 'Die Babushka startet eine Rakete.', 'sfx:babhit': 'Eine Babushka-Rakete schlägt ein.', 'sfx:minw': 'Die Minigun der Mosquito läuft an.',
  'sfx:javf': 'Eine Javelin-Rakete steigt auf.', 'sfx:jav': 'Ein Javelin wird abgeschossen.', 'sfx:fle': 'Eine Kugel trifft einen Menschen.',
  'sfx:rpgx': 'Ein RPG-Geschoss schlägt ein.', 'sfx:mfall': 'Eine Artilleriegranate fliegt heran.', 'sfx:mbang': 'Eine Artilleriegranate schlägt ein.',
  'sfx:boom': 'Explosionen, zum Beispiel Rakete, Bombe, Kampfflugzeug oder Atombombe (Ersatz).', 'sfx:bomb': 'Eine Fliegerbombe schlägt ein.',
  'sfx:molo': 'Eine Molotow-Flasche zerschellt.', 'sfx:nade': 'Eine Handgranate explodiert.', 'sfx:c4': 'Ein Sicario heftet seine C4-Ladung an ein Fahrzeug.',
  'sfx:shell': 'Eine Panzergranate schlägt ein.', 'sfx:zarhit': 'Eine Granate des Zar schlägt ein.', 'sfx:imp': 'Treffer beim Luftschlag oder durch die leichte Bordkanone.',
  'sfx:javx': 'Eine Javelin-Rakete oder große Rakete schlägt ein.', 'sfx:masi': 'Eine Mastodon-Granate schlägt ein.', 'sfx:masx': 'Eine große Rakete startet und schlägt ein.',
  'sfx:sonar': 'Eine eigene Radaraufklärung beginnt.', 'sfx:chute': 'Fallschirmjäger springen ab oder landen.',
  'sfx:empset': 'Ein EMP-Ziel oder eigenes Minenfeld wird gesetzt.', 'sfx:emphit': 'Der EMP schlägt zu.', 'sfx:whi': 'Eine Bombe oder schwere Bordgranate fällt.',
  'sfx:die': 'Ein Soldat stirbt.', 'sfx:jet': 'Eigener Luftschlag oder Kampfflugzeug wird gerufen.', 'sfx:step': 'Ein Soldat läuft (nur nah herangezoomt).',
  'sfx:pick': 'Schrott wird aufgehoben.', 'sfx:ham': 'Ein Haus wird von Arbeitern ausgebaut.', 'sfx:site': 'An einer Baustelle wird gebaut.',
  'sfx:tex': 'Kleine Explosionen am Boden, etwa beim Tunnelausgang oder Treffern.', 'sfx:alarm': 'Der Gegner ruft Luftschlag oder Kampfflugzeug; Ersatz für die Atomsirene.',
  'ev:upgrade': 'Eine Forschung ist fertig.', 'ev:nuke': 'Die Atombombe schlägt ein.', 'ev:nukewave': 'Kurz nach dem Einschlag der Atombombe.',
  'ev:nukehouse': 'Die Druckwelle wirft Häuser um.', 'ev:nukewarn': 'Eine Atombombe wurde ausgelöst.', 'ev:shock': 'Die Atombombe schlägt ein.',
  'ev:tick': 'Taktzeichen während der Partie.', 'ev:countdown': 'Die Zahlen 3, 2, 1 vor dem Start.', 'ev:countdownGo': 'Die Partie beginnt.',
  'ev:hiss': 'Ein Luftschlag-Jet fliegt über das Feld.', 'ev:matchend': 'Die Partie ist vorbei.', 'ev:radar': 'Deine Satellitenortung geht an.',
  'ev:radarOff': 'Deine Satellitenortung geht aus.', 'ev:drumroll': 'Im Spiel nirgends; nur auf der Ton-Testseite abspielbar.',
  'ev:tally.count': 'Beim Hochzählen in Auswertung oder Hubschrauber-Ansicht.', 'ev:tally.reveal': 'Ein Modell wird in der Auswertung aufgedeckt.',
  'ev:tally.through': 'Durchbruch-Meldung in der Auswertung.', 'ev:tally.bonus': 'Ein Bonus wird in der Auswertung gezeigt.', 'ev:tally.laugh': 'Am Ende der Schluss-Sequenz.',
  'ev:tally.finale-dissolve': 'Das Spielfeld löst sich in der Schluss-Sequenz auf.',
  'ui:hover': 'Die Maus fährt über eine Karte.', 'ui:select': 'Etwas wird ausgewählt.', 'ui:order': 'Eine Einheit wird bestellt.', 'ui:unorder': 'Eine Bestellung wird zurückgenommen.',
  'ui:open': 'Ein Menü geht auf.', 'ui:close': 'Ein Menü geht zu.', 'ui:research': 'Eine Forschung wird gestartet.', 'ui:build': 'Etwas wird gebaut oder ausgebaut.',
  'ui:cash': 'Etwas wird verkauft.', 'ui:sitlock': 'Die eigene Lagekarte ist gewählt und festgelegt.', 'ui:sitfoelock': 'Der Gegner hat seine Lagekarte festgelegt.', 'ui:mastwon': 'Die eigene Seite erobert einen Funkturm.', 'ui:mastlost': 'Die eigene Seite verliert einen Funkturm.', 'ui:sitshow': 'Beide Lagekarten werden aufgedeckt.', 'ui:sitcall': 'Drei Lagekarten liegen zur Wahl bereit.', 'ui:sittick': 'Die Uhr tickt, während das Spiel für die Lagekarten stillsteht.', 'ui:sittock': 'Die Uhr tickt, während das Spiel für die Lagekarten stillsteht.', 'ui:sitlast': 'Die Zeit für eine Auswahl wird knapp (Fraktion, Taktikschläge, Lagekarte).', 'ui:lack': 'Geld, Öl oder Chips reichen nicht.', 'ui:alarm': 'Das Öl ist leer.',
};
const FORTS = ['mg', 'mgx', 'pak', 'flak', 'mor'];
  const [sim, rc, reg, keys, drive, nuke] = await Promise.all(['sim.js', 'rt-cards.js', 'sound-registry.js', 'sound-keys.js', 'drive-sfx.js', 'nuke-sfx.js'].map(load));
  const { UNITS, WEAPONS } = sim;
  const game = src('public/game.js');
    const cards = [...rc.WIKI_CARDS, ...FORTS.filter((k) => !rc.WIKI_CARDS.includes(k))];

  // Welche Einheit macht welches Schussgeräusch: gleiche Regeln wie das Spiel (fire-Ereignis + fireKey, Raketen über "rkt").
  const shots = {};
  const add = (key, k) => { (shots[key] ??= new Set()).add(name(k)); };
  for (const k of cards) {
    const unit = UNITS[k], d = unit ?? WEAPONS[k === 'rek' ? 'ak' : k] ?? {};
    const u = unit ? { t: k } : { t: 'sol', w: k === 'rek' ? 'ak' : k, card: k };
    if (d.pods) add('stg', k);
    if (d.scud || d.cruise) add('stg', k);
    else if (d.rockets) add('bab', k);
    else if (d.flame) add('flame', k);
    else if (k === 'jav') add('jav', k);
    else if (d.d > 0 && k !== 'bik' && k !== 'bmb') add(keys.fireKey(u), k);
  }

  const lines = game.split('\n');
  const num = (s, re) => { const m = s?.match(re); return m ? Number(m[1]) : null; };
  const branch = (key) => lines.find((l) => l.startsWith(`else if(k==='${key}')`) || l.startsWith(` else if(k==='${key}')`) || l.startsWith(`if(k==='${key}')`));
  const sfxLevel = (key) => num(branch(key), /\(AC,o,t,(?:T\|\|[\d.]+,)?(\d*\.?\d+)[,)]/) ?? num(branch(key), /o\.gain\.value\*(\d*\.?\d+),pn/);
  const nukeSrc = src('public/nuke-sfx.js');
  const evLevel = {
    upgrade: num(game, /playUpgrade\(AC,kb\('ev:upgrade'\)[^,]*,(\d*\.?\d+),/),
    nuke: num(nukeSrc, /playNuke\(ac, dest, gain = (\d*\.?\d+)\)/),
    nukewave: num(nukeSrc, /play\(ac, 'wave', dest, (\d*\.?\d+),/),
    nukewarn: num(nukeSrc, /playNukeWarning\(ac, dest, gain = (\d*\.?\d+)\)/),
    nukehouse: nuke.HOUSE.gain,
    shock: num(src('public/shock-sfx.js'), /playShock\(ac, dest, gain = (\d*\.?\d+)\)/),
  };
  const DRIVE = { drvmas: 'mas', drvtank: 'kol', drvcar: 'tec', drvtgr: 'tgr', drvbik: 'bik' };

  const groups = Object.fromEntries(reg.GROUPS.map((g) => [g.id, g.de]));
  const list = [...reg.REGISTRY, { key: 'tally.finale-dissolve', fn: 'ev', group: 'events', de: 'Auswertung: Auflösen', kind: 'synth' }];
  const rows = list.map((e) => {
    const ch = `${e.fn}:${e.key}`, dk = DRIVE[e.key];
    const units = dk
      ? Object.keys(drive.KINDS).filter((k) => drive.KINDS[k] === drive.KINDS[dk] && rc.cardName(k, 'de') !== k).map(name)
      : [...(e.fn === 'sfx' ? shots[e.key] ?? [] : [])];
    const sample = e.kind === 'sample';
    const file = !sample ? null : e.key === 'upgrade' ? `${e.file}, englisch: upgrade-en.m4a` : e.key === 'nukehouse' ? 'house-collapse1.mp3 bis 3' : e.file;
    const level = dk ? drive.LEVEL[dk] : e.fn === 'sfx' && sample ? sfxLevel(e.key) : evLevel[e.key] ?? null;
    const group = dk ? 'Fahrgeräusche' : e.group === 'guns' ? 'Schüsse' : groups[e.group];
    const when = dk ? 'Solange ein solches Fahrzeug rollt.' : WHEN[ch] ?? (shots[e.key] ? (units.length ? `Schuss: ${units.join(', ')}` : 'Eine Waffe schießt (Einheit ungeprüft).') : 'ungeprüft');
    const code = ['public/sound-registry.js: ' + e.key];
    if (dk) code.push('public/drive-sfx.js: KINDS, LEVEL');
    else if (e.fn === 'sfx') code.push(`public/game.js: sfx(), Zweig „${e.key}“`);
    else code.push('public/game.js');
    if (shots[e.key] && e.fn === 'sfx') code.push('public/sound-keys.js: fireKey()');
    return {
      id: `${e.fn}-${e.key}`, group,
      c: { name: e.de.replace('Kampfhubschrauber', 'Kampfflugzeug'), group, when, units: units.join(', ') || null, source: sample ? 'Aufnahme (Datei)' : 'im Code erzeugt', file, level },
      code,
    };
  });
  const order = ['Schüsse', 'Explosionen & Einschläge', 'Fahrgeräusche', 'Luft', 'Bau & Boden', 'Ereignisse', 'Oberfläche'];
  rows.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));

  /* ---------- Auffälligkeiten ---------- */
  const findings = [];
  const F = (o) => findings.push(o);
  const at = (row, col) => ({ table: 'geraeusche', row, col });
  const fire = (w) => keys.fireKey({ t: 'sol', w, card: w });
  if (fire('mol') === 'sol' && fire('rsn') === 'sol') F({ id: 'ton-salve', cls: 'Prüfen', text: `${name('mol')} (beim Werfen) und ${name('rsn')} klingen wie eine Soldaten-Salve. Für den ${name('rsn')}n gäbe es Scharfschützen-Aufnahmen.`, checked: 'Im Code nachgeprüft: Für beide Waffen gibt es keine eigene Zuordnung.', code: ['public/sound-keys.js: fireKey()'], go: at('sfx-sol', 'units') });
  const borrowed = ['hal', 'vos', 'pkr', 'plz'].filter((k) => keys.fireKey({ t: k }) !== k);
  if (borrowed.length) F({ id: 'ton-geliehen', cls: 'Prüfen', text: `${borrowed.map(name).join(', ')} haben keinen eigenen Schusston, sondern den eines verwandten Fahrzeugs.`, checked: 'Im Code nachgeprüft. Laut Kommentar hat die KI die Ersatztöne ausgewählt.', code: ['public/sound-keys.js: QUIET'], go: at('sfx-heli', 'units') });
  const mute = cards.filter((k) => UNITS[k]?.s > 0 && !UNITS[k].air && !drive.KINDS[k]);
  if (mute.length) F({ id: 'ohne-fahrton', cls: 'Prüfen', text: `Ohne Fahrgeräusch rollen: ${mute.map(name).join(', ')}. Auch Hubschrauber und der Nordstar haben kein Motorgeräusch.`, checked: 'Im Code nachgeprüft: Diese Fahrzeuge fehlen in der Liste der Fahrgeräusche.', code: ['public/drive-sfx.js: KINDS'], go: at('ev-drvcar', 'units') });
  if ((game.match(/drumroll\(\)/g) ?? []).length >= 1 && (game.match(/drumroll\(\)/g) ?? []).length <= 2) F({ id: 'trommel', cls: 'Prüfen', text: 'Der Trommelwirbel ist vorhanden, wird im Spiel aber nie abgespielt.', checked: 'Im Code nachgeprüft: Nur die Ton-Testseite ruft ihn auf.', code: ['public/game.js: drumroll()'], go: at('ev-drumroll', 'when') });

  return {
    id: 'geraeusche',
    title: 'Geräusche',
    note: 'Alle Klänge des Spiels ohne die Musik. Der Grundpegel ist die Lautstärke im Code, bevor Entfernung, Zoom und deine Einstellungen wirken; leer heißt: kein einzelner Wert ablesbar.',
    groupBy: 'group',
    columns: [
      col('name', 'Geräusch', 'text', 'So heißt der Klang.'),
      col('group', 'Gruppe', 'text', 'Zu welchem Bereich der Klang gehört.'),
      col('when', 'Wann zu hören', 'long', 'Was den Klang auslöst.'),
      col('units', 'Einheiten', 'long', 'Welche Einheiten diesen Schuss- oder Fahrton benutzen.'),
      col('source', 'Herkunft', 'text', 'Abgespielte Aufnahme oder vom Programm selbst erzeugt.'),
      col('file', 'Datei', 'text', 'Name der Tondatei.'),
      col('level', 'Grundpegel', 'num', 'Lautstärke im Code; größer ist lauter.', true),
    ],
    rows,
    findings,
  };
}

/* ==================== Tabelle: Taktikschläge ==================== */
async function tabelleTaktik() {
  const [sim, rt, rc, fac, tac, pick] = await Promise.all(['sim.js', 'rt.js', 'rt-cards.js', 'factions.js', 'tactics.js', 'tac-pick.js'].map(load));
  const { STRIKE, EMP, GUNSHIP, NUKE, UNITS, statsOf, DT } = sim;
  const { RT, TACTICS, tacPrice } = rt;
  const files = Object.fromEntries(['sim.js', 'rt.js', 'tactic-bar.js', 'unit-stage-view.js'].map((f) => [f, src(`public/${f}`)]));
  const need = (file, re) => {
    const m = [...files[file].matchAll(new RegExp(re, 'g'))];
    if (m.length !== 1) throw new Error(`Muster in ${file} ${m.length}-mal statt einmal gefunden: ${re}`);
    return m[0];
  };
  const sec = (ticks) => Math.round(ticks * DT * 100) / 100;
  const facs = fac.FACTION_IDS.filter((f) => !(fac.FACTION_SOON?.has?.(f) ?? fac.FACTION_SOON?.includes?.(f)));
  const who = (k) => {
    const open = facs.filter((f) => rc.tacOpen(k, f));
    return open.length === facs.length ? 'Alle Fraktionen' : open.map((f) => fac.FACTIONS[f].de.name).join(', ');
  };

  // Wen trifft es: aus dem Ablauf gelesen (bei Änderung der Stelle bricht der Export ab).
  need('sim.js', 'if \\(o\\.team === s\\.team \\|\\| o\\.dead \\|\\| o\\.home \\|\\| len\\(o\\.x - s\\.x, o\\.y - s\\.y\\) > r\\) continue;'); // Bomben und Granaten: nur Gegner
  need('sim.js', 'if \\(o\\.dead \\|\\| o\\.home \\|\\| len\\(o\\.x - s\\.x, o\\.y - s\\.y\\) > NUKE\\.r\\) continue;'); // Atombombe: alle
  need('sim.js', 'age >= EMP\\.delay && age < EMP\\.delay \\+ EMP\\.secs && \\(u\\.x - e\\.x\\)'); // EMP: alle
  need('sim.js', '!\\(jam && \\(d\\.sting \\|\\| d\\.jav\\)\\) && !\\(u\\.t === "mini"');

  // Waffen, die im EMP nicht feuern
  const allKeys = [...new Set([...rc.WIKI_CARDS, ...rc.FORT_CARDS])];
  const statsFor = (k) => (UNITS[k] ? UNITS[k] : statsOf('sol', k));
  const jamKeys = allKeys.filter((k) => { const d = statsFor(k); return d?.jav || d?.sting; });
  const jamNames = jamKeys.map(name).join(', ');

  const rows = [];
  const add = (id, group, c, code) => rows.push({ id, group, c, code });
  const blank = { name: null, price: null, grow: null, cool: null, uses: null, delay: null, secs: null, dmg: null, house: null, count: null, r: null, hit: null, reload: null, flight: null, slow: null, wave: null, kill: null, rad: null, own: null, houses: null, who: null, effect: null, desc: null };
  const strike = (k, c, code) => add(k, 'Taktikschläge', { ...blank, name: name(k), price: tacPrice(null, 0, k), who: who(k), desc: pick.tacText(k, 'de'), ...c }, code);
  const price = 'rt-cards.js: cardPrice()';
  const tn = await module('tac-new.js');
  const g = GUNSHIP.guns;
  const rule = {
    strike: () => strike('strike', { cool: sec(RT.strikeCool), uses: 'beliebig oft', delay: STRIKE.from, secs: Math.round((STRIKE.to - STRIKE.from) * 100) / 100, dmg: STRIKE.dmg, house: STRIKE.dmg, count: STRIKE.bombs, r: STRIKE.r, hit: STRIKE.splash, own: 'nein', houses: 'ja', effect: `${STRIKE.bombs} Bomben fallen nacheinander ins Zielgebiet. Panzerung verringert den Schaden jeder Bombe.` }, ['sim.js: STRIKE, strikeBombs(), explodeBomb()', 'rt.js: RT.strikeCool', price]),
    emp: () => strike('emp', { cool: sec(RT.empCool), uses: 'beliebig oft', delay: EMP.delay, secs: EMP.secs, r: EMP.r, slow: Math.round((1 - EMP.slow) * 100), own: 'ja', houses: 'nein', effect: `Kein Schaden. Alle Einheiten im Kreis sind langsamer, auch eigene. Nicht feuern können: ${jamNames}.` }, ['sim.js: EMP, jammed(), stepBattle()', 'rt.js: RT.empCool', price]),
    ...Object.fromEntries(Object.entries(tn?.TAC_NEW ?? {}).map(([k, v]) => [k, () => strike(k, { cool: v.cool, uses: 'beliebig oft', r: v.r, own: 'nein', houses: 'nein', effect: pick.tacText(k, 'de'), ...({ para: { delay: tn.PARA.delay, count: tn.PARA.men.length }, recon: { secs: v.life }, drive: { delay: tn.DRIVE.delay, count: tn.DRIVE.n, dmg: tn.DRIVE.hit }, mines: { delay: tn.MINES.arm, secs: tn.MINES.secs, count: tn.MINES.n, dmg: tn.MINES.dmg, hit: tn.MINES.r } }[k]) }, ['tac-new.js: TAC_NEW, PARA, DRIVE, MINES', price])])),
    gunship: () => strike('gunship', { grow: Math.round((RT.tacGrow - 1) * 100), cool: sec(RT.gunCool), uses: 'beliebig oft, wird teurer', secs: GUNSHIP.secs, own: 'nein', houses: 'ja', effect: 'Du feuerst selbst mit zwei Geschützen (eigene Zeilen darunter) und siehst das ganze Feld von oben.' }, ['sim.js: GUNSHIP', 'rt.js: RT.gunCool, RT.tacGrow, tacPrice()', 'game.js: fogUpdate()', price]),
    nuke: () => strike('nuke', { uses: 'einmal je Spiel', delay: NUKE.delay, secs: NUKE.secs, dmg: NUKE.dmg, house: NUKE.dmg, r: NUKE.r, wave: NUKE.wave.r, kill: NUKE.wave.dmg ?? null, rad: `${num(NUKE.hurt * 100)} % des vollen Lebens je Sekunde`, own: 'ja', houses: 'ja', effect: `Trifft alle im Kreis. Die Druckwelle läuft weiter, reißt Häuser ein${NUKE.wave.dmg ? ` und trifft jede Einheit einmal für ${num(NUKE.wave.dmg)} Schaden, ohne Abzug der Panzerung` : ''}. Danach bleibt der Kreis verstrahlt.` }, ['sim.js: NUKE, nukeStep(), nukeWave()', 'rt.js: nukeBlock()', 'rt-cards.js: TAC_FACTIONS, cardPrice()']),
  };
  for (const k of TACTICS) {
    if (rule[k]) rule[k]();
    else strike(k, { effect: 'Neu im Spiel, hier noch nicht beschrieben.' }, ['rt.js: TACTICS']);
  }
  const gunName = { light: 'Leichtes Geschütz', heavy: 'Schweres Geschütz' };
  for (const x of g) {
    gunName[x.key] ??= `Geschütz ${x.key}`;
    add(`gun-${x.key}`, 'Geschütze des Gunship', { ...blank, name: `Gunship: ${gunName[x.key]}`, dmg: x.dmg, house: x.house, count: x.rounds, hit: x.r, reload: sec(x.every), flight: sec(x.flight), own: 'nein', houses: 'ja', who: who('gunship'), effect: x.rounds > 1 ? 'Ein Schuss sind mehrere kleine Granaten dicht beieinander. Schaden und Umkreis gelten je Granate.' : 'Ein Schuss ist eine große Granate.' }, ['sim.js: GUNSHIP.guns, gunShells(), explodeBomb()']);
  }

  // Fällt dieser Teil aus, bleiben die Taktikschläge darüber stehen.
  let texts = [];
  try {
  // Strategien: Namen und Texte aus der Leiste im Spiel
  const de = need('tactic-bar.js', 'const NAMES = \\{\\s*de: \\[(.*)\\],\\n')[1];
  texts = [...de.matchAll(/\['([^']*)', '([^']*)'\]/g)].map((m) => [m[1], rt.RT.fog ? m[2] : m[2].replace(/, Funkmast(en)?\b/, '')]);
  if (false && texts.length !== Object.keys(tac.TAC).length) throw new Error('taktik: Zahl der Strategien passt nicht');
  const cannot = rc.WIKI_CARDS.filter((k) => !tac.tacOk(UNITS[k] ? { t: k, w: k } : { t: 'sol', w: k }));
  const band = (t) => tac.tacBand({ t });
  const range = ([a, b]) => `${num(a)} bis ${num(b)}`;
  need('sim.js', "const run = d\\.pass \\|\\| \\(d\\.boss && b\\.rt\\) \\|\\| \\(tm === 2 && !d\\.bike\\);");
  need('sim.js', 'if \\(tm === 1 && b\\.rt && !stuck && \\(d\\.air \\|\\| d\\.bike\\) && tacAirDef');
  const strat = {
    STD: ['std', 'Kein Sonderverhalten. Das ist die Voreinstellung.'],
    DEF: ['def', `Nicht im neuen Classic, dort ist sie entfernt. Fußsoldaten verteilen sich ${range(band('sol'))} hinter dem Stadtrand, Raketenwerfer ${range(band('vol'))} dahinter, schwere Panzer direkt am Rand. Fluggeräte und Macheten-Biker kreisen davor.`],
    ATT: ['att', 'Einheiten schießen im Fahren oder Laufen und nehmen keine Häuser ein. Der Macheten-Biker verhält sich beim Weiterfahren wie sonst. Im neuen Classic sind sie ' + num(tac.ATTACK_SPEED * 100) + ' % schneller.'],
    HOLD: ['hold', 'Nur im neuen Classic. Die Einheit bewegt sich nicht und schießt auf Ziele in Reichweite. Fahrzeuge verbrauchen dabei nur halb so viel Öl. Der erste Treffer beendet den Befehl, danach kämpft sie neutral weiter.'],
    GUARD: ['guard', `Nur im neuen Classic und nur für Infanterie zu Fuß. Der Soldat kniet, bewegt sich nicht und hat ${num(tac.GUARD_RANGE)} mehr Reichweite. Er zielt in seine letzte Laufrichtung und dreht sich nur zu Gegnern in Reichweite. Ein Treffer beendet die Haltung nicht.`],
    FLEE: ['flee', 'Nur im neuen Classic. Die Einheit dreht um und läuft mit Marschtempo zur eigenen Basis. Sie schießt nicht und nimmt keine Häuser ein, bis sie eine andere Strategie bekommt.'],
    TAKE: ['take', 'Nur im neuen Classic. Der Spieler wählt ein Ziel, das ihm nicht gehört: ein Häuserblock (Klick auf ein Haus darin, ohne Pfeil; Blöcke enden an Straßen und haben höchstens 8 Häuser), Stadtplatz, Krankenhaus, Basarhalle, Tankstelle' + (rt.RT.fog ? ', Funkmast' : '') + ' oder einen angekündigten Vorratsabwurf. Die Einheit geht dorthin, schießt unterwegs auf Ziele in Reichweite und nimmt keine anderen Häuser ein. Wird sie getroffen, unterbricht sie und geht auf den Angreifer los, bis er tot oder nicht mehr zu sehen ist, sie 8 s lang nicht mehr trifft oder weiter als 2250 weg ist; danach geht sie von selbst zu ihrem Ziel weiter. Soldaten und Bodenfahrzeuge nehmen das Ziel ein und teilen sich die Häuser eines Blocks. Gehört das Ziel der eigenen Seite oder ist der Abwurf weg, kämpft sie neutral weiter. Lufteinheiten fliegen mit, nehmen aber nichts ein.'],
  };
  for (const [key, mode] of Object.entries(tac.TAC)) {
    const [id, effect] = strat[key] ?? [key.toLowerCase(), 'Neu im Spiel, hier noch nicht beschrieben.'];
    add(id, 'Strategien (Befehl an eigene Einheiten)', { ...blank, name: `${texts[mode]?.[0] ?? key} (Taste ${(mode === 1 ? tac.stratsOf(false) : tac.stratsOf(true)).indexOf(mode) + 1})`, price: 0, who: `Alle Fraktionen. Nicht wählbar für: ${cannot.map(name).join(', ')}; auch nicht für Befestigungen.`, effect, desc: texts[mode]?.[1] ?? null }, ['tactics.js: TAC, tacOk(), tacBand()', 'sim.js: stepBattle(), tacDefend()', 'tactic-bar.js: NAMES']);
  }

  } catch (e) {
    console.warn(e);
    add('strategien', 'Strategien (Befehl an eigene Einheiten)', { ...blank, name: 'Strategien', effect: 'Konnte nicht gelesen werden: Der Spielcode wurde an dieser Stelle geändert.' }, []);
  }

  const columns = [
    col('name', 'Name', 'text', 'So heißt es im Spiel.'),
    col('price', 'Preis', 'num', 'Kosten für einen Einsatz; Strategien sind kostenlos.', true, '$'),
    col('grow', 'Teurer je Einsatz', 'num', 'Um so viel wird jeder weitere Einsatz teurer, jeweils auf den vorigen Preis.', false, '%'),
    col('cool', 'Abklingzeit', 'num', 'So lange musst du nach dem Auslösen bis zum nächsten Einsatz warten.', true, 's'),
    col('uses', 'Wie oft', 'text', 'Wie oft du es in einem Spiel einsetzen kannst.'),
    col('delay', 'Einschlag nach', 'num', 'Zeit vom Klick bis zur Wirkung.', true, 's'),
    col('secs', 'Dauer', 'num', 'So lange wirkt es (Luftschlag: Bombenhagel; Atombombe: Verstrahlung).', false, 's'),
    col('dmg', 'Schaden', 'num', 'Verlorenes Leben je Bombe oder Granate, vor Abzug der Panzerung.', true),
    col('house', 'Schaden an Häusern', 'num', 'So viel verlieren getroffene Häuser.', false),
    col('count', 'Geschosse', 'num', 'Anzahl der Bomben je Einsatz oder Granaten je Schuss.', true),
    col('r', 'Zielkreis', 'num', 'Radius des ganzen Gebiets, in Feldeinheiten.', true),
    col('hit', 'Umkreis je Einschlag', 'num', 'So weit reicht eine einzelne Bombe oder Granate.', true),
    col('reload', 'Nachladen', 'num', 'Pause zwischen zwei Schüssen desselben Geschützes.', false, 's'),
    col('flight', 'Flugzeit', 'num', 'Zeit vom Schuss bis zum Einschlag.', false, 's'),
    col('slow', 'Verlangsamung', 'num', 'Um so viel langsamer werden getroffene Einheiten.', false, '%'),
    col('wave', 'Druckwelle bis', 'num', 'So weit läuft die Druckwelle der Atombombe.', true),
    col('kill', 'Schaden der Druckwelle', 'num', 'Einmaliger Schaden an jeder Einheit, die die Welle erreicht.', true),
    col('rad', 'Verstrahlung', 'text', 'Schaden für alle, die nach dem Einschlag im Kreis stehen.'),
    col('own', 'Trifft Eigene', 'yn', 'Ob auch deine eigenen Einheiten betroffen sind.'),
    col('houses', 'Trifft Häuser', 'yn', 'Ob Gebäude in der Stadt Schaden nehmen.'),
    col('who', 'Wer hat es', 'long', 'Welche Seite oder Einheit es nutzen kann.'),
    col('effect', 'Wirkung', 'long', 'Was laut Spielregeln passiert.'),
    col('desc', 'Text im Spiel', 'long', 'Die Beschreibung, die Spieler zu lesen bekommen.'),
  ];

  /* Auffälligkeiten */
  const findings = [];
  const F = (id, cls, text, checked, code, row, c) => findings.push({ id, cls, text, checked, code, go: { table: 'taktik', row, col: c } });
  const extra = jamKeys.filter((k) => k !== 'jav');
  if (extra.length && /Javelins feuern nicht/.test(pick.tacText('emp', 'de'))) F('emp-waffen', 'Widerspruch', `EMP: Der Text nennt nur Javelins als gesperrt. Nach den Spielregeln feuern auch ${extra.map(name).join(', ')} nicht.`, 'Am 22.12. im Code bestätigt: Alle Zielsuch-Waffen (sting/jav) sind gesperrt, also auch RPG und Panzerfaust.', ['tac-pick.js: DESC.de.emp', 'card-tip.js: Text „emp“', 'sim.js: jam && (d.sting || d.jav)'], 'emp', 'desc');
  if (/'Enemy speed'/.test(files['unit-stage-view.js'])) F('emp-eigene', 'Widerspruch', 'EMP: Die Vorführung nennt den Wert „Tempo der Gegner“. Tatsächlich werden auch die eigenen Einheiten im Kreis langsamer.', 'Am 22.12. im Code bestätigt: Die Regel fragt nicht nach der Seite, das EMP bremst auch Eigene.', ['unit-stage-view.js: tacHtml() „Tempo der Gegner“', 'sim.js: jammed()'], 'emp', 'own');
  const stand = ['bab', 'vol', 'dar'].filter((k) => { const d = UNITS[k]; return d && (d.rockets || d.scud || d.cruise) && tac.tacOk({ t: k, w: k }); });
  const scudFirst = /if \(d\.scud && b\.rt && scudStep\(b, u, d, dt, ev\)\) continue;/.test(files['sim.js']);
  if (scudFirst && stand.length && /nicht stehen bleiben/.test(texts[tac.TAC.ATT]?.[1] ?? '')) F('angriff-werfer', 'Prüfen', `Strategie Angriff verspricht „nicht stehen bleiben“. ${stand.map(name).join(', ')} halten zum Zielen, Feuern oder Laden trotzdem an. Absicht?`, 'Aus dem Ablauf im Code gelesen; im laufenden Spiel nicht beobachtet.', ['sim.js: salvoStep(), cruiseStep(), scudStep() laufen vor der Strategie', 'tactic-bar.js: NAMES'], 'att', 'desc');

  return {
    id: 'taktik',
    title: 'Taktikschläge',
    note: 'Jede Seite wählt vor dem Spiel zwei Taktikschläge. Strategien sind Befehle an eigene Einheiten und kosten nichts. Entfernungen sind Feldeinheiten.',
    groupBy: 'group',
    columns,
    rows,
    findings,
  };
}

/* ==================== Tabelle: Fraktionen ==================== */
async function tabelleFraktionen() {
  const [fac, rc, rtm, tree, tun] = await Promise.all(['factions.js', 'rt-cards.js', 'rt.js', 'research-tree.js', 'tunnel.js'].map(load));
  const { RT, spawnOf, workerPrice } = rtm;
  const need = (file, re) => src(file).match(re) ?? ['', ''];
  // Welche Fraktionen keine Chipfabrik bauen dürfen
  const noChipIds = [...need('public/rt.js', /if \(a\.key === "chip" && \(([^)]*?)\)\) return "faction"/)[1].matchAll(/=== "(\w+)"/g)].map((m) => m[1]);
  
  const plain = (s) => s.replace(/\{\w+\|([^}]*)\}/g, '$1');
  const pct = (x) => Math.round((x - 1) * 100);

  const columns = [
    col('name', 'Fraktion', 'text', 'Name der Partei, die man vor der Partie wählt.', false),
    col('tag', 'Art', 'text', 'Kurzbezeichnung aus dem Spiel.', false),
    col('diff', 'Schwierigkeit', 'text', 'Wie schwer die Fraktion laut Spiel zu spielen ist.', false),
    col('style', 'Spielstil', 'long', 'So beschreibt das Spiel die Spielweise.', false),
    col('desc', 'Beschreibung', 'long', 'Der Hintergrundtext, den Spieler im Spiel lesen.', false),
    col('hp', 'Leben-Bonus', 'num', 'So viel mehr Leben haben alle eigenen Einheiten.', false, '%'),
    col('startWorkers', 'Arbeiter zu Beginn', 'num', 'So viele Arbeiter hat man, ohne einen zu kaufen.', true),
    col('workers', 'Arbeiter kaufbar', 'yn', 'Ob man Arbeiter einstellen kann, die Geld oder Öl bringen.', false),
    col('workerStep', 'Aufpreis je weiterem Arbeiter', 'num', 'Um so viel wird jeder weitere gekaufte Arbeiter teurer.', false, '%'),
    col('workerPay', 'Geld je Arbeiter', 'num', 'Geld, das ein Arbeiter pro Sekunde bringt.', false, '$/s'),
    col('workerOil', 'Öl-Plus je Arbeiter', 'num', 'Um so viel steigert jeder Arbeiter die Ölförderung.', false, '%'),
    col('baseIncome', 'Grundeinkommen gesamt', 'num', 'Geld pro Sekunde, das man ohne Arbeiter und ohne Häuser bekommt.', false, '$/s'),
    col('extraIncome', 'Davon Fraktionszuschlag', 'num', 'Zusätzliches Grundeinkommen, das nur diese Fraktion hat.', true, '$/s'),
    col('oilStart', 'Bohrturm zu Beginn', 'num', 'Stufe des Ölbohrturms, mit der man startet.', true, 'Stufe'),
    col('oilMax', 'Bohrturm höchstens', 'num', 'Höchste Ausbaustufe des Ölbohrturms.', true, 'Stufe'),
    col('oilSell', 'Öl-Verkaufspreis mal', 'num', 'Mit dieser Zahl wird der Erlös beim Ölverkauf vervielfacht.', true, '×'),
    col('chips', 'Chipfabrik', 'yn', 'Ob man eine Fabrik für Mikrochips bauen kann.', false),
    col('chipMul', 'Chip-Ausstoß mal', 'num', 'Anteil der normalen Chipmenge je Fabrikstufe (0,5 = halb so viele).', true, '×'),
    col('resource', 'Eigener Rohstoff', 'text', 'Besonderer Rohstoff neben Geld und Öl.', false),
    col('nuke', 'Atombombe', 'yn', 'Ob die Fraktion die Atombombe wählen kann.', false),
    col('worksPrice', 'Preis Waffenfabrik / Flugplatz', 'num', 'Baupreis für jedes dieser beiden Gebäude.', false, '$'),
    col('buildings', 'Eigene Gebäude', 'long', 'Bauwerke, die es nicht für jede Fraktion gibt.', false),
    col('unitCount', 'Eigene Einheiten (Zahl)', 'num', 'Anzahl der Einheiten, die nur diese Fraktion bestellen kann.', false),
    col('units', 'Eigene Einheiten', 'long', 'Namen dieser Einheiten, von billig nach teuer.', false),
    col('research', 'Forschungen', 'num', 'Anzahl der Forschungen auf der Forschungsseite, samt der gemeinsamen Funkaufklärung.', false),
    col('researchSum', 'Forschung zusammen', 'num', 'Preis aller Forschungen addiert; bei Entweder-oder-Paaren zählen hier beide, obwohl nur eine geht.', false, '$'),
  ];

  const resource = { aegis: 'Mikrochips', cartel: 'Diamantensplitter (aus dem Drogenlabor)', krasny: null, freedom: 'Schrott (aus Fahrzeugwracks)' };
  const rows = fac.PLAYABLE_IDS.map((id) => {
    const m = fac.facMods(id), F = fac.FACTIONS[id], lore = fac.LORE[id];
    if (!F || !lore) throw new Error(`Fraktion ${id} unvollständig`);
    const text = plain(lore.de), cut = text.indexOf('Spielstil: ');
    const own = rc.UNIT_CARDS.filter((k) => rc.cardIn(k, id));
    const nodes = tree.nodesOf(id);
    const chips = !noChipIds.includes(id);
    const buildings = [
      ...(chips ? ['Chipfabrik'] : []),
      ...(id === 'cartel' ? ['Drogenlabor', 'Boss-Versteck (der Boss zieht in ein Haus)'] : []),
      ...rc.FORT_CARDS.filter((k) => rc.FORT_FACTION[k] === id).map(name),
    ];
    return {
      id, group: F.de.name, color: F.color,
      c: {
        name: F.de.name, tag: F.de.tag, diff: fac.DIFF_TXT.de[lore.diff] || 'ungeprüft',
        style: cut >= 0 ? text.slice(cut + 'Spielstil: '.length) : 'ungeprüft', desc: cut >= 0 ? text.slice(0, cut).trim() : text,
        hp: pct(m.hp), startWorkers: m.startWorkers, workers: m.noWorkers ? 'nein' : 'ja',
        workerStep: m.noWorkers ? null : Math.round(((m.workerStep || RT.workerStep) - 1) * 1000) / 10,
        workerPay: m.noWorkers || m.noIncome ? 0 : RT.workerPay, workerOil: Math.round(m.workerOil * 100),
        baseIncome: m.noIncome ? 0 : RT.income + m.income, extraIncome: m.income,
        oilStart: m.oil, oilMax: m.oilMax, oilSell: m.oilSell,
        chips: chips ? 'ja' : 'nein', chipMul: chips ? m.chipMul : null,
        resource: id in resource ? resource[id] ?? 'keiner' : 'ungeprüft', nuke: rc.tacOpen('nuke', id) ? 'ja' : 'nein',
        worksPrice: tree.CHEAP_WORKS.includes(id) ? RT.buildCostCheap : RT.buildCost.fact,
        buildings: buildings.join(', ') || 'keine',
        unitCount: own.length, units: own.map(name).join(', '),
        research: nodes.length, researchSum: nodes.reduce((a, n) => a + n.c, 0),
      },
      code: ['public/factions.js: MODS, LORE, FACTIONS', 'public/rt-cards.js: UNIT_FACTION, TAC_FACTIONS, FORT_FACTION', 'public/rt.js: RT, rate(), workerPrice(), Chipfabrik-Sperre', 'public/research-tree.js: nodesOf(), CHEAP_WORKS'],
    };
  });

  const findings = [];
  // Halbe Chips und langsamer steigender Arbeiterpreis: laut Kommentar in factions.js Absicht von Bene, ein gemeinsamer Punkt.
  const aegis = fac.facMods('aegis');
  const cheaper = fac.PLAYABLE_IDS.filter((f) => !fac.facMods(f).noWorkers && fac.facMods(f).workerStep && fac.facMods(f).workerStep < RT.workerStep);
  const hidden = [
    ...(aegis.chipMul !== 1 && !/chip/i.test(fac.LORE.aegis.de) && !src('public/units-menu.js').includes('chipMul') ? [`${fac.FACTIONS.aegis.de.name} bekommt nur ${num(aegis.chipMul * 100)} % der Chips`] : []),
    ...(cheaper.length && !src('public/units-menu.js').includes('workerStep') ? [`bei ${cheaper.map((f) => fac.FACTIONS[f].de.name).join(' und ')} steigt der Arbeiterpreis nur um ${num(Math.round((fac.facMods(cheaper[0]).workerStep - 1) * 1000) / 10)} % statt ${num(Math.round((RT.workerStep - 1) * 1000) / 10)} %`] : []),
  ];
  if (hidden.length) {
    const text = hidden.join('; ');
    findings.push({ id: 'absicht-ohne-text', cls: 'Prüfen', text: `${text[0].toUpperCase()}${text.slice(1)}. Absicht, fehlt aber im Fraktionstext. Text ergänzen?`,
      checked: NOW + ' Der Kommentar in factions.js nennt beides als Absicht (Bene). Beschreibung und Fraktionsseite sagen es nicht.', code: ['public/factions.js: MODS.aegis, MODS.freedom', 'public/rt.js: chipRate(), workerPrice()', 'public/units-menu.js: propsOf()'], go: { table: 'fraktionen', row: 'aegis', col: 'chipMul' } });
  }

  // Alte Notiztexte in factions.js (FACTIONS[..].de.units): werden im Spiel nirgends angezeigt, weichen aber von den Werten ab.
  const pubUses = ['pick.js', 'units-menu.js', 'duel-view.js', 'research-view.js', 'tally.js', 'start.js', 'flow.js', 'console.js'].some((f) => /FACTIONS\[[^\]]*\](\[[^\]]*\]|\.de)?\.(units|perks|desc)\b/.test(src(`public/${f}`)));
    const note = (f) => (pubUses ? '' : fac.FACTIONS[f]?.de.units ?? '');
  const price = (k, f) => rc.unitPrice(k, f, {});
  const stale = [];
  const said = (f, re) => { const m = note(f).match(re); return m ? Number(m[1].replace(/\./g, '')) : null; };
  const men = said('krasny', /Rekruten-Trupp: (\d+) Soldaten/);
  if (men !== null && men !== rc.REK?.off.length) stale.push(['krasny', `Rekruten-Trupp: ${men} Soldaten je Bestellung, im Spiel sind es ${rc.REK.off.length}`]);
  for (const [f, k, re] of [['cartel', 'uzi', /Hoodlum:[^(]*\(([\d.]+)\)/], ['cartel', 'bik', /Macheten-Biker:[^(]*\(([\d.]+)\)/], ['freedom', 'gue', /Guerillero:[^(]*\(([\d.]+)\)/], ['freedom', 'grb', /Tunnelgräber:[^(]*\(([\d.]+)\)/], ['freedom', 'rkt', /Panzerfaust:[^(]*\(([\d.]+)\)/], ['freedom', 'gur', /Berittener Guerillero:[^(]*\(([\d.]+)\)/], ['freedom', 'tec', /Technical:[^(]*\(([\d.]+)\)/]]) {
    const n = said(f, re), v = price(k, f);
    if (n !== null && n !== v) stale.push([f, `${name(k)}: Preis ${num(n)}, im Spiel ${num(v)}`]);
  }
  const tunnel = said('freedom', /Ausgang bis (\d+) weit/);
  if (tunnel !== null && tunnel !== tun.TUN.maxLen) stale.push(['freedom', `Tunnel: Länge bis ${num(tunnel)}, im Spiel bis ${num(tun.TUN.maxLen)}`]);
  const { WEAPONS } = await load('sim.js');
  if (/Werte wie der Sturmsoldat/.test(note('freedom')) && WEAPONS[spawnOf('gue').w].d !== WEAPONS.ak.d) stale.push(['freedom', `Guerillero „Werte wie der Sturmsoldat“: er macht ${WEAPONS.gue.d} Schaden je Schuss, der Sturmsoldat ${WEAPONS.ak.d}`]);
  for (const f of ['krasny', 'cartel', 'freedom']) {
    const list = stale.filter((s) => s[0] === f).map((s) => s[1]);
    if (list.length) findings.push({ id: `notiz-${f}`, cls: 'Widerspruch', text: `Veralteter Notiztext zu ${fac.FACTIONS[f].de.name} (Spieler sehen ihn nicht): ${list.join('; ')}.`,
      checked: 'Zahlen aus dem Text mit den berechneten Spielwerten verglichen; in den Oberflächen keine Anzeige dieses Textes gefunden.', code: [`public/factions.js: FACTIONS.${f}.de.units`, 'public/rt-cards.js: unitPrice()'], go: { table: 'fraktionen', row: f, col: 'units' } });
  }

  return { id: 'fraktionen', title: 'Fraktionen', note: 'Die vier spielbaren Fraktionen im Vergleich. AURORA Intelligence ist im Spiel noch gesperrt und fehlt hier.', groupBy: null, columns, rows, findings };
}

/* ==================== Tabelle: Fensterliste ==================== */
async function tabelleFenster() {
// Handskripte im Ordner test/ des Spiels: [Datei, Text, der im Skript stehen muss]
const SH = 'ui-shots.mjs', EX = 'ui-shots-extra.mjs', DU = 'ui-shots-duo.mjs', ST = 'ui-states.mjs';

// [id, Gruppe, Name, wo man es öffnet, Sprache, 'datei: stelle' (public/ wenn ohne Ordner), Handskript|null, Funktion zum Öffnen|null]
// Sprache: 'beide' | 'de' | 'en' | '?' (nicht nachgesehen)
const VIEWS = [
  ['start', 'Hauptmenü', 'Startmenü', 'Spielseite aufrufen', 'beide', 'start.js: class="mb-brand"', [SH, '#start']],
  ['bot', 'Hauptmenü', 'Auswahl der Computer-Stärke', 'Startmenü, Knopf für das Spiel gegen den Computer', 'beide', 'start.js: data-go="bot"', [SH, 'data-go="bot"']],
  ['konto', 'Hauptmenü', 'Konto-Klappfeld (Name, Anmeldung)', 'Startmenü, oben rechts', 'beide', 'start.js: data-drop="acc"', null],
  ['notiz', 'Hauptmenü', 'Notiz der Entwickler', 'Startmenü, unten rechts', 'beide', 'start.js: data-drop="note"', null],
  ['neu', 'Hauptmenü', 'Neuigkeiten', 'Startmenü, unten links', 'beide', 'changelog-menu.js: export async function openChangelog', null, 'openChangelog'],
  ['einheiten', 'Kommandozentrale', 'Kommandozentrale (Einheiten-Übersicht)', 'Startmenü, „Kommandozentrale“', 'beide', 'units-menu.js: export function openUnits', null, 'openUnits'],
  ['vorfuehr', 'Kommandozentrale', 'Vorführraum (eine Einheit schießt vor)', 'In der Einheiten-Übersicht', 'beide', 'unit-stage-view.js: export function openStage', null, 'openStage'],
  ['duell', 'Kommandozentrale', 'Duell-Simulator', 'In der Einheiten-Übersicht', 'beide', 'duel-view.js: export function openDuel', null, 'openDuel'],
  ['mapeditor', 'Hauptmenü', 'Map-Editor', 'Startmenü, „Map-Editor“', 'beide', 'map-editor.js: export function openMapEditor', null, 'openMapEditor'],
  ['flaggen', 'Kommandozentrale', 'Flaggen-Designer', 'In der Kommandozentrale, unten', 'beide', 'flag-designer.js: export function openFlagDesigner', null, 'openFlagDesigner'],
  ['statistik', 'Statistik', 'Eigene Statistik (Profil)', 'Konto-Klappfeld, angemeldet', 'beide', 'stats-view.js: export async function openProfile', null, 'openProfile'],
  ['rangliste', 'Statistik', 'Rangliste', 'Konto-Klappfeld, angemeldet', 'beide', 'leaderboard.js: export async function openBoard', null, 'openBoard'],
  ['grafiktest', 'Optionen', 'Grafik testen', 'Startmenü', 'beide', "benchmark.js: id = 'gfxBench'", ['gfx-menu.mjs', 'gfxBench'], 'mountBenchButton'],
  ['name', 'Lobby', 'Namensabfrage für Eingeladene', 'Einladungslink ohne gespeicherten Namen', 'beide', "waiting.js: id = 'wgate'", null, 'gateUpdate'],
  ['warten', 'Lobby', 'Warten auf Mitspieler', 'Neues Spiel mit Einladung', 'beide', "waiting.js: id = 'wwait'", [EX, '40-warten'], 'waitUpdate'],
  ['duo', 'Lobby', 'Lobby zwei gegen zwei', 'Startmenü, Spiel 2 gegen 2', 'beide', "duo-lobby.js: id = 'duolobby'", null],
  ['bereit', 'Lobby', 'Bereit-Bildschirm (ich gegen Gegner)', 'Sobald beide Plätze besetzt sind', 'beide', "flow.js: id = 'vs'", [DU, '80-bereit'], 'vsUpdate'],
  ['fraktion', 'Lobby', 'Fraktionswahl', 'Nach „Bereit“, vor dem Spiel', 'beide', "pick.js: id = 'pick'", ['game-check.mjs', '#pick'], 'pickUpdate'],
  ['taktikwahl', 'Lobby', 'Taktikwahl', 'Nach der Fraktionswahl', 'beide', "tac-pick.js: id = 'tacpick'", null, 'tacUpdate'],
  ['laden', 'Lobby', 'Ladebild', 'Beim Aufbau des Spielfelds', 'beide', "game.js: id='loadscreen'", null],
  ['zuschauer', 'Lobby', 'Zuschauer-Leiste', 'Fremden Spiel-Link öffnen', 'beide', "waiting.js: id = 'wspect'", [DU, 'spect'], 'spectUpdate'],
  ['tutorial', 'HUD', 'Tutorial-Hinweise', 'Startmenü, Tutorial', 'beide', 'tutorial.js: export function createTutorial', [EX, '41-tutorial'], 'createTutorial'],
  ['konsole', 'HUD', 'Geld- und Status-Anzeige', 'Im Spiel unten links', 'beide', 'console.js: export function mount', [SH, '#console']],
  ['punkte', 'HUD', 'Punkteanzeige', 'Im Spiel', 'beide', "console.js: id = 'scorebox'", [SH, '#scorebox']],
  ['karte', 'HUD', 'Minikarte', 'Im Spiel', 'beide', "minimap.js: id = 'mini'", null, 'createMinimap'],
  ['einheitfenster', 'HUD', 'Infofenster einer Einheit', 'Im Spiel Einheit anklicken', 'beide', "unit-stats.js: id = 'unitbox'", [EX, '#unitbox'], 'unitStats'],
  ['kartentipp', 'HUD', 'Infofenster einer Kaufkarte', 'Maus über eine Kaufkarte', 'beide', "game.js: id='cardtip'", [SH, '#cardtip']],
  ['wellen', 'HUD', 'Wellen-Leiste', 'Im Spiel', 'beide', "wave-bar.js: id = 'wavebar'", null, 'createWaveBar'],
  ['taktikmodus', 'HUD', 'Leiste für das Verhalten der Truppen', 'Im Spiel, Truppen auswählen', 'beide', "tactic-bar.js: id = 'tmbar'", null, 'createTacBar'],
  ['pause', 'HUD', 'Pause-Fenster', 'Im Spiel Taste P', 'beide', "game.js: id='pausebox'", [SH, '#pausebox']],
  ['menuefrage', 'HUD', 'Menü-Knopf mit Rückfrage', 'Im Spiel oben links', '?', "game.js: id='menubtn'", [DU, '88-menue-frage']],
  ['befehlszeile', 'HUD', 'Befehlszeile', 'Im Spiel Taste C', '?', "game.js: id='wq7'", null],
  ['kauf-einheiten', 'Kaufleisten', 'Leiste Einheiten', 'Im Spiel unten', 'beide', 'hotbar.js: export function hotbar', [SH, '#hotbar']],
  ['kauf-gebaeude', 'Kaufleisten', 'Leiste Gebäude', 'Im Spiel unten', 'beide', 'yard.js: export function yardbar', [SH, '#yardbar']],
  ['kauf-befestigung', 'Kaufleisten', 'Leiste Befestigungen', 'Im Spiel unten', 'beide', 'fortbar.js: export function fortbar', [SH, '#fortbar']],
  ['kauf-taktik', 'Kaufleisten', 'Leiste Taktik', 'Im Spiel unten', 'beide', 'fortbar.js: export function tacbar', [SH, '#tacbar']],
  // Die Skripte suchen hier "#yardwin", das es im Spiel nicht gibt: Handskript deshalb "ungeprüft".
  ['gebaeude', 'Infofenster', 'Fenster eines Gebäudes (mit Verkauf)', 'Gebäude anklicken', 'beide', 'yard.js: export function yardWindow', 'veraltet', 'yardWindow'],
  ['haus', 'Infofenster', 'Fenster eines Hauses', 'Haus auf dem Feld anklicken', 'beide', 'game.js: houseWindow', null], // test/kartellboss-ui.test.ts prüft nur den Text von houseWindow(), ohne Anzeige: zählt nicht als geöffnet
  ['forschung', 'Forschung', 'Forschungsbaum', 'Eigenes Hauptquartier anklicken', 'beide', "game.js: id='rtree'", null, 'openTree'],
  ['sound-panel', 'Sound', 'Musik-Feld (Titel, Lautstärke)', 'Lautsprecher oben rechts', '?', "game.js: id='radio'", null],
  ['soundseite', 'Sound', 'Sound-Seite (nur Staging-Seite, Admins)', 'Adresse /sound', 'de', 'sound-page.html: Testsystem', null],
  ['einstellungen', 'Optionen', 'Optionen-Fenster', 'Startmenü unten links „Optionen“ oder Zahnrad im Spiel', 'beide', "tablet-system.js: win.id = 'optwin'", [DU, '85-einstellungen']],
  ['sprache', 'Optionen', 'Sprachwahl', 'Optionen-Fenster, Reiter Gameplay', 'beide', 'tablet-system.js: id="langMenu"', [DU, '86-sprache']],
  ['hilfe', 'Optionen', 'Hilfe-Fenster', 'Optionen-Fenster, „Hilfe“', 'beide', 'index.html: id="help"', [DU, '87-hilfe']],
  ['abschluss', 'Endfenster', 'Schlussszene und Auswertung', 'Automatisch nach Spielende', 'beide', 'finale.js: export function runFinale', [EX, '70-ende-1'], 'runFinale'],
  ['endstatistik', 'Endfenster', 'Statistik am Spielende', 'Nach der Schlussszene', 'beide', "stats-view.js: id = 'svEnd'", [DU, '.sv-over'], 'showMatchEnd'],
  ['wiederholung', 'Endfenster', 'Leiste beim Ansehen der Wiederholung', 'Am Spielende', 'beide', "flow.js: id = 'replayhud'", [DU, '91-replay'], 'replayHud'],
  ['vorbei', 'Endfenster', 'Fenster „Spiel schon zu Ende“', 'Link eines beendeten Spiels', 'beide', "flow.js: id = 'ended'", [DU, '#ended'], 'endedShow'],
  ['admin', 'Admin', 'Admin-Seite', 'Adresse /admin (nur Admins)', 'de', 'admin-page.html: ADMIN', null],
  ['galerie', 'Entwickler-Ansichten', 'Modell-Galerie', 'Adresse /gallery.html', 'de', 'gallery.html: Modell-Galerie', ['gallery-shots.mjs', 'gallery']],
  ['soldaten', 'Entwickler-Ansichten', 'Soldaten-Ansicht', 'Adresse /model-view.html', 'de', 'model-view.html: Soldaten-Ansicht', ['model-shots.mjs', 'model-view']],
  ['schuss', 'Entwickler-Ansichten', 'Schuss-Ansicht', 'Adresse /fx-lab.html', 'de', 'fx-lab.html: Schuss-Ansicht', ['fx-lab-shots.mjs', 'fx-lab']],
  ['daria', 'Entwickler-Ansichten', 'Entwurf „DARIA“', 'Adresse /daria-view.html', 'de', 'daria-view.html: DARIA', null],
  ['welt', 'Entwickler-Ansichten', 'Welt-Ansicht', 'Adresse /world-view.html', '?', 'world-view.html: <html', ['world-shots.mjs', 'world-view']],
  ['leistung', 'Entwickler-Ansichten', 'Leistungs-Messansicht', 'Adresse /perf-view.html', '?', 'perf-view.html: <html', ['perf.mjs', 'perf-view']],
];
  await Promise.all(VIEWS.map((v) => pull(v[5].slice(0, v[5].indexOf(': ')))));
  const rows = VIEWS.map(([id, group, name, where, lang, loc, script, fn]) => {
    const cut = loc.indexOf(': ');
    const file = `public/${loc.slice(0, cut)}`, needle = loc.slice(cut + 2);
    const text = TEXTS.get(file) ?? '';
    const found = text.includes(needle);
    const code = [`${file}: ${needle}`];
    // Tests und Handskripte liegen im Ordner test/, der nicht ausgeliefert wird: fester Stand.
    const [tested, hand, skript] = TEST_STAND[id] ?? [false, 'ungeprüft', null];
    const yn = (l) => (lang === '?' || !found ? 'ungeprüft' : lang === 'beide' || lang === l ? 'ja' : 'nein');
    return { id, group, c: { name, where: found ? where : `${where} (Stelle im Code nicht mehr gefunden, bitte nachsehen)`, de: yn('de'), en: yn('en'), test: tested ? 'ja' : 'nein', hand, skript }, code };
  });

  const findings = [];
  const bare = rows.filter((r) => ['Hauptmenü', 'Kommandozentrale', 'Statistik'].includes(r.group) && r.c.hand === 'nein');
  if (rows.every((r) => r.c.test === 'nein')) findings.push({ id: 'fenster-ohne-test', cls: 'Prüfen', text: `Kein automatischer Test öffnet eine der Ansichten. Geht ein Fenster kaputt, merkt es nur, wer es selbst öffnet. (Stand vom ${FIXED_DATE})`, checked: `Stand vom ${FIXED_DATE}; die Tests werden nicht mit der Seite ausgeliefert.`, code: ['test/*.test.ts'], go: { row: rows[0].id, col: 'test' } });
  if (rows.some((r) => r.id === 'gebaeude' && r.c.hand === 'ungeprüft')) findings.push({ id: 'fenster-yardwin', cls: 'Fehler', text: 'Die Bildschirmfoto-Skripte suchen das Gebäude-Fenster unter einem Namen, den es im Spiel nicht gibt („yardwin“).' + ` (Stand vom ${FIXED_DATE})`, checked: `Stand vom ${FIXED_DATE}; die Skripte werden nicht mit der Seite ausgeliefert.`, code: ['test/ui-shots.mjs: #yardwin'], go: { row: 'gebaeude', col: 'hand' } });
  if (bare.length) findings.push({ id: 'fenster-menue-ohne-skript', cls: 'Prüfen', text: `Für ${bare.length} Ansichten aus dem Hauptmenü gibt es auch kein Skript zum Durchklicken: ${bare.map((r) => r.c.name).join(', ')}. (Stand vom ${FIXED_DATE})`, checked: `Stand vom ${FIXED_DATE}.`, code: ['test/'], go: { row: bare[0].id, col: 'hand' } });

  return {
    id: 'fenster', title: 'Fensterliste',
    note: 'Alle Ansichten, die man im Spiel öffnen kann. „Handskript“ heißt: Es gibt im Spiel-Projekt ein Skript, das ein Mensch selbst starten muss; es wurde hier nicht ausgeführt. Die Liste ist von Hand gepflegt und kann Lücken haben. Beim Haus-Fenster prüft ein Test nur den Text, ohne das Fenster anzuzeigen.',
    groupBy: 'group',
    columns: [
      col('name', 'Ansicht', 'text', 'So heißt das Fenster oder die Anzeige.'),
      col('where', 'Wo man sie öffnet', 'long', 'Der Weg dorthin.'),
      col('de', 'Deutsch', 'yn', 'Gibt es die Ansicht auf Deutsch?'),
      col('en', 'Englisch', 'yn', 'Gibt es die Ansicht auf Englisch?'),
      col('test', 'Automatisch getestet', 'yn', 'Öffnet ein automatischer Test diese Ansicht am Bildschirm?'),
      col('hand', 'Handskript', 'yn', 'Gibt es ein Skript, das die Ansicht ansteuert, wenn man es selbst startet?'),
      col('skript', 'Name des Skripts', 'text', 'Datei im Ordner test/ des Spiels.'),
    ],
    rows, findings,
  };
}


/* ==================== Zusammenbau ==================== */
// Reine Darstellung: show = lange Spalte auch in der Tabelle, only = nur diese Spalten in der Tabelle (Rest in den Eigenschaften).
function layout(t, { icon, show = [], only, ...extra }) {
  const columns = t.columns.map((c) => ({ ...c, ...(show.includes(c.k) ? { show: true } : {}), ...(only && c.k !== 'name' && !only.includes(c.k) ? { paneOnly: true } : {}) }));
  return { ...t, columns, ...(icon ? { icon } : {}), ...extra };
}
// Fraktionen stehen nebeneinander; die Eigenschaften darunter in diesen Gruppen.
const SECTIONS = {
  Auftreten: ['tag', 'diff'], Kampf: ['hp', 'unitCount', 'units'],
  'Arbeiter und Geld': ['startWorkers', 'workers', 'workerStep', 'workerPay', 'workerOil', 'baseIncome', 'extraIncome'],
  'Öl und Rohstoffe': ['oilStart', 'oilMax', 'oilSell', 'chips', 'chipMul', 'resource'],
  'Bauen und Forschung': ['nuke', 'worksPrice', 'buildings', 'research', 'researchSum'],
  Texte: ['style', 'desc'],
};
// Tabelle: [Kennung, Titel, Symbol, Bau]
const SPECS = [
  ['einheiten', 'Einheiten', null, () => tabelleEinheiten()],
  ['forschung', 'Forschung', null, () => tabelleForschung()],
  ['explosionen', 'Explosionen', null, () => tabelleExplosionen()],
  ['ereignisse', 'Ereignisse und Reaktionen', 'react', async () => layout(await tabelleEreignisse(), { icon: 'react', noun: 'Ereignisse', nameLabel: 'Ereignis' })],
  ['geraeusche', 'Geräusche', 'sound', async () => layout(await tabelleGeraeusche(), { icon: 'sound', noun: 'Geräusche', nameLabel: 'Geräusch', show: ['when'], only: ['when', 'source', 'level'] })],
  ['taktik', 'Taktikschläge', 'strike', async () => layout(await tabelleTaktik(), { icon: 'strike', noun: 'Schläge und Befehle', only: ['price', 'cool', 'delay', 'secs', 'dmg', 'r', 'own', 'houses'] })],
  ['fraktionen', 'Fraktionen', 'flag', async () => layout(await tabelleFraktionen(), { icon: 'flag', noun: 'Fraktionen', transpose: true, sections: SECTIONS })],
  ['fenster', 'Fensterliste', 'windows', async () => layout(await tabelleFenster(), { icon: 'windows', noun: 'Ansichten', show: ['where'], only: ['where', 'de', 'en', 'test', 'hand'] })],
];
const general = [...AUDIT];
const tables = [];
for (const [id, title, icon, make] of SPECS) {
  try {
    const t = await make();
    if (!t.rows.length) throw new Error('keine Zeilen');
    // Spalten, die neu dazugekommen sind, ordnet die Darstellung unter „Weiteres“ ein.
    if (t.sections) { const rest = t.columns.map((c) => c.k).filter((k) => k !== 'name' && !Object.values(t.sections).flat().includes(k)); if (rest.length) t.sections = { ...t.sections, Weiteres: rest }; }
    tables.push(t);
  } catch (e) {
    console.warn(id, e);
    tables.push({ id, title, ...(icon ? { icon } : {}), noun: 'Zeilen', broken: 'Diese Tabelle konnte nicht gebaut werden, weil sich der Spielcode an einer Stelle geändert hat, die die Seite liest. Die anderen Tabellen sind davon nicht betroffen.', error: String(e?.message ?? e), columns: [{ k: 'name', label: 'Name', type: 'text', edit: false }], rows: [], findings: [] });
  }
}

for (const t of tables) {
  const [cols, more] = HAND[t.id] ?? [[], null];
  if (t.broken) continue;
  t.columns = t.columns.map((c) => (cols.includes(c.k) ? { ...c, hand: true } : c));
  const names = t.columns.filter((c) => c.hand).map((c) => c.label.replace(/\u00ad/g, ''));
  t.stand = `Stand vom ${HAND_DATE}, von Hand gepflegt: ${[names.length ? `Spalten mit * (${names.join(', ')})` : null, more].filter(Boolean).join('; ')}.`;
}

// Auffälligkeiten aller Tabellen in einer Liste. Die Kennungen der ersten drei bleiben ohne Vorsatz (im Browser gemerkte Entscheidungen).
const findings = [...general];
for (const [i, t] of tables.entries()) {
  for (const x of t.findings ?? []) findings.push(i < 3 ? x : { ...x, id: `${t.id}:${x.id}`, go: x.go ? { ...x.go, table: t.id } : null });
  delete t.findings;
}
// Verweise auf Zeilen, die es (nicht mehr) gibt, fallen weg.
const has = (go) => tables.some((t) => t.id === go?.table && t.rows.some((r) => r.id === go.row));
for (const f of findings) if (f.go && !has(f.go)) f.go = null;
const use = (id, table, row, col, label) => vars[id]?.uses.push({ table, row, col, label });
use('fallout', 'explosionen', 'volnuke', 'rad', 'Explosionen: K2-Volga mit Atomsprengkopf, Verstrahlung');
use('rsnRange0', 'einheiten', 'rsn', 'range', 'Einheiten: Heckenschütze, Reichweite');
use('rsnRange', 'einheiten', 'rsn', 'range', 'Einheiten: Heckenschütze, Reichweite (ohne Forschung)');
use('rsnDmg', 'einheiten', 'rsn', 'dmg', 'Einheiten: Heckenschütze, Schaden');
use('snpDmg', 'einheiten', 'snp', 'dmg', 'Einheiten: Scharfschütze, Schaden');
use('c4dmg', 'explosionen', 'c4', 'dmg', 'Explosionen: C4-Ladung, Schaden');
use('javRange', 'einheiten', 'jav', 'range', 'Einheiten: Javelin, Reichweite (Grundwert)');
use('javDmg', 'einheiten', 'jav', 'dmg', 'Einheiten: Javelin, Schaden (Grundwert)');
for (const v of Object.values(vars)) v.uses = v.uses.filter(has);

return { vars, tables, later: [], findings };
}
