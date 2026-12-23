// Changelog der Seite /regelwerk: schreibt beim Bauen des Testsystems den Verlauf aller Versionen nach
// public/regelwerk-verlauf.json (nicht versioniert). Startpunkt ist public/regelwerk-verlauf-start.json.
// Aufruf durch wrangler (wrangler.jsonc, env.staging.build). Tut nur in Cloudflares Build-Umgebung etwas und
// endet IMMER mit 0: ein Fehler hier darf nie einen Deploy verhindern.
// wrangler ruft cli() über node -e auf: so bleibt der Deploy auch bei einem Fehler IN dieser Datei grün.
//   node tools/regelwerk-verlauf.mjs --neuer-start <Commit>   Startstand von Hand neu erzeugen (selten)
//   node tools/regelwerk-verlauf.mjs --lesen <Ordner>         intern: ein alter Stand, eigener Prozess
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readState, READER, TABLES } from '../public/regelwerk-werte.js';

const SELF = fileURLToPath(import.meta.url);
export const START_FILE = 'public/regelwerk-verlauf-start.json';
export const OUT_FILE = 'public/regelwerk-verlauf.json';
const PUBLIC_REPO = 'https://github.com/crimepays97/hexfront.git';
const BUDGET_MS = 50_000; // danach nichts Neues mehr beginnen; harte Grenze siehe main()

/** Nur im Build von Cloudflare für den Zweig staging (Variablen laut Doku "Workers Builds > Configuration"). */
export const shouldRun = (env) => env.WORKERS_CI === '1' && env.WORKERS_CI_BRANCH === 'staging' && env.WRANGLER_COMMAND !== 'dev';

/** Verlauf abspielen: alle Werte und Lesbarkeiten nach dem letzten Stand. */
export function replay(stands) {
  const flat = {}; let status = {};
  for (const s of stands) { for (const k of s.del) delete flat[k]; Object.assign(flat, s.set); status = { ...status, ...s.st }; }
  return { flat, status };
}
/** Hängt einen Stand an (nur Unterschiede). state = null: Stand ohne Änderung an den gelesenen Dateien. Gleiches wird nicht angehängt. */
export function append(data, info, state) {
  const before = replay(data.stands);
  const { flat, status } = state ?? before;
  const set = Object.fromEntries(Object.entries(flat).filter(([k, v]) => !(k in before.flat) || before.flat[k] !== v));
  const del = Object.keys(before.flat).filter((k) => !(k in flat));
  const st = Object.fromEntries(Object.entries(status).filter(([t, x]) => before.status[t] !== x));
  const last = data.stands.at(-1);
  if (last && last.v === info.v && !Object.keys(set).length && !del.length && !Object.keys(st).length) return false;
  data.stands.push({ ...info, set, del, st });
  if (state) Object.assign(data.names, state.names);
  return true;
}
const unreadable = () => ({ flat: {}, status: Object.fromEntries(TABLES.map((t) => [t, 'fehler: Code dieses Stands ließ sich nicht ausführen'])), names: {} });

