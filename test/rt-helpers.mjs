// Shared helper of the rt-*.mjs server scripts. Since V516 the shared loading screen comes BEFORE the faction pick: the room is in phase "pick" with
// `loading: true` and ignores `faction` until both seats reported `loaded` (or LOAD_MAX_MS passed). Call this after the room reached "pick".
// `first` is any client that sees the state; the others only send. Waits until the loading flag is off (the 30 s of the pick run from then on).
export async function passLoading(first, ...others) {
  await first.until(() => first.last?.ph === "pick");
  for (const c of [first, ...others]) c.send({ type: "loaded" });
  await first.until(() => first.last.loading === false);
}

// After both factions were sent: the tactics screen (15 s) ends as soon as both chose two strikes. Waits for it and answers it, if it comes.
export async function passTactics(a, ...others) {
  await a.until(() => a.last.ph === "tac" || a.last.ph === "play");
  if (a.last.ph === "tac") for (const c of [a, ...others]) c.send({ type: "tactics", keys: ["strike", "emp"] });
}

// "Tauziehen": the two seats send their ready click and their loading screen; the match starts without a faction pick.
export async function startTug(a, b) {
  a.send({ type: "ready" }); b.send({ type: "ready" });
  await passLoading(a, b);
  await a.until(() => a.last.ph === "play");
  await b.until(() => b.last.ph === "play");
}
