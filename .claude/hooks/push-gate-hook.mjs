// PreToolUse-Hook: stoppt "git push" nach staging, wenn tools/push-gate.mjs nicht frei gibt (Exit 2 = blockiert).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

let cmd = '', cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
try { const j = JSON.parse(readFileSync(0, 'utf8')); cmd = j.tool_input?.command || ''; cwd = j.cwd || cwd; } catch { process.exit(0); }
// Commit-Texte und Umleitungen (2>&1) sind keine Push-Ziele.
const plain = cmd.replace(/(\s(?:-[a-z]*m|--message)[ =]?)("(?:\\.|[^"\\])*"|'[^']*')/g, '$1x').replace(/\d*>&\d+|\d*>>?\s*[^\s;&|]+/g, '');
const pushes = [...plain.matchAll(/\bgit\b[^\n;&|]*?\spush(?=\s|$|[;&|)])([^\n;&|)]*)/g)];
if (!pushes.length) process.exit(0);
let branch = '', top = '';
try {
  top = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8' }).trim();
  branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
} catch { process.exit(0); /* kein Repo */ }
if (/\bgit\b[^\n;&|]*?\s(checkout|switch)\s+staging\b/.test(plain)) branch = 'staging';
const toStaging = ([, rest]) => {
  const words = rest.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/["']/g, ''));
  if (words.some((w) => w === '--all' || w === '--mirror')) return true;
  const refs = words.filter((w) => !w.startsWith('-')).slice(1); // erstes Wort ist das Remote
  if (!refs.length) return branch === 'staging';
  return refs.some((ref) => {
    if (ref.includes('$')) return true; // Ziel unbekannt: lieber prüfen
    const dest = ref.replace(/^\+/, '').split(':').pop().replace(/^refs\/heads\//, '');
    return (dest === 'HEAD' ? branch : dest) === 'staging';
  });
};
if (!pushes.some(toStaging) || !existsSync(join(top, 'tools', 'push-gate.mjs'))) process.exit(0);
const r = spawnSync('node', ['tools/push-gate.mjs'], { cwd: top, encoding: 'utf8' });
if (r.status !== 0) { process.stderr.write(r.stderr || r.stdout || 'push-gate konnte nicht laufen'); process.exit(2); }
