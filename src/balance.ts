// Adds up the balance records into the answer of GET /api/admin/balance (docs/packages/auswertung-balance.md). Pure code: no storage, no network.
// @ts-ignore plain JS module, shared with the browser and the tests
import { ALT_CARDS, fortCards, fortOpen, UNIT_CARDS, UNIT_FACTION, unitOpen } from "../public/rt-cards.js";
// @ts-ignore plain JS module
import { researchOpen } from "../public/research-tree.js";
// @ts-ignore plain JS module
import { STAR_KEYS } from "../public/research-star.js";
// @ts-ignore plain JS module
import { PLAYABLE_IDS } from "../public/factions.js";
// @ts-ignore plain JS module
import { isWall } from "../public/wall.js";
import { TUG_BUILD_KEYS, TUG_CARD_KEYS, TUG_FORT_KEYS } from "./balance-tug";
import { BUILDING_KEYS, buildingOpen, cleanLoadout, LOADOUT_CHOICES, PLACED_BUILDINGS, POWER_KEYS, RESEARCH_LIST, type BalanceRecord, type Kind, type Mode, type SeatRecord } from "./balance-record";

export const MIN_N = 50, UNUSED_BELOW = 0.05, LIMIT = 5000, MIN_DUR = 120;
const SKILL = { low: [-Infinity, 975], mid: [975, 1075], high: [1075, Infinity] } as const;
const KINDS: Kind[] = ["ranked", "normal", "link", "bot"];
/** Cards nobody can order: never listed as "nobody plays it". */
const NOT_BUYABLE = new Set(["bos"]);

export interface Filters {
  mode: Mode;
  verFrom: number | null; verTo: number | null;
  from: number | null; to: number | null;
  kind: Kind[];
  skill: "all" | "low" | "mid" | "high";
  minN: number;
  /** Also count matches that are too short or only claimed by the winner. */
  all: boolean;
}

/** The filters of a request; unknown or impossible values fall back to the default. */
export function filtersOf(q: URLSearchParams, now = Date.now()): Filters {
  const num = (k: string) => { const s = q.get(k), v = Number(s); return s !== null && s !== "" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null; };
  const ver = num("ver"), days = num("days"), skill = q.get("skill"), minN = num("minN");
  const kind = (q.get("kind") ?? "").split(",").filter((k): k is Kind => (KINDS as string[]).includes(k));
  return {
    mode: (["classic", "duo", "tug"] as const).find((m) => m === q.get("mode")) ?? "alt",
    verFrom: ver ?? num("verFrom"), verTo: ver ?? num("verTo"),
    from: days ? now - Math.min(3650, days) * 86_400_000 : num("from"), to: days ? null : num("to"),
    kind: q.get("mode") === "tug" ? ["bot"] /* there is nothing else */ : kind.length ? kind : ["ranked", "normal", "link"],
    skill: skill === "low" || skill === "mid" || skill === "high" ? skill : "all",
    minN: minN === null ? MIN_N : Math.max(10, Math.min(1000, minN)),
    all: q.get("all") === "1",
  };
}

/** 95 % Wilson interval of `wins` out of `n` (null for n = 0). */
export function wilson(wins: number, n: number): { rate: number | null; lo: number | null; hi: number | null } {
  if (!n) return { rate: null, lo: null, hi: null };
  const z = 1.959964, p = wins / n, z2 = z * z, mid = (p + z2 / (2 * n)) / (1 + z2 / n), half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  const r = (v: number) => Math.round(v * 1000) / 1000;
  return { rate: r(p), lo: r(Math.max(0, mid - half)), hi: r(Math.min(1, mid + half)) };
}

export type Verdict = "strong" | "weak" | "even" | "unclear" | "unused";
function judge(n: number, w: { lo: number | null; hi: number | null }, minN: number, base = 0.5): Verdict {
  if (n < minN) return "unclear";
  return w.lo! > base ? "strong" : w.hi! < base ? "weak" : "even";
}

const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

