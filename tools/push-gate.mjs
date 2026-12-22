// Sperre vor jedem Push auf staging (CLAUDE.md, "Neues ins Spiel"). Regeln:
//   1. Wer Spielcode aendert, hat den Stand lokal angesehen (Stempel aus "looked", gilt nur fuer genau diesen Stand).
//   2. Pro Push hoechstens EINE neue Karte (ein neues Feature).
//   3. Eine neue Karte braucht ein ausgefuelltes Feature-Blatt docs/features/<id>.md.
// Aufrufe:
//   node tools/push-gate.mjs                          prueft (Exit 1 = gesperrt)
//   node tools/push-gate.mjs looked "<Saetze>" [--port 8851]
//        nach dem Ansehen: was der MENSCH gesehen hat, in seinen Worten (nie von der KI erfunden).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const MIN_SAW = 60; // so viele Zeichen muss die Beobachtung mindestens haben
export const SECTIONS = ['Antworten', 'Urteil', 'Einpassung', 'Spieltest'];
const STAMP = '.gate/look.json';
const SKIP = new Set(['public/changelog.json', 'public/changes.json', 'public/messprotokoll.json', 'public/admin-page.html', 'src/admin-ext.ts',
  'public/changelog-menu.js', 'public/changelog-menu.css']);

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const clean = (file, text) => {
  const t = text.replace(/\r/g, '');
  if (file === 'public/start.js') return t.replace(/^.*DISCORD_INVITE *=.*$/m, ''); // Backend: nur der Einladungslink
  return file === 'src/game-room.ts' ? t.replace(/^export const VERSION = .*$/m, '') : t;
};
const atBase = (file) => { try { return git('show', `origin/staging:${file}`); } catch { return null; } };

/** Spieldateien, die sich gegenueber origin/staging wirklich unterscheiden, und ein Fingerabdruck davon. */
export function gameState() {
  const names = (git('diff', '--name-only', 'origin/staging', '--', 'public', 'src') +
    git('ls-files', '--others', '--exclude-standard', '--', 'public', 'src')).split('\n').filter((f) => f && !SKIP.has(f));
  const h = createHash('sha256'), files = [];
  for (const f of [...new Set(names)].sort()) {
    const now = existsSync(f) ? clean(f, readFileSync(f, 'utf8')) : null;
    const was = atBase(f);
    if (now !== null && was !== null && clean(f, was) === now) continue;
    files.push(f);
    h.update(`${f}\0${now ?? '-'}\0`);
  }
  return { files, hash: h.digest('hex') };
}

/** Text unter "## <name>" bis zur naechsten Ueberschrift, ohne HTML-Kommentare. */
export function section(md, name) {
  const part = md.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').split(/^## /m).find((p) => p.startsWith(name));
  return part ? part.slice(part.indexOf('\n') + 1).trim() : '';
}

/** Reine Entscheidung. Gibt die Liste der Gruende zurueck; leer = Push frei. */
export function judge({ files, hash, stamp, newCards, sheets }) {
  const why = [];
  if (!files.length) return why; // nur Backend, Doku, Werkzeug, Tests: die Sperre gilt nicht
  if (files.length && (!stamp || stamp.hash !== hash)) {
    why.push(stamp
      ? 'Seit dem letzten Ansehen hat sich der Spielcode geaendert. Starte das Spiel lokal, sieh es dir an und halte es neu fest.'
      : 'Dieser Stand wurde noch nicht lokal angesehen: npx wrangler dev --port 8851 --var STAGING:1, ansehen, dann node tools/push-gate.mjs looked "<was du gesehen hast>".');
  }
  if (newCards.length > 1) why.push(`${newCards.length} neue Features in einem Push (${newCards.join(', ')}). Ein Feature zur Zeit: erst eins fertig machen und pushen.`);
  for (const id of newCards) {
    const md = sheets[id];
    if (!md) { why.push(`Feature-Blatt fehlt: docs/features/${id}.md (Vorlage docs/features/_vorlage.md). Erst das Gespraech fuehren.`); continue; }
    const empty = SECTIONS.filter((s) => section(md, s).length < 40);
    if (empty.length) why.push(`docs/features/${id}.md: noch leer oder zu duenn: ${empty.join(', ')}.`);
  }
  return why;
}

const testCards = (json) => new Set(JSON.parse(json).items.filter((c) => c.status === 'test').map((c) => c.id));

function check() {
  const { files, hash } = gameState();
  const base = atBase('public/changes.json');
  const before = base ? new Set(JSON.parse(base).items.map((c) => c.id)) : new Set();
  const newCards = [...testCards(readFileSync('public/changes.json', 'utf8'))].filter((id) => !before.has(id));
  const sheets = {};
  for (const id of newCards) if (existsSync(`docs/features/${id}.md`)) sheets[id] = readFileSync(`docs/features/${id}.md`, 'utf8');
  const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, 'utf8')) : null;
  return judge({ files, hash, stamp, newCards, sheets });
}

async function looked(args) {
  const saw = (args[0] || '').trim();
  const port = args.includes('--port') ? args[args.indexOf('--port') + 1] : '8851';
  if (saw.length < MIN_SAW) throw new Error(`Zu kurz. Beschreibe in eigenen Worten, was du gesehen hast und was dich stoert (mindestens ${MIN_SAW} Zeichen).`);
  try { await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(5000) }); } catch {
    throw new Error(`Auf Port ${port} laeuft kein lokales Spiel. Erst starten: npx wrangler dev --port ${port} --var STAGING:1`);
  }
  mkdirSync('.gate', { recursive: true });
  writeFileSync(STAMP, JSON.stringify({ hash: gameState().hash, saw, at: new Date().toISOString() }, null, 2));
  console.log('Festgehalten. Gilt, bis sich am Spielcode etwas aendert.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  try {
    if (cmd === 'looked') await looked(args);
    else {
      const why = check();
      if (why.length) { console.error('PUSH GESPERRT:\n- ' + why.join('\n- ')); process.exit(1); }
      console.log('Push-Sperre: frei.');
    }
  } catch (e) { console.error(String(e.message || e)); process.exit(1); }
}
