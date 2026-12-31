// The great radio tower (docs/features/grosser-funkturm.md): an asset of the map editor, one a map; in a match infantry that holds its area alone for two minutes takes it,
// and whoever holds it sees a great circle, four fifths of the map, until the other side takes it the same way.
import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { POST, holdsTower, postEyes, postStep } from "../public/outpost.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { newMap, cleanMap, fits } from "../public/map-data.js";
// @ts-ignore
import { postInfo } from "../public/post-mark.js";

/** Does this side look out from the tower? */
const circle = (b: any, side: number) => postEyes(b, side).length > 0;
const tower = (x = 3000, y = 2000) => ({ a: "bigMast", x, y, r: 0, s: 1 });
const theMap = () => { const m = newMap(6000, 4000); m.items.push(tower()); return cleanMap(m); };
const match = (map = theMap()) => createRt(3, { probe: true, alt: true, factions: ["aegis", "cartel"], map } as any) as any;
const man = (b: any, team: number, dx: number, t = "sol", w: string | undefined = "ak") => { const z = b.posts[0], u = simUnit(b, { id: b.nid++, t, ...(w ? { w } : {}), team, x: z.x + dx, y: z.y + 200 } as any, 0); b.units.push(u); return u; };
/** Lets the posts run for `secs` seconds with every unit held where it stands. */
const hold = (b: any, secs: number) => { const at = b.units.map((u: any) => [u.x, u.y]); for (let i = 0; i < secs * 60; i++) { b.tick += 1; postStep(b, []); b.units.forEach((u: any, n: number) => { u.x = at[n][0]; u.y = at[n][1]; }); } };

describe("the great radio tower", () => {
  it("is one a map: the second is refused in the editor and dropped on loading", () => {
    const m = newMap(6000, 4000); m.items.push(tower());
    expect(fits(m, tower(1000, 1000))).toBe(false); expect(fits(m, tower(1000, 1000), 0)).toBe(true); // moving the one that stands is fine
    m.items.push(tower(1000, 1000));
    expect(cleanMap(m).items.filter((i: any) => i.a === "bigMast")).toHaveLength(1);
  });
  it("a map with one has it as a post of the match, nobody's at the start; a map without has none", () => {
    const b = match();
    expect(b.posts.map((z: any) => [z.kind, z.x, z.y, z.own])).toEqual([["tower", 3000, 2000, -1]]);
    expect(circle(b, 0) || circle(b, 1)).toBe(false);
    expect(match(cleanMap(newMap(6000, 4000))).posts).toBeUndefined();
  });
  it("infantry alone in the area takes it in two minutes, and then its side sees the great circle", () => {
    const b = match(); b.units = []; man(b, 0, 150);
    hold(b, POST.towerSecs - 2); expect(b.posts[0].own).toBe(-1); expect(circle(b, 0)).toBe(false);
    hold(b, 3); expect(b.posts[0].own).toBe(0); expect(holdsTower(b, 0)).toBe(true); expect(circle(b, 0)).toBe(true); expect(circle(b, 1)).toBe(false);
  });
  it("more men are no faster, a tank takes it in the same time, and an enemy in the area stops the taking", () => {
    const many = match(); many.units = []; for (let i = 0; i < 6; i++) man(many, 0, 100 + i * 30);
    hold(many, 100); expect(many.posts[0].own).toBe(-1);
    const tank = match(); tank.units = []; man(tank, 0, 150, "kol", undefined);
    hold(tank, 100); expect(tank.posts[0].own).toBe(-1); hold(tank, POST.towerSecs - 90); expect(tank.posts[0].own).toBe(0);
    const both = match(); both.units = []; man(both, 0, 150); man(both, 1, -150);
    hold(both, POST.towerSecs + 10); expect(both.posts[0].own).toBe(-1); expect(both.posts[0].both).toBe(true);
  });
  it("the enemy takes it back the same way, and the fog returns for the first holder", () => {
    const b = match(); b.units = []; const a = man(b, 0, 150);
    hold(b, POST.towerSecs + 1); expect(circle(b, 0)).toBe(true);
    a.dead = true; b.units = []; man(b, 1, -150);
    hold(b, 60); expect(b.posts[0].own).toBe(0); // half way: still the old holder's
    hold(b, 61); expect(b.posts[0].own).toBe(1); expect(circle(b, 0)).toBe(false); expect(circle(b, 1)).toBe(true);
  });
  it("the info window names it, what it does and the two minutes, in both languages", () => {
    const b = match(), de = postInfo(b.posts[0], 0, "de"), en = postInfo(b.posts[0], 0, "en");
    expect(de.title).toBe("Großer Funkturm"); expect(de.sheet).toContain("80 % der Karte"); expect(de.sheet).toContain(`${POST.towerSecs} s`);
    expect(en.title).toBe("Great radio tower"); expect(en.sheet).toContain("80 % of the map");
  });
  it("the match runs with it", () => {
    const b = match(), ev: any[] = [];
    for (let i = 0; i < 1500; i++) rtStep(b, ev);
    expect(b.posts).toHaveLength(1);
  });
});

describe("news of the great radio tower", () => {
  it("the enemy taking the free tower is told, with words of its own", async () => {
    // @ts-ignore
    const { postNews, postAlert } = await import("../public/post-mark.js");
    const b = match(), mem: any = {};
    postNews(mem, b, 0, 600);
    b.posts[0].own = 1;
    const news = postNews(mem, b, 0, 600);
    expect(news).toHaveLength(1); expect(news[0].free).toBe(true);
    expect(postAlert(news[0], "de")[0]).toBe("Gegner hält den Großen Funkturm");
    expect(postAlert(news[0], "en")[0]).toBe("Enemy holds the great radio tower");
  });
});
