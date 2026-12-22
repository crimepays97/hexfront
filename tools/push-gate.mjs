// Sperre vor jedem Push auf staging (CLAUDE.md, "Neues und Änderungen im Spiel"). Gesperrt wird nur:
//   1. Spieldateien (public/, src/) geändert und kein Teststempel für genau diesen Stand (public/, src/, test/).
//   2. Eine neue Karte ohne oder mit unbekannter "stufe".
//   3. Eine neue Karte mit stufe neu oder gross ohne vollständiges Blatt docs/features/<id>.md.
// Reine Backend- und Doku-Pushes sind frei. Karten, die schon auf origin/staging stehen, sperren nie.
// Aufrufe:
//   node tools/push-gate.mjs         prüft (Exit 1 = gesperrt)
//   node tools/push-gate.mjs tests   npx vitest run, rote Testdateien einmal allein, bei Grün Stempel in .gate/
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const STUFEN = ['klein', 'mittel', 'neu', 'gross'];
const SHEET = ['Zweck', 'Werte', 'Spielertext', 'Entscheidungen'];
const STRENGTH = ['Stark und schwach gegen'];
const MODE = ['Ablauf', 'Sieg', 'Gehört nicht dazu'];
const STAMP = '.gate/tests.json';
const REPORT = '.gate/vitest.json';
const SKIP = new Set(['public/changelog.json', 'public/changes.json', 'public/messprotokoll.json', 'public/admin-page.html', 'src/admin-ext.ts',
  'public/changelog-menu.js', 'public/changelog-menu.css']);

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const list = (...a) => git(...a).split('\0').filter(Boolean);
/** Inhalt ohne das, was nicht zum Spiel zählt (VERSION, Einladungslink, Windows-Zeilenenden). */
const clean = (file, text) => {
  const t = text.replace(/\r/g, '');
  if (file === 'public/start.js') return t.replace(/^.*DISCORD_INVITE *=.*$/m, ''); // Backend: nur der Einladungslink
  return file === 'src/game-room.ts' ? t.replace(/^export const VERSION = .*$/m, '') : t;
};
const atRef = (ref, file) => { try { return git('show', `${ref}:${file}`); } catch { return null; } };
const succeeds = (...a) => { try { git(...a); return true; } catch { return false; } };

/** Spieldateien, die sich gegenüber origin/staging wirklich unterscheiden. */
export function gameFiles() {
  const names = [...list('diff', '--name-only', '--no-renames', '-z', 'origin/staging', '--', 'public', 'src'),
    ...list('ls-files', '-z', '--others', '--exclude-standard', '--', 'public', 'src')];
  return [...new Set(names)].sort().filter((f) => {
    if (SKIP.has(f)) return false;
    const now = existsSync(f) ? clean(f, readFileSync(f, 'utf8')) : null;
    const was = atRef('origin/staging', f);
    return now === null || was === null || clean(f, was) !== now;
  });
}

