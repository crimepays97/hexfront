// Prueft vor einem Push auf staging, ob in letzter Zeit mehrfach zum selben Thema gepusht wurde.
// Aufruf (vor der Push-Frage): git fetch origin && node tools/staging-hint.mjs
// Ausgabe: nichts, wenn alles ok; sonst ein SYSTEMHINWEIS, den die KI woertlich im Chat an den Menschen weitergibt.
import { execFileSync } from 'node:child_process';

export const WINDOW_H = 3;   // Zeitfenster in Stunden
export const MIN_PUSHES = 3; // so viele Staging-Commits zum selben Thema schlagen an (der geplante Push zaehlt mit)

const IGNORE = /^(src\/game-room\.ts|public\/changelog\.json|public\/changes\.json|docs\/|test\/|CLAUDE\.md|package(-lock)?\.json)/;
/** Thema einer Datei: gleiche Datei oder gleiche Familie (mastodon-sfx.js und uzi-sfx.js -> "sfx"). */
export function topicOf(file) {
  const base = file.split('/').pop().replace(/\.[a-z0-9]+$/i, '');
  const fam = base.includes('-') ? base.split('-').pop() : base;
  return { file, fam };
}
/** commits: [{ files: string[] }] (neueste zuerst, ohne Merges). Gibt Hinweistext oder '' zurueck. */
export function hint(commits, planned = 1) {
  const byFile = new Map(), byFam = new Map();
  const add = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const c of commits) {
    const files = c.files.filter((f) => !IGNORE.test(f));
    for (const f of new Set(files)) add(byFile, f);
    for (const fam of new Set(files.map((f) => topicOf(f).fam))) add(byFam, fam);
  }
  const top = [...byFile.entries(), ...byFam.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!top || top[1] + planned < MIN_PUSHES) return '';
  const [what, n] = top;
  return `SYSTEMHINWEIS (Staging-Regel): In den letzten ${WINDOW_H} Stunden gab es schon ${n} Commits auf staging zum selben Thema ("${what}"); dieser waere der ${n + planned}. ` +
    'Bitte erst lokal weiter testen und verfeinern (npx wrangler dev --port 8851 --var STAGING:1) und die Aenderungen als EINEN fertigeren Push ausliefern. ' +
    'Das spart Server-Kapazitaet (jeder Push loest einen Cloudflare-Build aus) und haelt die Neuigkeiten-Liste kurz.';
}
if (process.argv[1] && process.argv[1].endsWith('staging-hint.mjs')) {
  const out = execFileSync('git', ['log', 'origin/staging', `--since=${WINDOW_H} hours ago`, '--no-merges', '--name-only', '--format=@@%h'], { encoding: 'utf8' });
  const commits = out.split('@@').slice(1).map((b) => ({ files: b.split('\n').slice(1).map((s) => s.trim()).filter(Boolean) }));
  const t = hint(commits);
  if (t) console.log(t);
}
