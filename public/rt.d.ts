// Types for rt.js (not served, see .assetsignore).
export const RT: {
  w: number; h: number; hDuo: number; zone: number; airGap: number; inset: number; tickSecs: number; ticks: number; income: number; bonus: number;
  start: number; maxForts: number; maxUnits: number; rowSize: number; fortMargin: number; timeLimit: number;
  oilStart: number; oilRate: number[]; oilCost: number[]; oilPrice: number; buildCost: Record<"chip" | "lab" | "sat", number>; sellLot: number; workerCost: number; workerStep: number; workerPay: number; maxWorkers: number;
};
export type RtAction =
  | { type: "queue"; key: string; d: 1 | -1; n?: number } | { type: "fort"; key: string; x: number; y: number }
  | { type: "build"; key: "oil" | "chip" | "lab" | "sat" } | { type: "upgrade"; key?: "chip" } | { type: "worker" } | { type: "sell"; n: number } | { type: "spawn"; y: number };
export interface RtLogEntry { tick: number; team: 0 | 1; a: RtAction }
export interface RtUnit { id: number; t: string; team: 0 | 1; x: number; y: number; hp: number; mh: number; w?: string; dead: boolean }
export interface RtMatch {
  rt: true; over: boolean; winner: 0 | 1 | null; tick: number; w: number; money: [number, number];
  queue: [Record<string, number>, Record<string, number>]; oil: [number, number]; oilLv: [number, number]; chip: [boolean, boolean]; lab: [boolean, boolean]; sat: [boolean, boolean]; workers: [number, number]; dry: [boolean, boolean]; spawnY: [number, number]; bonusOf: [boolean, boolean]; units: RtUnit[]; log: RtLogEntry[]; li: number;
  [k: string]: unknown;
}
export function createRt(seed: number, opts?: Record<string, unknown>): RtMatch;
export const YARD: Record<"oil" | "chip" | "lab" | "sat", { back: number; side: number }>;
export function sitePos(team: 0 | 1, key: "oil" | "chip" | "lab" | "sat"): { x: number; y: number };
export function clampSpawnY(y: number): number;
export function workerPrice(n: number): number;
export function oilRate(b: RtMatch, team: 0 | 1): number;
export function oilDemand(b: RtMatch, team: 0 | 1): number;
export function oilNext(b: RtMatch, team: 0 | 1): number | null;
export function fortCheck(b: RtMatch, team: 0 | 1, a: { key: string; x: number; y: number }): string | null;
export function rtApply(b: RtMatch, team: 0 | 1, a: unknown): string | null;
export const LEAD: number;
/** Ticks the server adds to an order. */
export function leadOf(solo: boolean, speed?: number): number;
export const SPEEDS: number[];
export const TACTICS: string[];
export function clockTick(c: { startAt: number; speed?: number; speedAt?: number; speedTick?: number }, t: number): number;
export function rtValid(a: unknown, max?: { w: number; h: number }): boolean;
export function rtEntry(tick: number, team: number, a: unknown, max?: { w: number; h: number }): RtLogEntry | null;
export function rtSchedule(b: RtMatch, team: 0 | 1, a: unknown, lead?: number): RtLogEntry | null;
export function rtStep(b: RtMatch, ev?: unknown[]): void;
export function rtAdvance(b: RtMatch, tick: number, ev?: unknown[]): void;
export function townHolder(b: RtMatch): 0 | 1 | null;
export function townValue(b: RtMatch): [number, number];
export function rate(b: RtMatch, team: 0 | 1): number;
export function tickIn(b: RtMatch): number;
export function spawnOf(key: string): { t: string; w?: string };
