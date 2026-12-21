// rank.js - Rangpunkte (Elo mit fallendem K), reine Rechnung ohne DOM. Paket docs/packages/ranking-system.md.
// Server (stats.ts) und Tests benutzen dieselbe Datei.
export const RANK = {
  start: 1000,       // Startwert
  floor: 100,        // Anzeige nie unter 100 (Ben 22.12.2026); die Rechnung laeuft unveraendert weiter, Elo bleibt nullsummig
  placement: 5,      // so viele Ranked-Spiele, bevor ein Spieler in der Rangliste steht (Ben 18.12.2026)
  kMin: 16,          // Boden von K
  kExtra: 48,        // zusaetzlicher K am Anfang (K(0) = 64)
  kDecay: 20,        // Spiele, nach denen der Zusatz auf 1/e faellt
  idleMs: 60 * 86_400_000, // Pause, nach der K wieder steigt (Spielzahl wird halbiert), kein Punktabzug
  pairMax: Infinity, // kein Tageslimit je Paar mehr (Ben 19.12.2026: die Spielerbasis ist noch zu klein; vorher 3 je Paar und 24 h); jedes weitere Spiel zaehlt nur halb so viel wie das vorige (pairWeight)
  pairMs: 86_400_000,
  window0: 100,      // Suchfenster der Gegnersuche, Punkte
  windowStep: 50,    // wachsen alle windowEvery ms um diesen Wert
  windowEvery: 10_000,
  windowAny: 60_000, // danach jeder Gegner
};

/** K fuer einen Spieler mit n bisherigen Ranked-Spielen; nach langer Pause (idleMs) zaehlt nur die halbe Spielzahl. */
export function kFor(n, idleMs = 0) {
  const eff = idleMs > RANK.idleMs ? Math.floor(n / 2) : n;
  return RANK.kMin + RANK.kExtra * Math.exp(-eff / RANK.kDecay);
}

/** Gewinnerwartung von a gegen b (Elo-Skala, 400 Punkte = 10:1). */
export const expected = (ra, rb) => 1 / (1 + 10 ** ((rb - ra) / 400));

/**
 * Ein Spiel. a und b: { r, n, idle } (Rating, Ranked-Spiele bisher, Pause in ms), aWon: ob a gewonnen hat,
 * w: Gewicht 0..1 (Wiederholung gegen denselben Gegner, 0.5^k). Liefert die Aenderungen; Summe ist 0 nur,
 * wenn beide dasselbe K haben (Elo mit zwei K ist nicht streng nullsummig, wie bei FIDE).
 */
export function duel(a, b, aWon, w = 1) {
  const ea = expected(a.r, b.r);
  const sa = aWon ? 1 : 0;
  return { da: kFor(a.n, a.idle) * (sa - ea) * w, db: kFor(b.n, b.idle) * ((1 - sa) - (1 - ea)) * w };
}

/** Suchfenster in Punkten nach waited ms Wartezeit (Infinity nach windowAny). */
export function windowFor(waited) {
  if (waited >= RANK.windowAny) return Infinity;
  return RANK.window0 + RANK.windowStep * Math.floor(Math.max(0, waited) / RANK.windowEvery);
}

/** Gewicht eines Ranked-Spiels, wenn dasselbe Paar in den letzten 24 h schon k gewertete Spiele hatte; null = zaehlt nicht mehr als Ranked. */
export const pairWeight = (k) => (k >= RANK.pairMax ? null : 0.5 ** k);

/**
 * Ein gewertetes Spiel aus Sicht beider Spieler. sa, sb: { r, n, last } (last = Zeit des letzten Ranked-Spiels oder 0),
 * kPair: wie viele gewertete Spiele dieses Paar in den letzten 24 h schon hatte. Liefert { ranked, da, db }.
 * ranked = false nur, wenn pairMax endlich ist und erreicht wurde (heute Infinity: jedes Spiel zaehlt, mit halbem Gewicht je Wiederholung).
 */
export function rankStep(sa, sb, aWon, kPair, now) {
  const w = pairWeight(kPair);
  if (w === null) return { ranked: false, da: 0, db: 0 };
  const idle = (s) => (s.last ? now - s.last : 0);
  const { da, db } = duel({ r: sa.r, n: sa.n, idle: idle(sa) }, { r: sb.r, n: sb.n, idle: idle(sb) }, aWon, w);
  return { ranked: true, da, db };
}

/**
 * Rechnet eine Liste von Spielen in zeitlicher Reihenfolge neu durch (Nachrechnen der bisherigen Spiele, Rueckrechnen nach einer Sperre).
 * games: [{ id, ts, a, b, aWon }] (a und b sind Konten), banned: Menge gesperrter Konten (ihre Spiele zaehlen nicht).
 * Liefert { players: Map(uid -> { r, n, last }), results: [{ id, ranked, da, db, ra, rb }] }; ra/rb = Rating danach.
 */
export function replay(games, banned = new Set()) {
  const players = new Map();
  const get = (u) => { let p = players.get(u); if (!p) { p = { r: RANK.start, n: 0, last: 0 }; players.set(u, p); } return p; };
  const pairs = new Map(); // "a|b" -> Zeiten der gewerteten Spiele
  const results = [];
  for (const g of [...games].sort((x, y) => x.ts - y.ts || (x.id < y.id ? -1 : 1))) {
    if (!g.a || !g.b || g.a === g.b || banned.has(g.a) || banned.has(g.b)) { results.push({ id: g.id, ranked: false, da: 0, db: 0, ra: null, rb: null }); continue; }
    const a = get(g.a), b = get(g.b), key = g.a < g.b ? g.a + "|" + g.b : g.b + "|" + g.a;
    const times = (pairs.get(key) ?? []).filter((t) => g.ts - t < RANK.pairMs);
    const s = rankStep(a, b, g.aWon, times.length, g.ts);
    if (s.ranked) { a.r += s.da; b.r += s.db; a.n++; b.n++; a.last = b.last = g.ts; times.push(g.ts); }
    pairs.set(key, times);
    results.push({ id: g.id, ranked: s.ranked, da: s.da, db: s.db, ra: a.r, rb: b.r });
  }
  return { players, results };
}

/** Angezeigte Punkte: nie unter RANK.floor. Gespeicherte Werte und Sortierung bleiben unveraendert. */
export const shownRating = (r) => Math.max(RANK.floor, Math.round(r));
