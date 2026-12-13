import { describe, expect, it } from "vitest";
import { armyStatus, nextStep, STEP_TEXT } from "../public/army-status.js";
import { MAX_SOLDIERS, MAX_VEHICLES } from "../src/game/rules";

const sol = (id: number, w?: string, at = "base", veh?: number) => ({ t: "sol", id, at, w, veh });
const kol = (id: number) => ({ t: "kol", id, at: "base" });
const crewed = (id: number, first: number) => [kol(id), ...[0, 1, 2].map((i) => sol(first + i, undefined, "crew", id))];

describe("army status (U2)", () => {
  it("counts the six numbers like the server", () => {
    const st = armyStatus({ base: [sol(1), sol(2), sol(3, "ak"), ...crewed(10, 20)], field: [{ t: "sol", id: 5 }, { t: "mor", id: 6 }], stock: { ak: 3, "ak+scope": 1 } });
    expect(st.recruits.n).toBe(2);
    expect(st.armoury.n).toBe(4);
    expect(st.yard.n).toBe(1);
    expect(st.soldiers.n).toBe(3 + 3 + 1); // yard 3 + crew 3 + field 1
    expect(st.vehicles.n).toBe(2);
    expect(st.field.n).toBe(2);
    expect(st.soldiers.max).toBe(MAX_SOLDIERS);
    expect(st.vehicles.max).toBe(MAX_VEHICLES);
  });
  it("marks limits red and the next step amber", () => {
    const many = Array.from({ length: MAX_SOLDIERS }, (_, i) => sol(i));
    expect(armyStatus({ base: many }).soldiers.full).toBe(true);
    expect(armyStatus({ base: [sol(1)], stock: { ak: 1 } }).hot).toBe("armoury");
    expect(armyStatus({ base: [sol(1, "ak")] }).hot).toBe("yard");
    expect(armyStatus({}).hot).toBe(null);
  });
  it("nextStep: one case per row of plan table 5.3, first match wins", () => {
    expect(nextStep({ ready: true, holding: true })).toBe("ready");
    expect(nextStep({ holding: true, strike: {} })).toBe("place");
    expect(nextStep({ strike: {} })).toBe("aim");
    expect(nextStep({ strike: { x: 1, y: 2 }, base: [sol(1)], stock: { ak: 1 } })).toBe("issue");
    expect(nextStep({ base: [sol(1), sol(2), sol(3), kol(9)] })).toBe("crew");
    expect(nextStep({ base: [sol(1), sol(2), kol(9)] })).toBe("buy"); // too few recruits to crew it
    expect(nextStep({ base: [sol(1, "ak")] })).toBe("deploy");
    expect(nextStep({ base: crewed(9, 20) })).toBe("deploy");
    expect(nextStep({ base: [] })).toBe("buy");
    expect(nextStep({ base: [], field: [{ t: "sol", id: 1 }] })).toBe("press");
  });
  it("has a German and an English text for every step", () => {
    for (const l of ["de", "en"] as const) expect(Object.keys(STEP_TEXT[l]).sort()).toEqual(["aim", "buy", "crew", "deploy", "issue", "place", "press", "ready"]);
  });
});

import { armyHtml } from "../public/army-status.js";
describe("stock bar html (U3)", () => {
  it("shows six cells with words, numbers, limits; buttons open the tab that handles it", () => {
    const h = armyHtml({ base: [sol(1), sol(2), sol(3, "ak")], stock: { ak: 2 } }, "de");
    for (const w of ["Rekruten frei", "Waffenlager", "Hof", "Soldaten", "Fahrzeuge", "Feld"]) expect(h).toContain(w);
    expect(h).toContain("<b>3/60</b>");
    expect(h).toContain("<b>0/20</b>");
    expect(h).toMatch(/class="ar-c hot"[^>]*data-k="armoury"/);
    expect(h).toContain('data-tab="uni"');
    expect(h).toContain('data-tab="bld"');
    expect(armyHtml({}, "en")).toContain("Recruits free");
  });
  it("marks a full limit", () => {
    const many = Array.from({ length: MAX_SOLDIERS }, (_, i) => sol(i));
    expect(armyHtml({ base: many }, "de")).toMatch(/class="ar-c full"[^>]*data-k="soldiers"/);
  });
});

// @ts-ignore plain JS
import { T as HEAD_T } from "../public/tablet-head.js";
describe("console words (U4)", () => {
  it("spells the round out", () => {
    expect(HEAD_T.de.round(2)).toBe("RUNDE 2");
    expect(HEAD_T.en.round(2)).toBe("ROUND 2");
  });
});
