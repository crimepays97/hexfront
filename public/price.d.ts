// Typen fuer price.js (nur fuer tsc/vitest; keine Laufzeitwirkung).
export interface PriceState {
  base?: { t: string; at?: string; w?: string }[];
  field?: { t: string }[];
  stock?: Record<string, number>;
  lv?: Record<string, number>;
  workers?: number;
  factory?: { level: number } | null;
  eco?: unknown;
  strike?: unknown;
  sup?: number;
}
export type PriceCard =
  | { kind: "soldier" }
  | { kind: "weapon"; w: string }
  | { kind: "worker" }
  | { kind: "vehicle"; t: string }
  | { kind: "building"; b: "factory" | "eco" }
  | { kind: "research"; t: string }
  | { kind: "strike" };
export interface Price { total: number; soldiers: number; weapons: number; blocked: string | null; recruitsMissing?: number }
export interface IssuePlan { n: number; recruitsMissing: number; blocked: "noStock" | "noRecruit" | null }
export interface Plan { ok: boolean; reason: string | null; total: number; actions: { type: string; [k: string]: unknown }[] }
export const SOLDIER_COST: number;
export const WORKER: { cost: number; pay: number; max: number };
export const FACTORY: { cost: number; upgrade: number; max: number; capacity: (l: number) => number; upkeep: number };
export const ECO_COST: number;
export const STRIKE_COST: number;
export const MAX_SOLDIERS: number;
export const MAX_VEHICLES: number;
export const MAX_LEVEL: number;
export const MAX_BATCH: number;
export const LEVEL_BONUS: number;
export const BAR_MAX: Record<string, number>;
export function upgradeCost(level: number): number;
export function freeMen(s: PriceState): number;
export function soldierCount(s: PriceState): number;
export function vehicleCount(s: PriceState): number;
export function stockOf(s: PriceState, w: string): number;
export function totalPrice(card: PriceCard, qty: number, state: PriceState): Price;
export function affordability(total: number, money: number): { ok: boolean; missing: number };
export function cardState(price: Price, money: number): "affordable" | "short" | "locked" | "max";
export function issuePlan(w: string, qty: number, state: PriceState): IssuePlan;
export function statSegments(t: string, w?: string): { dmg: number; hp: number; range: number; speed: number | null; needsWeapon: boolean };
export function levelBonusPercent(): number;
export function levelFacts(t: string, lv: number): { hp: [number, number | null]; dmg: [number, number | null] | null };
export function workerPayback(): number;
export function shortMoney(v: number, lang?: string): string;
