// balance-tug.js - what a finished (or left) match of "Tauziehen" tells the server, for the balance numbers (docs/packages/auswertung-balance.md).
// The match runs only in the browser, so this is the only source. Only the orders of the player; no name, no account.

/** The report of one match; null when nothing happened yet. `orders` is the log of the match, `ticks` how long it ran. */
export function tugReport({ level, loadout, orders, ticks, over, winner, gaveUp }) {
  if (ticks < 300) return null;
  const units = {}, build = {};
  let trench = 0, rank = 1, keep = 0;
  const lv = {};
  for (const { tick, team, a } of orders) {
    if (team !== 0 || !a || tick > ticks) continue;
    const add = (k, n) => { const u = (units[k] ??= [0, tick]); u[0] = Math.max(0, Math.min(500, u[0] + n)); };
    if (a.type === 'queue') add(a.key, a.d * (a.n > 1 ? a.n : 1));
    else if (a.type === 'fort') add(a.key, 1);
    else if (a.type === 'worker' || a.type === 'workerup') build[a.type] ??= tick;
    else if (a.type === 'tierup' && rank < 4) build[`tier${++rank}`] ??= tick;
    else if (a.type === 'ignite') trench++;
    else if (a.type === 'lvl') { const n = (lv[a.key] = (lv[a.key] ?? 1) + 1); if (n <= 3) build[`lvl${n}`] ??= tick; } // the first card brought to stage 2 / 3
    else if (a.type === 'keep' && keep < 4) { build[`keep${++keep}`] ??= tick; if (a.dir) build[a.dir] ??= tick; } // the fortifications: each stage and the chosen direction
    else if (a.type === 'breaker') add('brk', 1);
  }
  for (const [k, u] of Object.entries(units)) if (!u[0]) delete units[k]; // ordered and taken back again
  const result = over ? (winner === 0 ? 'win' : winner === 1 ? 'loss' : 'draw') : gaveUp ? 'loss' : 'left'; // giving up is a lost match
  return { level, loadout, result, ...(gaveUp && !over ? { gaveUp: true } : {}), ticks, units, build, trench };
}

/** Sends it; a failure is of no concern to the player. `keepalive`: also while the tab closes. */
export function sendTugReport(report) {
  if (!report || typeof fetch !== 'function') return;
  fetch('/api/tug-report', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(report) }).catch(() => {});
}
