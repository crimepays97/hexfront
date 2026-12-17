// tunnel.js - the Rebels' tunnel (docs/packages/tunnel.md): geometry and prices, shared by the rules (sim.js, rt.js) and the picture.
// One emplacement with two ends: the entrance `tun` (the card, counts to the limits) and the camouflaged exit `tux`. Nobody can shoot either; only tearing it down removes it.
export const TUN = {
  maxLen: 2000, // the tunnel may be this long at most
  minLen: 200, // ... and this long at least
  per100: 5000, // price for every 100 of length, started 100s count in full
  dig: 50, // length one digger digs per second
  enter: 150, // own infantry this close to a finished entrance goes in
  ahead: 120, // ... if the exit is at least this much further towards the enemy than the entrance
  lead: 500, // a digger this close (the Hoodlum's range) to an unfinished entrance starts to dig
};
/** Length of a tunnel from the entrance (x, y) to the exit (x2, y2). */
export const tunLen = (x, y, x2, y2) => Math.hypot(x2 - x, y2 - y);
/** What a tunnel of this length costs. */
export const tunPrice = (len) => Math.ceil(len / 100) * TUN.per100;
