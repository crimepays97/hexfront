export interface ArmyState { base?: any[]; field?: any[]; stock?: Record<string, number>; strike?: { x?: number; y?: number } | null; ready?: boolean; holding?: boolean; dep?: boolean }
export type Step = "ready" | "place" | "aim" | "issue" | "crew" | "deploy" | "buy" | "press";
export function armyStatus(s: ArmyState): Record<"recruits" | "armoury" | "yard" | "soldiers" | "vehicles" | "field", { n: number; max?: number; full?: boolean; tab: string | null }> & { hot: string | null };
export function nextStep(s: ArmyState): Step;
export const STEP_TEXT: Record<"de" | "en", Record<Step, string>>;
export const ARMY_TEXT: Record<"de" | "en", Record<string, [string, string]>>;
export function armyHtml(s: ArmyState, lang?: string): string;