export interface Item {
  key: string; faction: string | null;
  eligible: number; used: number; useRate: number | null; both: number;
  n: number; wins: number; rate: number | null; lo: number | null; hi: number | null; enough: boolean;
  avgCount: number | null; medianSec: number | null; verdict: Verdict;
}

type Type = "unit" | "research" | "star" | "building" | "power" | "loadout";
type Has = [used: boolean, count: number | null, sec: number | null];

/** One kind of item (units, researches ...): who could use it, who did, and what became of the side that used it alone. */
function items(records: BalanceRecord[], minN: number, base: number, o: {
  keys: readonly string[]; table: (s: SeatRecord) => object | null; get: (s: SeatRecord, key: string) => Has; open: (s: SeatRecord, key: string) => boolean; faction: (key: string) => string | null;
}): Item[] {
  const out: Item[] = [];
  for (const key of o.keys) { // only the keys the game knows: whatever else a record holds is ignored
    let eligible = 0, used = 0, both = 0, n = 0, wins = 0, count = 0, counted = 0;
    const secs: number[] = [];
    for (const r of records) {
      const has = r.seats.map((s) => (o.table(s) ? o.get(s, key) : null));
      for (let i = 0; i < has.length; i++) {
        const h = has[i];
        if (!h || !(h[0] || o.open(r.seats[i], key))) continue;
        eligible++;
        if (!h[0]) continue;
        used++;
        if (h[1] !== null) { count += h[1]; counted++; }
        if (h[2] !== null) secs.push(h[2]);
      }
      // only one seat (against the computer): the result of the player who used it
      if (has.length === 1) { if (has[0]?.[0]) { n++; if (r.winner === 0) wins++; } continue; }
      // by side (seat i % 2); in two against two a side used it when one of the partners did
      const known = [0, 1].map((t) => has.some((h, i) => i % 2 === t && h)), did = [0, 1].map((t) => has.some((h, i) => i % 2 === t && h?.[0]));
      if (did[0] && did[1]) both++;
      else if (known[0] && known[1] && (did[0] || did[1])) { n++; if (r.winner === (did[0] ? 0 : 1)) wins++; } // used by exactly one side
    }
    if (!eligible) continue;
    const useRate = Math.round((used / eligible) * 1000) / 1000, w = wilson(wins, n);
    const verdict: Verdict = eligible >= minN && useRate < UNUSED_BELOW && !NOT_BUYABLE.has(key) ? "unused" : judge(n, w, minN, base);
    out.push({ key, faction: o.faction(key), eligible, used, useRate, both, n, wins, ...w, enough: n >= minN, avgCount: counted ? Math.round((count / counted) * 10) / 10 : null, medianSec: median(secs), verdict });
  }
  return out.sort((a, b) => b.used - a.used || a.key.localeCompare(b.key));
}

const flag = (v: number | undefined): Has => [v !== undefined, null, v ?? null];

