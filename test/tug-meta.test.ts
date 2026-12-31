// The pages of "Tauziehen" around the match: statistics, ghost list, numbers on the end screen.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { daysLeft, statsHtml, span } from "../public/tug-stats-ui.js";
// @ts-ignore
import { dayLabel, rowHtml } from "../public/tug-ghost-ui.js";
// @ts-ignore
import { PRIVACY } from "../public/tug-privacy.js";

const now = Date.UTC(2026, 11, 31, 12);
const game = { id: "a1", at: now - 86_400_000, dur: 540, winner: 1, mine: true, ver: 803, rules: 1, names: ["<Ada>", "Gast"] };

describe("tug statistics", () => {
  it("counts the days left of the month, today included", () => {
    expect(daysLeft(now)).toBe(1);
    expect(daysLeft(Date.UTC(2027, 0, 1))).toBe(31);
  });
  it("shows the numbers of the server and nothing without a place or a match", () => {
    const html = statsHtml({ season: "2026-12", total: 0, rows: [], me: { place: null, rating: 1000, games: 0, wins: 0, losses: 0 } },
      { games: 0, wins: 0, losses: 0, secs: 0, longest: 0, streak: 0, bestStreak: 0, kills: 0, score: 0, bought: 0, crates: 0, rushes: 0, holds: 0, bestCombo: 0 }, "de", now);
    expect(html).toContain("Saison Dezember · noch 1 Tag");
    expect(html).toContain("noch kein Platz");
    expect(html).toContain("<b>–</b><small>Siegquote");
    expect(span(39_600, "de")).toBe("11 Stunden");
  });
});

describe("tug ghost list", () => {
  it("escapes names and shows play buttons only when playing is connected", () => {
    const html = rowHtml(game, "de", { now });
    expect(html).toContain("&#60;Ada&#62;");
    expect(html).not.toContain("data-play");
    expect(html).toContain("Gestern");
    const both = rowHtml(game, "en", { play: true, current: { ver: 803, rules: 1 }, now });
    expect(both.match(/data-play/g)).toHaveLength(2);
    expect(both).toContain("Play against Guest");
    expect(both).not.toContain("disabled");
    expect(rowHtml(game, "de", { play: true, current: { ver: 804, rules: 1 }, now })).toContain("disabled");
    expect(dayLabel(now, "de", now)).toBe("Heute");
  });
  it("has the long privacy text with the limits of the server", () => {
    expect(PRIVACY.de).toContain("höchstens 90 Tage, höchstens 30 je Konto und 200 insgesamt");
    expect(PRIVACY.en).toContain("at most 30 per account");
  });
});
