// Types for rt-bot.js (not served, see .assetsignore).
export const BOT_LEAD_TICKS: number;
export function botDue(b: unknown): boolean;
export function botPeriod(b: unknown): number;
export function botPlan(b: unknown, team: 0 | 1, rnd: () => number): { type: "queue"; key: string; d: 1; n: number }[];
