import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules without declarations
import { ALT_CARDS, UNIT_CARDS, FORT_CARDS, UNIT_FACTION, cardPrice, cardName } from "../public/rt-cards.js";
// @ts-ignore
import { hotbar, hotbarClick, spawnButton } from "../public/hotbar.js";
// @ts-ignore
import { fortbar, fortbarClick, tacbar } from "../public/fortbar.js";
// @ts-ignore
import { TEXT } from "../public/base.js";

const ctx = (o: Record<string, unknown> = {}) => ({ L: TEXT.de, lang: "de", money: 10_000_000, queue: {}, live: true, tickIn: 8, tickSecs: 20, forts: 0, maxForts: 5, placing: null, ...o });
const el = (key: string) => ({ closest: () => ({ dataset: { card: key } }), dataset: { card: key } });

describe("spawn button", () => {
  it("shows the space bar only while the space bar spawns", () => {
    const c = { lang: "de", queue: { ak: 1 }, squad: { m: 12_000 } };
    expect(spawnButton({ ...c, space: true })).toContain("sp-key"); expect(spawnButton({ ...c, space: false })).not.toContain("sp-key"); expect(spawnButton({ ...c, space: true, queue: {} })).toBe("");
  });
});

describe("rt-cards", () => {
  it("lists and prices (plan A8)", () => {
    expect(UNIT_CARDS).toEqual(["uzi", "ak", "flame", "rpg", "gl", "snp", "snk", "rsn", "gue", "gur", "grb", "mol", "rkt", "tec", "smu", "erp", "tgr", "nar", "sic", "eli", "fco", "bos", "jav", "hmr", "bik", "rek", "med", "rad", "spw", "btr", "pkr", "dhe", "mini", "apc", "shm", "kol", "zar", "plz", "bab", "hal", "dro", "dar", "vos", "mas", "lob", "vol", "bmb"]);
    expect(FORT_CARDS).toEqual(["mor", "mg", "pak", "flak", "camp", "wire", "tun", "tex"]);
    expect(cardPrice("camp")).toBe(100_000);
    expect(cardPrice("ak")).toBe(60_000);
    expect(cardPrice("flame")).toBe(180_000);
    expect(cardPrice("jav")).toBe(250_000);
    expect(cardPrice("sg")).toBe(70_000);
    expect(cardPrice("kol")).toBe(530_000);
    expect(cardPrice("mas")).toBe(1_600_000);
    expect(cardPrice("rek")).toBe(100_000); // the squad of two
    expect(cardPrice("med")).toBe(280_000);
    expect(cardPrice("rad")).toBe(180_000);
    expect(cardPrice("dro")).toBe(620_000);
    expect(cardPrice("mini")).toBe(500_000);
    expect(cardPrice("mor")).toBe(430_000);
    expect(cardPrice("mg")).toBe(220_000);
    expect(cardPrice("pak")).toBe(270_000);
  });
  it("has no star and no gold mark on any card (Ben 17.12.2026: every faction has its own set now)", () => {
    for (const f of [undefined, "aegis", "cartel", "aurora", "krasny", "freedom"]) {
      const html = hotbar(ctx(f ? { faction: f } : {}));
      expect(html).not.toContain("hb-star");
      expect(html).not.toContain("hb-gold");
    }
  });
  it("names in de and en", () => {
    expect(cardName("ak", "de")).toBe("Sturm\u00adsoldat");
    expect(cardName("ak", "en")).toBe("Assault trooper");
    expect(cardName("pzf", "de")).toBe("Stinger");
    expect(cardName("pzf", "en")).toBe("Stinger");
    expect(cardName("sg", "de")).toBe("Schrot");
    expect(cardName("sg", "en")).toBe("Shotgun");
    for (const k of [...UNIT_CARDS, ...FORT_CARDS]) for (const l of ["de", "en"]) expect(cardName(k, l).length).toBeGreaterThan(2);
    expect(cardName("kol", "de")).toBe("Kampfpanzer");
    expect(cardName("kol", "en")).toBe("Battle tank");
  });
});

