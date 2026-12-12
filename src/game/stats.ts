// What happened in a match, for the sheet shown at its end. Only recorded, never read by the rules.

/** Damage and kills per attacker (unit id, "strike0", "strike1"), as sim.js counts them. */
export type BattleStat = Record<string, { dmg: number; kills: number }>;

export interface UnitRecord {
  team: 0 | 1;
  t: string;
  w?: string;
  name?: string;
  dmg: number;
  kills: number;
  /** Battles it was fielded in. */
  rounds: number;
}

export interface RoundRecord {
  rnd: number;
  win: 0 | 1 | null;
  secs: number;
  /** After the round. */
  hp: [number, number];
  income: [number, number];
  bonus: [number, number];
  /** Money left lying when the battle started. */
  unspent: [number, number];
  /** Units destroyed this round, by type, and what they had cost. */
  lost: [Record<string, number>, Record<string, number>];
  lostValue: [number, number];
}

export interface MatchStats {
  /** Money spent per team and category. */
  spent: [Record<string, number>, Record<string, number>];
  rounds: RoundRecord[];
  /** Every unit that was ever fielded, by id. */
  units: Record<string, UnitRecord>;
}

export const emptyStats = (): MatchStats => ({ spent: [{}, {}], rounds: [], units: {} });

export const SPEND: Record<string, string> = {
  recruit: "men", weapons: "weapons", kit: "weapons", produce: "weapons", buy: "vehicles", hire: "workers",
  factory: "buildings", eco: "buildings", upgrade: "research", repair: "repair", strike: "strike",
};

interface Fielded {
  id: number;
  t: string;
  team: 0 | 1;
  w?: string;
  name?: string;
}

/** Books the battle's damage to the units that fought it (`strike` stands for a team's air strike). */
export function recordBattle(s: MatchStats, fielded: Fielded[], battle: BattleStat): void {
  for (const u of fielded) {
    const r = (s.units[u.id] ??= { team: u.team, t: u.t, dmg: 0, kills: 0, rounds: 0 });
    r.w = u.w;
    r.name = u.name;
    r.rounds++;
  }
  for (const [src, v] of Object.entries(battle)) {
    const team = src === "strike0" ? 0 : src === "strike1" ? 1 : null;
    const r = team === null ? s.units[src] : (s.units[src] ??= { team, t: "strike", dmg: 0, kills: 0, rounds: 0 });
    if (!r) continue;
    r.dmg += Math.round(v.dmg);
    r.kills += v.kills;
  }
}
