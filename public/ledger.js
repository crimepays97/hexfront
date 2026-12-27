// ledger.js - books money that is no income per second and no oil sale, so that "earned" and "spent" of a match are right (Bene 27.12.2026). Pure, shared by browsers, server and tests.
/** Pays `n` into the account and counts it: key "chipSales" (sold microchips) or "extra" (crates, situation cards). A new stats object: orders run on a shallow copy (rtPreview). */
export function payIn(b, team, n, key = 'extra') {
  b.money[team] += n;
  if (b.st) b.st = { ...b.st, [key]: b.money.map((_, i) => (b.st[key]?.[i] ?? 0) + (i === team ? n : 0)) };
}
/** All money a player has received so far, without the start money. Refunds are no income, they lower what was spent. */
export const earnedOf = (b, team) => ['income', 'oilSales', 'chipSales', 'extra', 'given'].reduce((a, k) => a + (b.st[k]?.[team] ?? 0), 0);
export const spentOf = (b, team, start) => Math.max(0, start + earnedOf(b, team) - b.money[team]);
