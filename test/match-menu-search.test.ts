// The window "find opponent" (public/start.js) and the address of the opponent search (public/game.js). Both files need a page to run,
// so the pure pieces are cut out of their source and run alone.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (f: string) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const start = read("start.js");
const game = read("game.js");
const cut = (src: string, re: RegExp) => { const m = src.match(re); if (!m) throw new Error("not found: " + re); return m[1]; };
const fn = <T>(name: string): T => new Function("return " + cut(game, new RegExp(`^const ${name}=(.*?);(?:\\r?)$`, "m")))() as T;

const TEXT = new Function("return " + cut(start, /const TEXT = (\{[\s\S]*?\r?\n\});/))() as Record<"de" | "en", Record<string, string>>;
const matchBox = (lang: "de" | "en", game: string, signedIn: boolean): string => {
  const card = cut(start, /const card = (.*);\r?\n/), match = cut(start, / {6}match: (.*),\r?\n/);
  return new Function("L", "game", "signedIn", "box", `const card = ${card}; const back = '<back>'; const map = ''; const chosen = () => ''; return (${match})();`)(TEXT[lang], game, signedIn, (_t: string, body: string) => body);
};
const cards = (html: string) => [...html.matchAll(/<button[^>]*class="st-c" ([^>]*)><span class="st-n">([^<]*)</g)].map((m) => [m[2], m[1]]);

describe("window of the mode Classic", () => {
  it("offers ranked search, unranked search and the invite link, no two against two", () => {
    expect(cards(matchBox("de", "alt", true))).toEqual([
      ["Gegnersuche Ranked", 'data-mode="match" data-ranked="1"'],
      ["Gegnersuche Unranked", 'data-mode="match" data-ranked="0"'],
      ["Einladungslink", 'data-mode="invite"'],
    ]);
    expect(cards(matchBox("en", "alt", true)).map((c) => c[0])).toEqual(["Matchmaking Ranked", "Matchmaking Unranked", "Invite link"]);
    expect(matchBox("de", "alt", true)).toContain("<back>");
    expect(matchBox("de", "alt", true)).not.toContain("duo");
  });
  it("locks ranked without a sign-in, like Endless Spawn", () => {
    expect(cards(matchBox("de", "alt", false))[0][1]).toBe('data-mode="match" data-ranked="1" disabled');
    expect(matchBox("de", "alt", false)).toContain(TEXT.de.rkRoff);
  });
  it("leaves the window of Endless Spawn with two against two", () => {
    expect(matchBox("de", "classic", true)).toContain('data-mode="duo"');
  });
});

describe("address of the opponent search", () => {
  const url = fn<(alt: boolean, ranked: boolean, own?: string) => string>("matchUrl");
  it("names the mode only for Classic", () => {
    expect(url(false, false)).toBe("/api/match");
    expect(url(false, true)).toBe("/api/match?ranked=1");
    expect(url(true, false)).toBe("/api/match?mode=alt");
    expect(url(true, true, "abc123")).toBe("/api/match?mode=alt&ranked=1&own=abc123");
    expect(url(false, false, "")).toBe("/api/match");
  });
});

describe("report of the end", () => {
  const due = fn<(over: boolean, ph: string, replaying: boolean, seat: number | null, sent: boolean, online: boolean) => boolean>("overDue");
  it("goes out once, and only over a joined socket, so a lost one is sent again after the reconnect", () => {
    expect(due(true, "bat", false, 0, false, true)).toBe(true);
    expect(due(true, "bat", false, 0, false, false)).toBe(false);
    expect(due(true, "bat", false, 0, true, true)).toBe(false);
    expect(due(true, "over", false, 1, false, true)).toBe(true);
    expect(due(true, "bat", false, null, false, true)).toBe(false);
    expect(game).toMatch(/WS\.onclose=\(\)=>\{[^}]*SENT_OVER=false/);
  });
  it("tells to wait, and names an unrated end", () => {
    const wait = fn<(won: boolean, de: boolean) => string>("waitText"), unrated = fn<(de: boolean) => string>("unratedText");
    expect(wait(true, true)).toContain("Bitte warte");
    expect(wait(true, true)).toContain("sonst zählt das Spiel nicht");
    expect(wait(false, false)).toContain("does not count");
    expect(unrated(true)).toBe("Spiel beendet · nicht gewertet");
    expect(unrated(false)).toBe("Match over · not rated");
  });
});
