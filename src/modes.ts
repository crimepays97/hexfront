/** The modes with a search and a leaderboard of their own: "classic" is Endless Spawn, "alt" the new Classic. A further mode is added here. */
export const RANK_MODES = ["classic", "alt"] as const;
export type Mode = (typeof RANK_MODES)[number];
/** The mode of a request (?mode=); without it, or unknown: Endless Spawn. */
export const modeOf = (s: string | null): Mode => RANK_MODES.find((m) => m === s) ?? "classic";
