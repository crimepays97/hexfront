// PreToolUse-Hook: stoppt "git push" nach staging, wenn tools/push-gate.mjs nicht frei gibt (Exit 2 = blockiert).
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let cmd = '', cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
try { const j = JSON.parse(readFileSync(0, 'utf8')); cmd = j.tool_input?.command || ''; cwd = j.cwd || cwd; } catch { process.exit(0); }
if (!/\bgit\b[^\n;&|]*\bpush\b/.test(cmd)) process.exit(0);
let branch = '';
try { branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd, encoding: 'utf8' }).trim(); } catch { /* kein Repo */ }
if (!/staging/.test(cmd) && branch !== 'staging') process.exit(0);
const r = spawnSync('node', ['tools/push-gate.mjs'], { cwd, encoding: 'utf8' });
if (r.status !== 0) { process.stderr.write(r.stderr || r.stdout || 'push-gate konnte nicht laufen'); process.exit(2); }
