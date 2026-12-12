// Typen fuer tab-personal.js (nur fuer tsc/vitest; keine Laufzeitwirkung).
export function personalTab(c: Record<string, unknown>): string;
export function personalDefaults(): { qty: number; page: { hof: number; lager: number } };
export function personalClick(c: Record<string, unknown>, el: unknown): boolean;
export function personalKitPlan(c: Record<string, unknown>, p: { w: string; n: number }): import("./price.js").Plan;
