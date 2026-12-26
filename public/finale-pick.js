// finale-pick.js - picks the closing scene of a match (finale-scenes.js builds them); no three.js here, so that a test can load it.
export const KINDS = ['generals', 'alien', 'baby'];
/** The scene of this match. last: the one before (or null), rnd: 0..1, search: the address line. */
export function pickFinale(last, rnd = Math.random(), search = '') {
  const want = /[?&]finale=(\w+)/.exec(search)?.[1]; if (KINDS.includes(want)) return want;
  const l = KINDS.filter((k) => k !== last); return l[Math.min(l.length - 1, Math.floor(rnd * l.length))];
}
