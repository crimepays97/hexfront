// tunnel.js - the Rebels' tunnel (docs/packages/tunnel.md): geometry and prices, shared by the rules (sim.js, rt.js) and the picture.
// One emplacement with two ends: the entrance `tun` (the card, counts to the limits) and the camouflaged exit `tux`. Nobody can shoot either; only tearing it down removes it.
export const TUN = {
  maxLen: 3000, // the tunnel may be this long at most
  minLen: 200, // ... and this long at least
  per100: 5000, // price for every 100 of length, started 100s count in full
  speed: 2, // in the finished tunnel the base speed of a man is 100 % higher, and the marching bonus (MARCH_ADD) comes on top: the bonuses add up; on the surface it is as usual again
  dig: 50, // length one digger digs per second
  pull: 500, // the entrance draws own diggers (unfinished) and own infantry (finished) from this far: they walk to it
  touch: 45, // ... and go in (dig / walk through) when they stand this close
  ahead: 120, // ... if the exit is at least this much further towards the enemy than the entrance
};
/** Length of a tunnel from the entrance (x, y) to the exit (x2, y2). */
export const tunLen = (x, y, x2, y2) => Math.hypot(x2 - x, y2 - y);
/** What a tunnel of this length costs. */
export const tunPrice = (len) => Math.ceil(len / 100) * TUN.per100;
