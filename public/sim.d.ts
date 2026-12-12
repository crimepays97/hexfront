// Types for sim.js (not served, see .assetsignore).
export const W: number;
export const H: number;
export interface UnitType {
  c: number;
  hp: number;
  d: number;
  cd: number;
  r: number;
  crew?: number;
}
export const UNITS: Record<string, UnitType>;
export const WEAPONS: Record<"ak" | "m16", { c: number; d: number; r: number; cd: number }>;
export interface SimCrew {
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
}
export interface SimUnit {
  id: number;
  t: string;
  team: number;
  x: number;
  y: number;
  w?: string;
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
  units: SimUnit[];
}
export interface Survivor {
  id: number;
  hp: number;
  field: boolean;
}
export interface Command {
  tick: number;
  team: number;
  id: number;
  c: "retreat" | "evac";
}
export function createBattle(ros: SimInput[][], lv: Record<string, number>[], seed: number, cmds?: Command[]): Battle;
export function runBattle(b: Battle): Battle;
export function stepBattle(b: Battle, events: unknown[]): void;
export function outcome(b: Battle): [Survivor[], Survivor[]];
export function dsin(x: number): number;
export function dcos(x: number): number;
export function datan2(y: number, x: number): number;
