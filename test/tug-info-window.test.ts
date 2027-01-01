import { describe, expect, it } from "vitest";
import { unitWindow } from "../public/tug-info.js";
import { newTugMatch } from "../public/tug-match.js";
import { rtPreview } from "../public/rt.js";
import { buyOrder } from "../public/tug-buy.js";
import { TUG } from "../public/tug-cards.js";

const window_ = (key: string, o: Record<string, unknown> = {}, lang = "de") =>
  unitWindow(key, { art: "<i></i>", title: key, line: "", stats: [], price: 10, ...o }, lang);

describe("tug info window of a unit", () => {
  it("offers cancelling only while something is ordered, with the count, for the key of the card", () => {
    for (const lang of ["de", "en"]) {
      const html = window_("uzi", { queued: 3 }, lang);
      expect(html).toMatch(/<button type="button" class="tg-cancel" data-less="uzi"/);
      expect(html).toContain("<b>×3</b>");
      expect(window_("uzi", { queued: 0 }, lang)).not.toContain("data-less");
    }
  });
  it("the cancel button takes an order back on the way of the match", () => {
    const M = newTugMatch({ seed: 5, bot: [], v2: true });
    const key = M.b.tug.lo[0][0], queued = () => rtPreview(M.b, 0).queue[0][key] ?? 0;
    M.b.money[0] = 1000;
    M.act(0, buyOrder(key));
    M.act(0, buyOrder(key));
    expect(queued()).toBe(2);
    M.act(0, buyOrder(/data-less="([^"]+)"/.exec(window_(key, { queued: queued() }))![1], true));
    expect(queued()).toBe(1);
  });
  it("names the most that may be alive for the cards that have such a limit, and for no other", () => {
    expect(Object.keys(TUG.alive).length).toBeGreaterThan(0);
    for (const [key, most] of Object.entries(TUG.alive as Record<string, number>)) {
      expect(window_(key, { max: most }, "de")).toContain(`max. ${most}`);
      expect(window_(key, { max: most }, "en")).toContain(`At most ${most} on the field`);
    }
    expect(window_("uzi", { max: (TUG.alive as Record<string, number>).uzi })).not.toContain("tg-max");
  });
  it("shows the stronger chip with its price, and that it also works for units already walking", () => {
    const html = window_("uzi", { upPrice: 72, boost: 25 });
    expect(html).toContain("72 $");
    expect(html).toContain("gilt auch für laufende");
    expect(window_("uzi", { upPrice: null, boost: 25 })).toContain("max");
  });
});
