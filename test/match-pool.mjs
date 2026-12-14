// Runs many matches in parallel on worker threads (all cores but one). jobs: [{ s0, s1, seed, maxMin }] -> results in the same order.
import { Worker } from "node:worker_threads";
import { cpus } from "node:os";

export async function runMatches(jobs, onProgress) {
  const n = Math.max(2, cpus().length - 1);
  const workers = Array.from({ length: Math.min(n, jobs.length) }, () => new Worker(new URL("./bot-train-worker.mjs", import.meta.url)));
  const out = new Array(jobs.length);
  let next = 0, done = 0;
  await new Promise((resolve) => {
    const feed = (w) => { if (next < jobs.length) { const id = next++; w.postMessage({ ...jobs[id], id }); } };
    for (const w of workers) {
      w.on("message", (m) => { out[m.id] = m.r; done++; if (onProgress) onProgress(done, jobs.length); if (done === jobs.length) resolve(); else feed(w); });
      feed(w);
    }
  });
  for (const w of workers) w.terminate();
  return out;
}

/** Score of the first bot in a result (1 win, 0.5 draw, 0 loss) given which seat it played. */
export const scoreOf = (r, swap) => (r.win === null ? 0.5 : (r.win === 0) === !swap ? 1 : 0);
