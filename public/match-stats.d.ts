export type Flat = Record<string, number>;
export function flatStats(b: unknown, team: 0 | 1): Flat;
export function matchStats(b: unknown): [Flat, Flat];
export function addTotals(total: Flat, flat: Flat): Flat;
export function cleanFlat(x: unknown): Flat;
export function canon(flat: Flat): string;
