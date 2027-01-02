import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { oneShape } from "../public/city.js";

// Speed (V848): all units of a match have the same fields in the same order from birth, and so have the houses of a town. With fields added later, one unit here and one there,
// 200 units had 96 different shapes and every look at one had to search for its fields: a tick of the rules took twice as long.
const src = (f: string) => readFileSync("public/" + f, "utf8").replace(/\r/g, "");

// Fields only few units ever get (workers, trucks, sappers, single tricks). They stay out of simUnit: an object with 128 fields or more is slow again.
const RARE = "alt ar av bac bm bsp c4 ci cpOff cs cw dg er fb fo gb gd gr gw hlt hunt lastY lit ms na nk nre nrn ns nt own pad park pd pv qg qk rpr rtn sc sd sdt sgx sgy shown sx sy thru tq".split(" ");

describe("one shape for all units and houses (V848)", () => {
  it("nothing takes a field away from a unit: that turns it into a slow dictionary", () => {
    for (const f of ["sim.js", "rt.js", "houses.js"]) expect(src(f).match(/\bdelete (u|e)\.\w+/g) ?? [], f).toEqual([]);
  });
  it("the list in simUnit names the fields the rules give a unit `u` later, all but the rare ones", () => {
    const body = src("sim.js").match(/export function simUnit\(b, r, cd\) \{[\s\S]*?\n  \};/)![0], named = new Set([...body.matchAll(/[\s{,](\w+)(?=:|,)/g)].map((m) => m[1]));
    expect(named.size).toBeLessThan(150);
    const late = new Set([...src("sim.js").matchAll(/(?<![\w.])u\.(\w+) (?:=|\+=|-=|\?\?=) ?(?!=)/g)].map((m) => m[1]));
    expect(late.size).toBeGreaterThan(40);
    expect([...late].filter((k) => !named.has(k) && !RARE.includes(k)), "new field of a unit: into the list in simUnit if many units get it, else into RARE here").toEqual([]);
  });
  it("a soldier and a tank are born with the same fields, fewer than the 128 a fast object may have", () => {
    const body = src("sim.js").match(/export function simUnit\(b, r, cd\) \{[\s\S]*?\n  \};/)![0];
    const keys = [...body.matchAll(/(\w+): undefined/g)].map((m) => m[1]);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length + 18).toBeLessThan(128);
  });
  it("all entries of a town get one list of fields and keep their values", () => {
    const a: any[] = [{ x: 1, y: 2, hw: 3, hh: 4, fl: 2 }, { low: true, water: true, y: 5, x: 6, hw: 7, hh: 8 }], was = a.map((c) => ({ ...c }));
    oneShape(a);
    expect(Object.keys(a[0])).toEqual(Object.keys(a[1]));
    expect(Object.keys(a[0]).length).toBeLessThan(128);
    a.forEach((c, i) => expect(JSON.parse(JSON.stringify(c))).toEqual(was[i]));
  });
});
