// Types for sim.js (not served, see .assetsignore).
export const NO_GO: number;
export const MAX_SECONDS: number;
/** Highest veteran level (V). */
export const MAX_LEVEL: number;
export const LEVEL_STEP: number;
export function levelFactor(lv?: number): number;
/** Share of the price that repairing the missing HP costs. */
export const REPAIR: number;
export const CLEANUP_SECONDS: number;
export const W: number;
export const H: number;
export interface UnitType {
  c: number;
  hp: number;
  d: number;
  cd: number;
  r: number;
  crew?: number;
  immobile?: number;
  /** Fixed emplacement: never advances. */
  bld?: number;
  /** Damage factor of air-strike bombs against this unit. */
  strike?: number;
}
export const UNITS: Record<string, UnitType>;
export const WEAPONS: Record<string, { c: number; make: number; d: number; r: number; cd: number }>;
export interface Strike {
  team: number;
  x: number;
  y: number;
}
export const STRIKE: { r: number; splash: number; dmg: number; bombs: number; from: number; to: number };
export const MODS: Record<string, { c: number }>;
export function kitOf(base: string, mods: string[]): string;
export function parseKit(kit: unknown): { base: string; mods: string[] } | null;
export function makeCost(kit: string): number;
export function statsOf(t: string, w?: string): UnitType & { spread?: number; ap?: number; s: number };
export interface SimCrew {
  /** Veteran level 1..5. */
  lv?: number;
  id: number;
  w?: string;
  hp?: number;
}
export interface SimInput extends SimCrew {
  t: string;
  team: number;
  x: number;
  y: number;
  ret?: number;
  crew?: SimCrew[];
  empty?: boolean;
}
export interface SimUnit {
  empty: boolean;
  id: number;
  t: string;
  team: number;
  x: number;
  y: number;
  w?: string;
  lv: number;
  hp: number;
  mh: number;
  dead: boolean;
  home: boolean;
  flee: boolean;
  burn?: number;
  evac?: number;
}
export interface Battle {
  t: number;
  tick: number;
  over: boolean;
  /** Ended by the time limit while both sides still stood. */
  timeout?: boolean;
  units: SimUnit[];
  /** Damage and kills per attacker (unit id, "strike0", "strike1"). */
  stat: Record<string, { dmg: number; kills: number }>;
}
export interface Survivor {
  id: number;
  hp: number;
  field: boolean;
  empty?: boolean;
}
export interface Command {
  tick: number;
  team: number;
  id: number;
  c: "retreat" | "evac";
}
export function createBattle(ros: SimInput[][], lv: Record<string, number>[], seed: number, cmds?: Command[], strikes?: Strike[]): Battle;
export function runBattle(b: Battle): Battle;
export function stepBattle(b: Battle, events: unknown[]): void;
export function outcome(b: Battle): [Survivor[], Survivor[]];
export function dsin(x: number): number;
export function dcos(x: number): number;
export function datan2(y: number, x: number): number;
