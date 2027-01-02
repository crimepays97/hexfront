// playtest.ts - the notebook for the playtests of Bene and Ben (Bene 1.1.2027): notes and match sheets written in the game (public/playtest.js).
// TEST SYSTEM ONLY, for good: the live server answers 404 for the route and for the file (index.ts). Pure functions here, the table is in stats.ts.
export const PT_MAX = 5000, PT_BYTES = 8000;
/** So long the answers of the other one stay covered while the own sheet of the same match is missing (everybody fills it in alone first). */
export const PT_COVER = 24 * 3600 * 1000;
const TAGS = ["fehler", "unklar", "balance", "idee"];
const TEXTS = ["plan", "lead", "strong", "weak", "dull", "unclear"];

export type PtRow = { id: number; ts: number; uid: string; who: string; kind: string; match: string; ver: number; data: string; done: number };
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const int = (v: unknown, max: number) => (typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : null);

/** What the browser sent, cut down to the known fields; null when it is none of the three kinds. */
export function ptClean(body: unknown): { kind: "note" | "sheet" | "match"; match: string; data: Record<string, unknown> } | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>, c = (b.ctx && typeof b.ctx === "object" ? b.ctx : {}) as Record<string, unknown>;
  const match = str(c.match, 80), facs = Array.isArray(c.facs) ? c.facs.slice(0, 2).map((f) => str(f, 20)) : [];
  const ctx = { mode: str(c.mode, 30), map: str(c.map, 60), facs, seat: int(c.seat, 3), tick: int(c.tick, 1e7), secs: int(c.secs, 1e6), duo: c.duo === true, names: Array.isArray(c.names) ? c.names.slice(0, 4).map((n) => str(n, 40)) : [], winner: int(c.winner, 3) };
  if (b.kind === "match") return match ? { kind: "match", match, data: ctx } : null; // written by itself at the end of every match
  if (b.kind === "note") {
    const text = str(b.text, 1500);
    return text && TAGS.includes(b.tag as string) ? { kind: "note", match, data: { ...ctx, tag: b.tag, text, auto: b.auto === true } } : null;
  }
  if (b.kind !== "sheet" || !match) return null;
  const a = (b.answers && typeof b.answers === "object" ? b.answers : {}) as Record<string, unknown>, fun = int(a.fun, 5);
  if (!fun) return null;
  return { kind: "sheet", match, data: { ...ctx, ...Object.fromEntries(TEXTS.map((k) => [k, str(a[k], 600)])), fun, again: a.again === true } };
}

/** The list for one of the two: a sheet of the other one comes without its answers until the own one for that match is there. */
export function ptView(rows: PtRow[], uid: string, now: number) {
  const mine = new Set(rows.filter((r) => r.kind === "sheet" && r.uid === uid).map((r) => r.match));
  return rows.map((r) => {
    const d = JSON.parse(r.data) as Record<string, unknown>, own = r.uid === uid;
    const covered = r.kind === "sheet" && !own && d.duo === true && !mine.has(r.match) && now - r.ts < PT_COVER;
    if (covered) for (const k of [...TEXTS, "fun", "again"]) delete d[k];
    return { id: r.id, ts: r.ts, who: r.who, own, kind: r.kind, match: r.match, ver: r.ver, done: !!r.done, covered, ...d };
  });
}
