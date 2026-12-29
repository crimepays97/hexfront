// finale-pick.js - picks the closing scene of a match (finale-scenes.js builds them); no three.js here, so that a test can load it.
/** A closing scene lasts at most this many seconds, from the wipe to the end of the title (rule of Bene, 29.12.2026); test/finale-scenes.test.ts checks every scene. */
export const FINALE_MAX = 15;
export const PRE = 0.7; // seconds of the wipe into the analysis look before the scene begins
/** When the title comes in, seconds after the start; it then stands OUTRO.hold seconds (music.js), then the statistics follow. */
export const titleAt = (S) => PRE + S.fade1 - 0.2;
/** What a scene may show of the match that was just played: curve = the combat strength [own side, enemy] over the match (b.series, as on the statistics page), colors of the two. game.js fills it. */
export const MATCH = { curve: null, colors: null };
export const KINDS = ['generals', 'alien', 'baby', 'lab', 'gamer'];
/** The scene of this match. last: the one before (or null), rnd: 0..1, search: the address line. */
export function pickFinale(last, rnd = Math.random(), search = '') {
  const want = /[?&]finale=(\w+)/.exec(search)?.[1]; if (KINDS.includes(want)) return want;
  const l = KINDS.filter((k) => k !== last); return l[Math.min(l.length - 1, Math.floor(rnd * l.length))];
}
