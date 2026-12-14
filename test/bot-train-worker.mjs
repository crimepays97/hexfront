// Worker of the bot training: plays the matches it is sent.
import { parentPort } from "node:worker_threads";
import { playMatch } from "./bot-match.mjs";
parentPort.on("message", (job) => {
  const r = playMatch(job.s0, job.s1, job.seed, job.maxMin);
  parentPort.postMessage({ id: job.id, r });
});