/** `records` are already filtered by mode, version and time (the database does that); kind and skill are applied here. */
export function aggregate(records: BalanceRecord[], f: Filters) {
  const mine = records.filter((r) => {
    if (!f.kind.includes(r.kind)) return false;
    if (f.skill === "all") return true;
    const pts = r.rating.filter((v): v is number => v !== null);
    if (!pts.length) return false;
    const avg = pts.reduce((a, b) => a + b, 0) / pts.length, [lo, hi] = SKILL[f.skill];
    return avg >= lo && avg < hi;
  });
  const excluded = { aborted: 0, unrated: 0, disputed: 0, short: 0, unconfirmed: 0 }, endings = { normal: 0, forfeit: 0 }, checked = { both: 0, single: 0, mismatch: 0 };
  const decided = mine.filter((r) => {
    if (r.end === "aborted" || r.end === "unrated" || r.end === "disputed") { excluded[r.end]++; return false; }
    if (!f.all && r.dur < MIN_DUR) { excluded.short++; return false; }
    if (!f.all && !r.confirmed) { excluded.unconfirmed++; return false; }
    endings[r.end]++;
    checked[r.checked === 1 ? "both" : r.checked === 0 ? "single" : "mismatch"]++;
    return r.winner !== null;
  });

  const factions = (PLAYABLE_IDS as string[]).map((key) => {
    let games = 0, mirrors = 0, n = 0, wins = 0, seats = 0;
    for (const r of decided) {
      seats += r.seats.filter((s) => s.fac).length;
      const of = [0, 1].map((t) => r.seats.filter((s, i) => i % 2 === t));
      for (const t of [0, 1]) {
        const mine = of[t].filter((s) => s.fac === key).length, theirs = of[1 - t].some((s) => s.fac === key);
        games += mine;
        if (!mine) continue;
        if (theirs) { if (t === 0) mirrors++; } // a match with it on both sides, once
        else if (of[1 - t].some((s) => s.fac)) { n++; if (r.winner === t) wins++; } // once per match, also when both partners play it
      }
    }
    const w = wilson(wins, n);
    return { key, games, pickRate: seats ? Math.round((games / seats) * 1000) / 1000 : null, mirrors, n, wins, ...w, enough: n >= f.minN, verdict: judge(n, w, f.minN) };
  });

  const matchups: ({ a: string; b: string; n: number; wins: number; enough: boolean } & ReturnType<typeof wilson>)[] = [];
  const ids = PLAYABLE_IDS as string[];
  for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
    let n = 0, wins = 0;
    for (const r of decided) {
      if (r.seats.length !== 2) continue; // faction against faction only one against one
      const a = r.seats[0].fac === ids[x] && r.seats[1].fac === ids[y] ? 0 : r.seats[1].fac === ids[x] && r.seats[0].fac === ids[y] ? 1 : -1;
      if (a >= 0) { n++; if (r.winner === a) wins++; }
    }
    if (n) matchups.push({ a: ids[x], b: ids[y], n, wins, ...wilson(wins, n), enough: n >= f.minN });
  }

  // "tug" is played against the computer: an item is strong or weak against the share of matches the players win anyway, not against one half
  const tug = f.mode === "tug", base = tug && decided.length ? Math.round((decided.filter((r) => r.winner === 0).length / decided.length) * 1000) / 1000 : 0.5;
  let star: (Item & { stages: number[] })[] = [];
  let units: Item[], research: Item[], buildings: Item[], powers: Item[], loadouts: Item[];
  if (tug) {
    const none = () => null, all = () => true;
    units = items(decided, f.minN, base, { keys: [...TUG_CARD_KEYS, ...TUG_FORT_KEYS], table: (s) => s.units, get: (s, k) => { const u = s.units![k]; return [!!u, u?.[0] ?? null, u?.[1] ?? null]; }, open: (s, k) => TUG_FORT_KEYS.includes(k) || !!s.loadout?.[k], faction: (k) => (UNIT_FACTION as Record<string, string>)[k] ?? null });
    research = [];
    buildings = items(decided, f.minN, base, { keys: TUG_BUILD_KEYS, table: (s) => s.build, get: (s, k) => flag(s.build![k]), open: all, faction: none });
    powers = items(decided, f.minN, base, { keys: ["trench"], table: (s) => s.powers, get: (s, k) => [!!s.powers![k], s.powers![k] ?? null, null], open: all, faction: none });
    loadouts = items(decided, f.minN, base, { keys: TUG_CARD_KEYS, table: (s) => s.loadout, get: (s, k) => [!!s.loadout![k], null, null], open: all, faction: (k) => (UNIT_FACTION as Record<string, string>)[k] ?? null });
  } else {
  const cards = [...UNIT_CARDS, ...fortCards(f.mode === "alt")].filter((k: string) => f.mode === "alt" || !ALT_CARDS.has(k)) as string[]; // "duo" has the rules of the old classic
  const unitFac = UNIT_FACTION as Record<string, string>;
  units = items(decided, f.minN, base, {
    keys: cards, table: (s) => s.units, get: (s, k) => { const u = s.units![k]; return [!!u, u?.[0] ?? null, u?.[1] ?? null]; },
    open: (s, k) => cards.includes(k) && !!s.fac && (UNIT_CARDS.includes(k) ? unitOpen(k, s.fac) : fortOpen(k, s.fac) && (!isWall(k) || !!s.placed)), faction: (k) => unitFac[k] ?? null,
  });
  research = items(decided, f.minN, base, { keys: RESEARCH_LIST, table: (s) => s.research, get: (s, k) => flag(s.research![k]), open: (s, k) => !!s.fac && researchOpen(k, s.fac), faction: () => null });
  // the research star: how often a strand was taken and how far (`stages` = seats that ended on stage 1, 2, 3; avgCount = the mean stage)
  star = items(decided, f.minN, base, { keys: STAR_KEYS, table: (s) => s.star ?? null, get: (s, k) => { const v = s.star![k]; return [!!v, v?.[0] ?? null, v?.[1] ?? null]; }, open: () => true, faction: () => null })
    .map((x) => ({ ...x, stages: [1, 2, 3].map((n) => decided.reduce((sum, r) => sum + r.seats.filter((s) => s.star?.[x.key]?.[0] === n).length, 0)) }));
  buildings = items(decided, f.minN, base, { keys: BUILDING_KEYS, table: (s) => s.build, get: (s, k) => flag(s.build![k]), open: (s, k) => !!s.fac && buildingOpen(k, s.fac) && (!PLACED_BUILDINGS.has(k) || !!s.placed), faction: () => null });
  powers = items(decided, f.minN, base, { keys: POWER_KEYS, table: (s) => s.powers, get: (s, k) => { const v = s.powers![k]; return [!!v, v ?? null, null]; }, open: (s, k) => !s.tactics || s.tactics.includes(k), faction: () => null });
  // loadouts: one row per "unit:choice"; a side could use it when it offered any choice for that unit
  const chosen = (s: SeatRecord) => { const l = cleanLoadout(s.loadout); return l ? Object.fromEntries(Object.entries(l).map(([u, c]) => [`${u}:${c}`, 1])) : null; };
  loadouts = items(decided, f.minN, base, { keys: Object.entries(LOADOUT_CHOICES).flatMap(([u, l]) => l.map((c) => `${u}:${c}`)), table: chosen, get: (s, k) => [!!chosen(s)![k], null, null], open: (s, k) => !!s.loadout?.[k.split(":")[0]], faction: (k) => unitFac[k.split(":")[0]] ?? null });
  }

  const rows: (Item & { type: Type } | (typeof factions)[number] & { type: "faction" })[] = [
    ...factions.map((x) => ({ ...x, type: "faction" as const })),
    ...([["unit", units], ["research", research], ["star", star], ["building", buildings], ["power", powers], ["loadout", loadouts]] as [Type, Item[]][]).flatMap(([type, list]) => list.map((x) => ({ ...x, type }))),
  ];
  const short = (x: (typeof rows)[number]) => ({ type: x.type, key: x.key, faction: x.type === "faction" ? x.key : x.faction, rate: x.rate, lo: x.lo, hi: x.hi, n: x.n });
  const summary = {
    tooStrong: rows.filter((x) => x.verdict === "strong").sort((a, b) => b.lo! - a.lo!).map(short),
    tooWeak: rows.filter((x) => x.verdict === "weak").sort((a, b) => a.hi! - b.hi!).map(short),
    unused: rows.flatMap((x) => (x.type !== "faction" && x.verdict === "unused" ? [x] : [])).sort((a, b) => a.useRate! - b.useRate!).map((x) => ({ type: x.type, key: x.key, faction: x.faction, useRate: x.useRate, eligible: x.eligible })),
  };

  const durs = decided.map((r) => r.dur), buckets = new Map<number, number>();
  for (const d of durs) { const b = Math.min(3600, Math.floor(d / 300) * 300); buckets.set(b, (buckets.get(b) ?? 0) + 1); }
  return {
    matches: decided.length, baseline: base, overtime: decided.filter((r) => r.overtime).length, excluded, endings, checked,
    duration: { medianSec: median(durs), buckets: [...buckets].sort((a, b) => a[0] - b[0]).map(([fromSec, n]) => ({ fromSec, n })) },
    factions, matchups, units, research, star, buildings, powers, loadouts, summary,
  };
}
