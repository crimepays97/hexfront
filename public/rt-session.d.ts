// Types for rt-session.js (not served, see .assetsignore).
import type { RtMatch, RtLogEntry } from "./rt.js";
export const DELAY_TICKS: number;
export const MAX_STEPS: number;
export interface RtSession {
  b: RtMatch | null; seed: number | null; startAt: number; off: number; ph: string; seat: 0 | 1 | null;
  names: (string | null)[]; bots: boolean[]; online: boolean[]; winner: 0 | 1 | null; endTick: number; resyncs: number; late: number | null; lag: number;
  seen: number; tug: { loadouts: (string[] | null)[]; v2: boolean } | null; snaps: any[]; opts(): any; clock(t0: number, server: number): void;
  setState(st: any): void; push(e: RtLogEntry): void; rebuild(from?: number, pieces?: boolean): void; resync(): void; catchUp(): void; target(): number; countdown(): number | null; advance(ev?: any[]): any[];
}
export function copyState(b: any): any;
export function createSession(now?: () => number): RtSession;
