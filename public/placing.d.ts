export const MIN_GAP: number;
export function readyToPlace(u: any): boolean;
export function selFor(u: any, extra?: any): any;
export function stillValid(sel: any, base: any[], field: any[]): boolean;
export function arrived(wait: any, base: any[], field: any[]): boolean;
export function fromQueue(queue: number[], total: number, base: any[], field: any[]): any;
export function after(sel: any, base: any[], field: any[]): any;
export function restock(sel: any, base: any[], stock: Record<string, number>, money: number): { error?: string; orders?: any[]; n?: number };
export function inFrame(rect: any, yard: any[], field: any[], project: (x: number, y: number, z: number) => number[], me: number): number[];
