// ko.js - win by K.O. in the new "Classic" (Bene 27.12.2026): a side that holds every house of the map for KO.secs seconds without a break, the enemy not a single one, wins at once.
// The winner gets KO.bonus points of combat strength in the assessment after the match (strength() in rt.js). b.ko = { team, at: tick it began } while the clock runs; a new object each time (rtPreview copies shallowly).
export const KO = { secs: 90, bonus: 1000 };
const HZ = 60;
/** Runs in every tick after the houses; true when the match is over by it. */
export function koStep(b, ev) {
  const h = b.hz, n = h?.ids.length ?? 0; if (!b.alt || b.op || b.sand || !n) return false;
  const team = h.n[0] === n ? 0 : h.n[1] === n ? 1 : -1;
  if (team < 0) { if (b.ko) b.ko = null; return false; }
  if (b.ko?.team !== team) { b.ko = { team, at: b.tick }; return false; }
  if (b.tick - b.ko.at <= KO.secs * HZ) return false;
  b.winner = team; b.over = true; b.koWin = team; ev.push({ k: 'win', team, ko: true }); return true;
}
/** Seconds left until the K.O. and whose it is, or null. */
export const koLeft = (b) => (b?.ko && !b.over ? { team: b.ko.team, secs: Math.max(0, Math.ceil(KO.secs - (b.tick - b.ko.at) / HZ)) } : null);
/** Points of combat strength for the win by K.O. */
export const koBonus = (b, team) => (b.koWin === team && b.winner === team ? KO.bonus : 0);