describe("hotbar", () => {
  it("renders every card with texts in both languages", () => {
    for (const lang of ["de", "en"]) {
      for (const k of UNIT_CARDS) { const h = hotbar(ctx({ lang, L: TEXT[lang as "de"], faction: UNIT_FACTION[k], ...(ALT_CARDS.has(k) ? { squad: { field: 0, cap: 80 } } : {}) })); if (k === "bos") { expect(h).not.toContain(`data-card="bos"`); continue; } /* the Cartel boss is no card (Bene 21.12.2026) */ expect(h).toContain(`data-card="${k}"`); expect(h).toContain(cardName(k, lang)); }
    }
    expect(hotbar(ctx())).toContain("530.000");
  });
  it("shows the Machete Biker only for the cartel, last in tier I, in gold", () => {
    expect(cardPrice("bik")).toBe(100_000);
    expect(hotbar(ctx({ faction: "aegis" }))).not.toContain('data-card="bik"');
    expect(hotbar(ctx())).not.toContain('data-card="bik"');
    const h = hotbar(ctx({ faction: "cartel" }));
    expect(h).toContain('data-card="bik"');
    expect(h.indexOf('data-card="bik"')).toBeGreaterThan(h.indexOf('data-card="uzi"'));
    expect(h).not.toContain('data-card="jav"'); // the Javelin is Terra Firma's
  });
  it("shows each special unit only to its faction, last in tier I (before tier II)", () => {
    for (const [k, f] of [["rek", "krasny"], ["med", "aegis"], ["rad", "aurora"]] as const) {
      for (const other of ["aegis", "cartel", "aurora", "krasny"]) if (other !== f) expect(hotbar(ctx({ faction: other }))).not.toContain(`data-card="${k}"`);
      expect(hotbar(ctx())).not.toContain(`data-card="${k}"`);
      const h = hotbar(ctx({ faction: f }));
      expect(h).toContain(`data-card="${k}"`);
    }
  });
  it("shows the counter only above 0 and no timer (the timer lives in the console)", () => {
    const h = hotbar(ctx({ queue: { ak: 3 }, tickIn: 5, tickSecs: 20 }));
    expect(h).toContain('<b class="hb-count">3</b>');
    expect(h.match(/hb-count/g)?.length).toBe(1);
    expect(h).not.toContain("hb-tick");
    expect(h).toBe(hotbar(ctx({ queue: { ak: 3 }, tickIn: 17, tickSecs: 20 }))); // the bar does not change every second
  });
  it("left +1, right -1, 0 and unaffordable and not live give null", () => {
    expect(hotbarClick(ctx(), el("ak"), false)).toEqual({ type: "queue", key: "ak", d: 1 });
    expect(hotbarClick(ctx({ queue: { ak: 2 } }), el("ak"), true)).toEqual({ type: "queue", key: "ak", d: -1 });
    expect(hotbarClick(ctx(), el("ak"), true)).toBeNull();
    expect(hotbarClick(ctx({ money: 500_000 }), el("kol"), false)).toBeNull();
    expect(hotbarClick(ctx({ money: 530_000 }), el("kol"), false)).toBeNull(); // enough money, but no microchips
    expect(hotbarClick(ctx({ money: 530_000, chips: 39 }), el("kol"), false)).toBeNull();
    expect(hotbarClick(ctx({ money: 530_000, chips: 40 }), el("kol"), false)).toEqual({ type: "queue", key: "kol", d: 1 });
    expect(hotbarClick(ctx({ money: 0, queue: { kol: 1 } }), el("kol"), true)).toEqual({ type: "queue", key: "kol", d: -1 }); // refund always possible
    expect(hotbarClick(ctx({ live: false, queue: { ak: 1 } }), el("ak"), false)).toBeNull();
    expect(hotbarClick(ctx({ live: false, queue: { ak: 1 } }), el("ak"), true)).toBeNull();
    expect(hotbarClick(ctx(), el("mor"), false)).toBeNull();
  });
  it("shows the chip price of the cards that have one, and locks them without chips", () => {
    const h = hotbar(ctx({ money: 9e9, chips: 0 }));
    expect(h.match(/class="hb-chip hb-short"/g)?.length).toBe(6); // jav, kol, mini, dro, mas, bmb
    expect(h.match(/class="hb-chip/g)?.length).toBe(6);
    expect(hotbar(ctx({ money: 9e9, chips: 150 })).match(/hb-short/g)).toBeNull();
    expect(hotbar(ctx({ money: 9e9, chips: 50 })).match(/hb-short/g)?.length).toBe(2); // the Mastodon (125) and the Bomber (150) are out of reach
  });
  it("marks the medic truck, the unit that heals, with a red cross", () => {
    const h = hotbar(ctx({ faction: "aegis", queue: { med: 2 } })), med = h.slice(h.indexOf('data-card="med"'));
    expect(h.match(/class="hb-heal"/g)?.length).toBe(1);
    expect(med.slice(0, med.indexOf("</button>"))).toContain("hb-heal");
    expect(h).toContain("hb-healer"); // the order counter moves to the right of it
  });
  it("marks the tunnel digger, a utility unit, with a wrench", () => {
    const h = hotbar(ctx({ faction: "freedom", queue: { grb: 2 } })), grb = h.slice(h.indexOf('data-card="grb"'));
    expect(h.match(/class="hb-tool"/g)?.length).toBe(1);
    expect(grb.slice(0, grb.indexOf("</button>"))).toContain("hb-tool");
    expect(h).toContain("hb-utility"); // the order counter moves to the right of it
  });
  it("marks unaffordable and not-live cards as off", () => {
    expect(hotbar(ctx({ money: 0 })).match(/hb-off/g)?.length).toBe(12);
    expect(hotbar(ctx({ money: 100_000 })).match(/hb-off/g)?.length).toBe(9);
    expect(hotbar(ctx({ live: false })).match(/hb-off/g)?.length).toBe(12);
  });
});

describe("fortbar", () => {
  it("renders the three cards and marks the chosen one", () => {
    const h = fortbar(ctx({ placing: "mg", forts: 2, faction: "freedom" }));
    for (const k of FORT_CARDS) expect(h).toContain(`data-card="${k}"`);
    expect(fortbar(ctx({ faction: "aegis" }))).not.toContain('data-card="tun"'); // the tunnel is the Rebels' alone
    expect(h.match(/hb-sel/g)?.length).toBe(1);
    expect(h).toContain("2/5");
    expect(fortbar(ctx({ lang: "en" }))).toContain("Fortifications");
  });
  it("selects, deselects and locks at the maximum", () => {
    expect(fortbarClick(ctx(), el("mor"))).toEqual({ type: "fortSel", key: "mor" });
    expect(fortbarClick(ctx({ placing: "mor" }), el("mor"))).toEqual({ type: "fortSel", key: "mor" });
    expect(fortbarClick(ctx({ forts: 5 }), el("mg"))).toBeNull();
    expect(fortbar(ctx({ forts: 5 })).match(/hb-off/g)?.length).toBe(6);
    expect(fortbar(ctx())).not.toContain('data-card="strike"'); // the air strike has its own tactics menu
    expect(tacbar(ctx())).toContain('data-card="strike"');
    expect(tacbar(ctx())).toContain("Taktik");
    expect(fortbarClick(ctx(), el("strike"))).toEqual({ type: "fortSel", key: "strike" });
    expect(fortbar(ctx({ forts: 5 }))).toContain("5/5");
    expect(fortbarClick(ctx({ money: 1000 }), el("mg"))).toBeNull();
    expect(fortbarClick(ctx({ live: false }), el("mg"))).toBeNull();
    expect(fortbarClick(ctx(), el("ak"))).toBeNull();
  });
});

describe("menus are separate", () => {
  it("the fortification menu holds no buildings, the building menu holds no fortifications", async () => {
    // @ts-ignore yard.js has no type file
    const { yardbar } = await import("../public/yard.js");
    const f = fortbar(ctx());
    const y = yardbar({ lang: "de", money: 1_000_000, live: true, oil: 0, oilLv: 0, chip: false, demand: 0 });
    expect(f).not.toContain("data-build");
    expect(f).not.toContain("Ölbohrturm");
    expect(f + y).not.toContain("hb-name"); // pictures instead of names (V584)
    expect(y).toContain("Gebäude");
    expect(y).toContain('data-build="oil"');
    expect(y).not.toContain("data-card");
  });
});

describe("card tip", () => {
  it("shows damage, health, interval and targets from the unit data", async () => {
    // @ts-ignore no type file
    const { cardTip } = await import("../public/card-tip.js");
    const ak = cardTip("ak", "de");
    expect(ak).toContain("Schaden pro Schuss");
    expect(ak).toContain("Leben");
    expect(ak).toContain("Feuerrate");
    expect(ak).toContain("Reichweite");
    expect(cardTip("mor", "en")).toContain("51.5 m");
    expect(ak).toContain("Boden und Luft");
    expect(cardTip("kol", "de")).toContain("nur Bodeneinheiten");
    expect(cardTip("pzf", "de")).toContain("nur Luftziele");
    expect(cardTip("mg", "en")).toContain("ground units only");
    expect(cardTip("pak", "en")).toContain("ground and air");
    expect(cardTip("dro", "de")).not.toContain("Rakete");
    expect(cardTip("nope", "de")).toBe("");
  });
});

describe("building tip", () => {
  it("shows the data of each building, with the current state", async () => {
    // @ts-ignore no type file
    const { buildTip } = await import("../public/card-tip.js");
    const w = buildTip("worker", "de", { workers: 3 });
    expect(w).toContain("+400 $/s");
    expect(w).toContain("3/50");
    expect(buildTip("oil", "de", { oilLv: 0 })).toContain("2 / 5 / 10 / 18");
    expect(buildTip("oil", "de", { oilLv: 6 })).toContain("voll ausgebaut");
    expect(buildTip("chip", "en", { chip: true })).toContain("150,000");
    expect(buildTip("lab", "de", { faction: "aegis" })).toContain("8 Forschungen");
    expect(buildTip("lab", "de", { faction: "cartel" })).toContain("10 Forschungen");
    expect(buildTip("lab", "en", {})).toContain("Researches (click)");
    expect(buildTip("sat", "de", {})).not.toBe("");
    expect(buildTip("nope", "de", {})).toBe("");
  });
});

describe("card tip with research", () => {
  it("shows the improved value in yellow and only that one", async () => {
    const { cardTip } = await import("../public/card-tip.js");
    const up = (key: string, research: object) => [...cardTip(key, "de", research).matchAll(/<b class="ct-up">([^<]*) <i /g)].map((m) => m[1]);
    expect(up("uzi", {})).toEqual([]);
    expect(up("uzi", { diy: true })).toEqual(["0,054 s"]);
    expect(up("ak", { combat: true })).toEqual(["25 m", "7,9 km/h"]);
    expect(up("kol", { kevlar: true })).toEqual([]);
    expect(up("kol", { stahl: true })).toEqual(["1.437,5"]); // heavy steel +15 % (the shared "armor" research is gone)
    expect(up("flame", { napalm: true }).length).toBe(1); // only the damage: the area names just its radius (Bene 27.12.2026)
  });
});

describe("card pictures (V584)", () => {
  it("every card of the fortifications, tactics and buildings has its picture for every faction", async () => {
    // @ts-ignore no type file
    const { yardbar } = await import("../public/yard.js");
    const { existsSync } = await import("node:fs");
    for (const faction of ["aegis", "cartel", "krasny", "freedom", undefined]) {
      const html = fortbar(ctx({ faction })) + tacbar(ctx({ faction })) + yardbar({ lang: "de", money: 1_000_000, live: true, oil: 0, oilLv: 0, chip: false, demand: 0, faction });
      const urls = [...html.matchAll(/url\((\/img\/card\/[^)]+)\)/g)].map((m) => m[1]);
      expect(urls.length).toBe((html.match(/<button/g) ?? []).length);
      for (const u of urls) expect(existsSync("public" + u), u).toBe(true);
    }
    // the name left the card, so every card needs its hover window
    // @ts-ignore no type file
    const { cardTip, buildTip } = await import("../public/card-tip.js");
    for (const l of ["de", "en"]) {
      for (const k of ["mor", "mg", "pak", "camp", "wire", "tun", "tex", "strike", "emp", "gunship", "nuke"]) expect(cardTip(k, l), k).toContain("ct-name");
      for (const k of ["hq", "oil", "chip", "sat", "meth", "fact", "air"]) expect(buildTip(k, l, {}), k).toContain("ct-name");
    }
  });
});
