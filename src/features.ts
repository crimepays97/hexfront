/** What a match used, for the admin page: counts of special actions and the research / buildings of one team ("e.nuke", "r.kevlar", "b.lab" ...). */
export function features(detail: string | null | undefined, seat: number): string | null {
  if (!detail) return null;
  try {
    const d = JSON.parse(detail) as { events?: { team?: number; k?: string; key?: string }[] };
    const out: Record<string, number> = {};
    for (const e of d.events ?? []) {
      if (e.team !== seat || !e.k) continue;
      const key = ["research", "build", "upgrade"].includes(e.k) && e.key ? `${e.k}.${e.key}` : e.k;
      out[key] = (out[key] ?? 0) + 1;
    }
    return JSON.stringify(out);
  } catch { return null; }
}
