// The end screen of "Tauziehen": course, turning point, strong moves and the balance line (public/tug-recap.js).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules, shared with the browser
import { createRt, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { tugSum } from "../public/tug-sum.js";
// @ts-ignore
import { noteRecap, pairLine, recapHtml, strongMove, turningPoint, turnText } from "../public/tug-recap.js";
// @ts-ignore
import { TUG_LOADOUT } from "../public/tug-cards.js";

type Any = any; // eslint-disable-line
const match = (): Any => {
  const b = createRt(7, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2: true } });
  b.log = [{ tick: 1, team: 0, a: { type: "queue", key: "uzi", d: 1 } }, { tick: 1, team: 1, a: { type: "queue", key: "ak", d: 1 } }];
  return b;
};
const at = (tick: number, f: number, lost = [0, 0]) => ({ tick, f, lost, tier: [1, 1], keep: [0, 0], fire: [0, 0] });

describe("the course of the match", () => {
  it("is sampled every 5 s and changes nothing in the check sum", () => {
    const b = match();
    rtAdvance(b, 60 * 90);
    expect(b.recap.length).toBe(18);
    const sum = tugSum(b);
    noteRecap(b);
    expect(tugSum(b)).toBe(sum);
    const again = match();
    delete again.recap;
    rtAdvance(again, 60 * 90);
    expect(tugSum(again)).toBe(sum);
  });
  it("names a strong move for both sides from the counted hits", () => {
    const b = match();
    rtAdvance(b, 60 * 90);
    for (const team of [0, 1]) {
      const m = strongMove(b, team);
      expect(m.src).toBe(team ? "ak" : "uzi");
      const counted = Object.values(b.stat).filter((s: Any) => s.by?.[0] === team).reduce((n: number, s: Any) => n + s.kills, 0);
      expect(m.kills ?? 0).toBe(counted);
    }
    expect(strongMove({ stat: {}, st: { spawned: [{}, {}] } }, 0)).toBeNull();
  });
  it("marks the last change of the lead to the winner, else their biggest push", () => {
    const list = [0.5, 0.6, 0.6, 0.4, 0.3, 0.45, 0.6, 0.8].map((f, i) => at(300 * (i + 1), f));
    expect(turningPoint(list, 0)).toMatchObject({ kind: "lead", i: 6, from: 2, team: 0 });
    expect(turningPoint([0.5, 0.55, 0.7, 0.9].map((f, i) => at(300 * i, f)), 0)).toMatchObject({ kind: "push", team: 0 });
    expect(turningPoint([at(0, 0.5), at(300, 0.5)], 0)).toBeNull();
    list[6].lost = [80, 320];
    expect(turnText(list, turningPoint(list, 0), 0, "Bob", "de")).toBe("0:35 · Du hast die Führung übernommen und nicht mehr abgegeben. Verluste in den 20 s davor: du 80 $, Bob 320 $.");
  });
  it("builds the screen part in both languages", () => {
    const b = match();
    rtAdvance(b, 60 * 90);
    for (const lang of ["de", "en"]) {
      const html = recapHtml(b, { team: 1, winner: 0, foe: "<Ada>", lang, name: (k: string) => k, colors: ["#00f", "#f00"] });
      expect(html.match(/<li /g)).toHaveLength(2);
      expect(html).toContain("<polyline");
      expect(html).not.toContain("<Ada>");
    }
  });
  it("writes the balance of the two", () => {
    expect(pairLine({ w: [7, 6], last: 1, run: 2 }, ["Ada", "Bob"], 0, "de")).toBe("Ada 7 : 6 Bob · Bob hat die letzten zwei gewonnen");
    expect(pairLine({ w: [1, 0], last: 0, run: 1 }, ["Ada", "Bob"], 1, "en")).toBe("Bob 0 : 1 Ada · Ada won the last match");
    expect(pairLine(null, ["Ada", "Bob"], 0, "de")).toBe("");
  });
});
