// tug-sum.js - the check sum of a "Tauziehen" state (docs/packages/tauziehen-pvp.md, section 3): two browsers with the same orders must get the same number at the same tick.
// FNV-1a over the bytes: numbers as Float64 (little endian), object keys sorted, so the number does not depend on how the state was built (from tick 0 or from a copy).
/** rtAdvance notes a sum every SUM_TICKS ticks (10 s) in b.sums. */
export const SUM_TICKS = 600;
const buf = new DataView(new ArrayBuffer(8));

export function tugSum(b) {
  let h = 0x811c9dc5;
  const byte = (v) => { h = Math.imul(h ^ (v & 255), 0x01000193); };
  const num = (n) => {
    if (Number.isNaN(n)) n = NaN; // one bit pattern for every NaN
    buf.setFloat64(0, n, true);
    for (let i = 0; i < 8; i++) byte(buf.getUint8(i));
  };
  const add = (v) => {
    if (typeof v === 'number') { byte(1); num(v); }
    else if (typeof v === 'string') { byte(2); num(v.length); for (let i = 0; i < v.length; i++) { const c = v.charCodeAt(i); byte(c); byte(c >> 8); } }
    else if (typeof v === 'boolean') { byte(3); byte(v ? 1 : 0); }
    else if (v === null || v === undefined) byte(4);
    else if (Array.isArray(v)) { byte(5); num(v.length); for (const x of v) add(x); }
    else { byte(6); const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort(); num(keys.length); for (const k of keys) { add(k); add(v[k]); } }
  };
  add(b.tick);
  add(b.rng.get());
  add(b.money);
  add(b.tug);
  add(b.queue);
  add(b.nid);
  add(b.winner);
  num(b.units.length);
  for (const u of b.units) { add(u.id); add(u.hp); add(u.x); add(u.y); }
  return h >>> 0;
}

/** Notes the sum of this tick; after a rebuild the old one is overwritten. A new array every time (copies and previews share the old one). */
export function noteSum(b) {
  b.sums = [...(b.sums ?? []).filter((s) => s.tick < b.tick), { tick: b.tick, hash: tugSum(b) }];
}
