import { describe, expect, it } from "vitest";
// @ts-ignore
import { momentView, momentTips } from "../public/tug-info.js";
// @ts-ignore
import { TUG } from "../public/tug-cards.js";
// @ts-ignore
import { defaults } from "../public/tug-keys.js";

const match = (over: any = {}) => ({ tick: 100, tug: { hold: [{ on: false, stored: 0 }], meter: [0.5], rush: [0], ...over } });

describe("tug: Dein Moment", () => {
  it("shows saving, the filling bar, the full bar and the rest of the assault", () => {
    expect(momentView(match(), 0)).toMatchObject({ on: false, stored: 0, full: false, meter: 0.5, rushLeft: 0 });
    expect(momentView(match({ hold: [{ on: true, stored: 2 }], meter: [1] }), 0)).toMatchObject({ on: true, stored: 2, full: true });
    const run = momentView(match({ meter: [0], rush: [100 + TUG.v2.rush.ticks / 2] }), 0);
    expect(run).toMatchObject({ full: false, meter: 0.5, rushLeft: Math.ceil(TUG.v2.rush.ticks / 120) });
  });
  it("explains both in two languages with the numbers of the rules, and has own keys", () => {
    for (const lang of ["de", "en"]) {
      const t = momentTips(lang);
      expect(t.hold[1]).toContain(String(TUG.v2.hold.max));
      expect(t.rush[1]).toContain(`${TUG.v2.rush.ticks / 60} s`);
      expect(t.rush[1]).toContain(TUG.v2.rush.factor.toLocaleString(lang));
    }
    const std = defaults([]);
    expect([std.hold, std.rush]).toEqual(["KeyQ", "KeyE"]);
  });
});
