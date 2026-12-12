// Types for sim.js (not served, see .assetsignore).
export const W: number;
export const H: number;
export const UNITS: Record<string, { d: number; cd: number }>;
export interface SimUnit {
  id: number;
  t: string;
  team: number;
  x: number;
  y: number;
}
export interface Battle {
  t: number;
  over: boolean;
}
export function createBattle(ros: SimUnit[][], lv: Record<string, number>[], seed: number): Battle;
export function runBattle(b: Battle): Battle;
export function survivors(b: Battle): [number[], number[]];
export function dsin(x: number): number;
export function dcos(x: number): number;
export function datan2(y: number, x: number): number;