/** Fingerabdruck des getesteten Stands. Hängt nur am Inhalt, ein Commit ändert ihn nicht. */
export function fingerprint() {
  const h = createHash('sha256');
  const names = list('ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'public', 'src', 'test');
  for (const f of [...new Set(names)].sort()) {
    if (SKIP.has(f) || !existsSync(f)) continue;
    const data = /\.(m?js|ts|css|html|json|md)$/.test(f) ? clean(f, readFileSync(f, 'utf8')) : readFileSync(f);
    h.update(`${f}\0`);
    h.update(createHash('sha256').update(data).digest());
  }
  return h.digest('hex');
}

/** Text unter "## <name>" bis zur nächsten Überschrift, ohne HTML-Kommentare. */
export function section(md, name) {
  const part = md.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').split(/^## /m).find((p) => p.startsWith(name));
  return part && part.includes('\n') ? part.slice(part.indexOf('\n') + 1).trim() : '';
}

/** Leere Abschnitte eines Blatts. Ein Modus hat Ablauf, Sieg und "Gehört nicht dazu" statt der Stärken. */
export function missing(md) {
  const empty = (names) => names.filter((s) => !section(md, s));
  const variant = empty(MODE).length < MODE.length && empty(STRENGTH).length ? MODE : STRENGTH;
  return empty([...SHEET, ...variant]);
}

/** Reine Entscheidung. Gibt die Liste der Gründe zurück; leer = Push frei. */
export function judge({ files, hash, stamp, newCards, sheets }) {
  const why = [];
  if (!files.length) return why; // nur Backend, Doku, Werkzeug, Tests: die Sperre gilt nicht
  if (!stamp || stamp.hash !== hash) {
    why.push('Dieser Stand ist noch nicht getestet. Führe jetzt aus: node tools/push-gate.mjs tests. Ist alles grün, push erneut.');
  }
  for (const { id, stufe } of newCards) {
    if (!STUFEN.includes(stufe)) {
      why.push(`Karte "${id}": Das Feld "stufe" ${stufe === undefined ? 'fehlt' : `ist unbekannt ("${stufe}")`}. Trag in public/changes.json bei dieser Karte klein, mittel, neu oder gross ein.`);
      continue;
    }
    if (stufe !== 'neu' && stufe !== 'gross') continue;
    const md = sheets[id];
    if (!md) { why.push(`Karte "${id}" (${stufe}): Das Feature-Blatt fehlt. Lege docs/features/${id}.md nach docs/features/_vorlage.md an und fülle es selbst aus Code und Auftrag aus.`); continue; }
    const empty = missing(md);
    if (empty.length) why.push(`docs/features/${id}.md: Fülle diese Abschnitte selbst aus Code und Auftrag aus: ${empty.join(', ')}.`);
  }
  return why;
}

const cardsIn = (json) => (json ? JSON.parse(json).items : []);

/** Karten-ids aus gemergter Fremdarbeit: Merges, deren zweite Seite schon auf origin/staging oder origin/main liegt. */
function mergedIds() {
  const ids = [];
  for (const merge of git('rev-list', '--merges', 'origin/staging..HEAD').split('\n').filter(Boolean)) {
    const side = `${merge}^2`;
    if (['origin/staging', 'origin/main'].some((ref) => succeeds('merge-base', '--is-ancestor', side, ref))) {
      ids.push(...cardsIn(atRef(side, 'public/changes.json')).map((c) => c.id));
    }
  }
  return ids;
}

/** Test-Karten, die dieser Push neu mitbringt. */
export function newCards() {
  const old = new Set([...cardsIn(atRef('origin/staging', 'public/changes.json')).map((c) => c.id), ...mergedIds()]);
  return cardsIn(readFileSync('public/changes.json', 'utf8'))
    .filter((c) => c.status === 'test' && !old.has(c.id)).map((c) => ({ id: c.id, stufe: c.stufe }));
}

export function check() {
  if (!succeeds('rev-parse', '--verify', '--quiet', 'origin/staging')) throw new Error('origin/staging fehlt. Führe aus: git fetch origin. Dann push erneut.');
  const files = gameFiles();
  if (!files.length) return [];
  const cards = newCards();
  const sheets = {};
  for (const { id } of cards) if (existsSync(`docs/features/${id}.md`)) sheets[id] = readFileSync(`docs/features/${id}.md`, 'utf8');
  const stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, 'utf8')) : null;
  return judge({ files, hash: fingerprint(), stamp, newCards: cards, sheets });
}

function vitest(args) {
  rmSync(REPORT, { force: true });
  const r = spawnSync('npx', ['vitest', 'run', ...args, '--reporter=default', '--reporter=json', `--outputFile.json=${REPORT}`],
    { stdio: 'inherit', shell: process.platform === 'win32' });
  const report = existsSync(REPORT) ? JSON.parse(readFileSync(REPORT, 'utf8')) : null;
  const red = (report?.testResults ?? []).filter((t) => t.status === 'failed')
    .map((t) => relative(process.cwd(), t.name).split(sep).join('/'));
  return { green: r.status === 0, red };
}

/** Führt die Tests aus. run(args) liefert { green, red: rote Testdateien }. */
export function runTests(run = vitest) {
  mkdirSync('.gate', { recursive: true });
  rmSync(STAMP, { force: true });
  const before = fingerprint();
  let result = run([]);
  if (!result.green && result.red.length) {
    console.log(`Rot, wiederhole einmal allein: ${result.red.join(', ')}`);
    result = run(['--no-file-parallelism', ...result.red]);
  }
  if (!result.green) {
    throw new Error(`Tests rot, kein Stempel: ${result.red.join(', ') || 'Fehler außerhalb einzelner Testdateien (Ausgabe oben)'}. Behebe das und führe node tools/push-gate.mjs tests erneut aus.`);
  }
  if (fingerprint() !== before) throw new Error('Während der Tests haben sich Dateien geändert. Führe node tools/push-gate.mjs tests erneut aus.');
  writeFileSync(STAMP, JSON.stringify({ hash: before, at: new Date().toISOString() }, null, 2));
  console.log('Tests grün, Stempel gesetzt. Gilt, bis sich in public/, src/ oder test/ etwas ändert.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd] = process.argv.slice(2);
  try {
    process.chdir(git('rev-parse', '--show-toplevel').trim());
    if (cmd === 'tests') runTests();
    else if (cmd) throw new Error(`Unbekannter Befehl "${cmd}". Es gibt: node tools/push-gate.mjs (prüfen) und node tools/push-gate.mjs tests.`);
    else {
      const why = check();
      if (why.length) { console.error('PUSH GESPERRT. Erledige das selbst, der Mensch muss nichts tun:\n- ' + why.join('\n- ')); process.exit(1); }
      console.log('Push-Sperre: frei.');
    }
  } catch (e) { console.error(String(e.message || e)); process.exit(1); }
}
