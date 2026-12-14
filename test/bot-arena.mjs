// Bot arena: two bots play whole real-time matches against each other without a browser (fixed seeds, both seats).
// Usage: node test/bot-arena.mjs <botA> <botB> [games=6] [maxMinutes=12]     bot = easy | medium | hard | old (test/bots/bot-v0.mjs)
// Prints how many games each bot won. Experiments: BOT_TUNE='{"hard":{"hire":2,"base":{"ak":6}}}' changes the knobs of a level for this run.
import { duel } from "./bot-match.mjs";
import { BOT_TUNE } from "../public/rt-bot.js";

const [nameA = "hard", nameB = "medium", games = "6", maxMin = "12"] = process.argv.slice(2);
for (const [lv, o] of Object.entries(JSON.parse(process.env.BOT_TUNE || "{}"))) for (const [k, v] of Object.entries(o)) BOT_TUNE[lv][k] = v && typeof v === "object" ? { ...BOT_TUNE[lv][k], ...v } : v;
const spec = (n) => (n === "old" ? { old: true } : { tune: BOT_TUNE[n] });
const r = duel(spec(nameA), spec(nameB), +games, 1000, +maxMin);
console.log(`${nameA} ${r.w} : ${r.l} ${nameB}  (draws ${r.d}, decided at the time limit ${r.lim}, mean ${(r.secs / r.games).toFixed(0)} s)`);