export function makeGit(repo) {
  return (args, opts = {}) => execFileSync('git', ['-C', repo, ...args], { maxBuffer: 1 << 29, stdio: ['pipe', 'pipe', 'pipe'], timeout: 25_000, ...opts });
}
function info(git, ref) {
  const [c, d] = git(['log', '-1', '--format=%H|%cI', ref]).toString().trim().split('|');
  const v = Number(git(['show', `${c}:src/game-room.ts`]).toString().match(/const VERSION\s*=\s*(\d+)/)?.[1]) || null;
  return { v, c: c.slice(0, 8), d };
}
/** public/ eines Commits in einen Wegwerf-Ordner und dort im Kindprozess auslesen (alter Code läuft nie hier). */
async function readCommit(git, commit, timeout = 15_000) {
  const dir = mkdtempSync(path.join(tmpdir(), 'regelwerk-'));
  try {
    const files = git(['ls-tree', '-r', commit, 'public']).toString().split('\n').map((l) => l.match(/^\d+ blob (\w+)\t(public\/.+\.(?:js|html))$/)).filter(Boolean);
    const out = git(['cat-file', '--batch'], { input: files.map((f) => f[1]).join('\n') + '\n' });
    let i = 0;
    for (const [, , file] of files) {
      const nl = out.indexOf(10, i), size = Number(out.subarray(i, nl).toString().split(' ')[2]);
      const to = path.join(dir, file);
      mkdirSync(path.dirname(to), { recursive: true });
      writeFileSync(to, out.subarray(nl + 1, nl + 1 + size));
      i = nl + 2 + size;
    }
    writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
    return await new Promise((resolve) => execFile(process.execPath, [SELF, '--lesen', dir], { maxBuffer: 1 << 28, timeout, cwd: dir }, (err, stdout) => {
      try { resolve(err ? unreadable() : JSON.parse(stdout)); } catch { resolve(unreadable()); }
    }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
async function lesen(dir) {
  const state = await readState({
    text: async (f) => (existsSync(path.join(dir, 'public', f)) ? readFileSync(path.join(dir, 'public', f), 'utf8') : null),
    load: (f) => import(pathToFileURL(path.join(dir, 'public', f)).href),
  });
  process.stdout.write(JSON.stringify(state), () => process.exit(0));
}

/**
 * Holt von staging die Geschichte seit dem Start und von main die Spitze, auch in einem flachen Klon. Erst nur Commits und
 * Ordnerlisten, dann gezielt die gebrauchten Code-Dateien: mit allen Bildern und Tönen wären es rund 60 MB je Tag.
 */
export function fetchHistory(git, since, known, remotes = ['origin', PUBLIC_REPO]) {
  const shallow = git(['rev-parse', '--is-shallow-repository']).toString().trim() === 'true';
  let error;
  for (const remote of remotes) {
    try {
      const get = (...a) => git(['fetch', '--no-tags', '--quiet', ...(shallow ? ['--filter=blob:none', ...a.slice(1)] : []), remote, a[0]]);
      get('+refs/heads/staging:refs/regelwerk/staging', `--shallow-since=${since}`);
      get('+refs/heads/main:refs/regelwerk/main', '--depth=1');
      if (shallow) fetchCode(git, remote, [...git(['rev-list', `${known}..HEAD`]).toString().split('\n').filter(Boolean), 'refs/regelwerk/main']);
      return;
    } catch (e) { error = e; }
  }
  throw error;
}
/** Lädt alle Code-Dateien dieser Commits in einem Zug (einzeln nachgeladen dauerte jede eine Anfrage). */
function fetchCode(git, remote, commits) {
  const oids = (c) => git(['ls-tree', '-r', c, 'public', 'src/game-room.ts']).toString().split('\n').map((l) => l.match(/^\d+ blob (\w+)\t(?:src\/game-room\.ts|public\/.+\.(?:js|html))$/)?.[1]).filter(Boolean);
  const have = new Set(oids('HEAD')), want = new Set(commits.flatMap(oids).filter((o) => !have.has(o)));
  if (want.size) git(['-c', 'fetch.negotiationAlgorithm=noop', 'fetch', '--no-tags', '--quiet', '--no-write-fetch-head', '--filter=blob:none', '--stdin', remote], { input: [...want].join('\n') + '\n' });
}

/**
 * Die Stände, die staging der Reihe nach hatte. "Nur erster Vorgänger" reicht nicht: nach "git merge origin/staging"
 * ist der erste Vorgänger der lokale Zweig. Darum wird bei einem Merge dem Vorgänger mit der höheren VERSION gefolgt
 * (bei Gleichstand dem ersten). commits: [{id, parents, v}] aus known..tip.
 */
export function mainline(commits, tip) {
  const by = new Map(commits.map((c) => [c.id, c])), out = [];
  for (let c = by.get(tip); c;) {
    out.push(c.id);
    c = c.parents.map((p) => by.get(p)).filter(Boolean).reduce((best, p) => (!best || p.v > best.v ? p : best), null);
  }
  return out.reverse();
}
function chain(git, known, tip) {
  const list = git(['log', '--format=%H %P', `${known}..${tip}`]).toString().split('\n').filter(Boolean).map((l) => l.split(' '));
  if (!list.length) return [];
  const out = git(['cat-file', '--batch'], { input: list.map(([c]) => `${c}:src/game-room.ts`).join('\n') + '\n' });
  let i = 0;
  const commits = list.map(([id, ...parents]) => {
    const nl = out.indexOf(10, i), head = out.subarray(i, nl).toString().split(' ');
    i = nl + 1;
    if (head.at(-1) === 'missing') return { id, parents, v: 0 };
    const size = Number(head[2]), v = Number(out.subarray(i, i + size).toString().match(/const VERSION\s*=\s*(\d+)/)?.[1]) || 0;
    i += size + 1;
    return { id, parents, v };
  });
  return mainline(commits, git(['rev-parse', tip]).toString().trim());
}

/** Ergänzt den Startstand um alles danach. Zuerst der Endstand jeder Version (neueste vorn), dann die Zwischenstände, solange Zeit ist. */
export async function collect(git, data, tip, { budget = BUDGET_MS, read = readCommit } = {}) {
  const began = Date.now();
  const commits = chain(git, data.done, tip);
  // Gelesen wird nur, wenn sich seit dem vorigen Stand eine Spieldatei unter public/ geändert hat.
  const changed = (a, b) => git(['diff', '--name-only', a, b, '--', 'public']).toString().split('\n').some((f) => /^public\/(?!regelwerk).*\.(js|html)$/.test(f));
  const todo = commits.map((c, i) => ({ c, read: changed(i ? commits[i - 1] : data.done, c) }));
  const states = new Map(), infos = new Map(commits.map((c) => [c, info(git, c)]));
  // Endstand einer Version: der letzte gelesene Commit mit dieser Nummer. Nur sein Fehlen ist eine Lücke im Verlauf.
  const reads = todo.filter((t) => t.read);
  const isEnd = new Set(reads.filter((t, i) => infos.get(reads[i + 1]?.c)?.v !== infos.get(t.c).v));
  const queue = [...reads.filter((t) => isEnd.has(t)).reverse(), ...reads.filter((t) => !isEnd.has(t)).reverse()];
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
    while (queue.length && Date.now() - began < budget) { const t = queue.shift(); states.set(t.c, await read(git, t.c)); }
  }));
  let left = 0;
  for (const t of todo) {
    if (t.read && !states.has(t.c)) { if (isEnd.has(t)) left++; continue; }
    append(data, infos.get(t.c), t.read ? states.get(t.c) : null);
  }
  if (left) data.notes = [`${left} Zwischenstände fehlen einzeln (Zeitgrenze beim Bauen); ihre Änderungen stecken in der jeweils nächsten Version.`];
  data.done = git(['rev-parse', tip]).toString().trim();
  data.staging = info(git, data.done);
  return { commits: commits.length, left };
}
async function setLive(git, data, ref) {
  const live = info(git, ref), state = await readCommit(git, live.c);
  for (const [k, n] of Object.entries(state.names)) data.names[k] ??= n;
  data.live = { ...live, equal: false, full: state.flat, st: state.status };
}
const write = (file, data) => writeFileSync(file, JSON.stringify(data));

export async function main(argv, env, root = path.resolve(path.dirname(SELF), '..')) {
  const git = makeGit(root);
  if (argv[0] === '--neuer-start') {
    const data = { reader: READER, stands: [], names: {} };
    const start = git(['rev-parse', argv[1]]).toString().trim();
    append(data, info(git, start), await readCommit(git, start));
    data.done = start;
    await collect(git, data, 'HEAD', { budget: 600_000 });
    await setLive(git, data, 'origin/main');
    data.built = new Date().toISOString();
    write(path.join(root, START_FILE), data);
    return `Startstand: ${data.stands.length} Stände bis V${data.staging.v}, Live V${data.live.v}`;
  }
  if (!shouldRun(env)) return 'übersprungen (nicht der staging-Build von Cloudflare)';
  const data = JSON.parse(readFileSync(path.join(root, START_FILE), 'utf8'));
  if (data.reader !== READER) throw new Error('Startstand passt nicht zum Ausleseweg: mit --neuer-start neu erzeugen');
  const since = new Date(new Date(data.staging.d) - 864e5).toISOString();
  fetchHistory(git, since, data.done);
  // Gelesen wird bis zum gebauten Commit (HEAD), nicht darüber hinaus.
  const done = await collect(git, data, 'HEAD');
  await setLive(git, data, 'refs/regelwerk/main');
  data.built = new Date().toISOString();
  data.fromBuild = true;
  write(path.join(root, OUT_FILE), data);
  return `${done.commits} Commits seit dem Startstand, ${done.left} ausgelassen, bis V${data.staging.v}, Live V${data.live.v}`;
}

/** Einstieg für wrangler und die Kommandozeile: endet immer mit 0, spätestens nach der harten Zeitgrenze. */
export async function cli(argv = [], env = process.env, root) {
  const began = Date.now();
  const give = setTimeout(() => { console.warn('[regelwerk] Zeitgrenze, Verlauf nicht geschrieben'); process.exit(0); }, argv[0] === '--neuer-start' ? 900_000 : 75_000);
  try { console.log(`[regelwerk] ${await main(argv, env, root)} (${((Date.now() - began) / 1000).toFixed(1)} s)`); }
  catch (e) { console.warn('[regelwerk] Verlauf nicht geschrieben:', String(e.message ?? e).split('\n')[0]); }
  clearTimeout(give);
  process.exitCode = 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) await (process.argv[2] === '--lesen' ? lesen(process.argv[3]) : cli(process.argv.slice(2)));
