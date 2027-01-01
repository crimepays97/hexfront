// The loading screen of a map (map-loading.js, Bene 31.12.2026): a picture for every map, the name "Sandy Outpost" for the standard map, and the gate that keeps the screen
// until the pictures run without a jolt.
import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
// @ts-ignore
import { mapArt, smoothGate } from "../public/map-loading.js";
// @ts-ignore
import { MAPS, mapName, noteName } from "../public/maps/list.js";

describe("the loading screen of a map", () => {
  it("every official map has a picture that is there; a map without one of its own never shows the picture of another", () => {
    for (const m of MAPS) if (!m.off || mapArt(m.id)) expect(existsSync("public" + mapArt(m.id)), m.id).toBe(true);
    expect(mapArt("vostokgorod")).not.toBe(mapArt(""));
    expect(mapArt("c:abcdefghij")).toBe(""); expect(mapArt("aussenposten")).toBe("");
  });
  it("the standard map is called Sandy Outpost in both languages", () => {
    expect(mapName("", "de")).toBe("Sandy Outpost"); expect(mapName("", "en")).toBe("Sandy Outpost");
  });
  it("a map of the community has its name as soon as the menu knows it", () => {
    expect(mapName("c:abcdefghij", "de")).toBe("");
    noteName("c:abcdefghij", "Hafenviertel"); noteName("nonsense", "x");
    expect(mapName("c:abcdefghij", "de")).toBe("Hafenviertel"); expect(mapName("nonsense", "de")).toBe("");
  });
  it("the gate opens after twelve even pictures, and a jolt closes it again", () => {
    const g = smoothGate(); let t = 1000;
    const run = (n: number, dt: number) => { for (let i = 0; i < n; i++) g.feed((t += dt)); };
    run(1, 0); run(11, 16); expect(g.ok()).toBe(false);
    run(1, 16); expect(g.ok()).toBe(true);
    run(1, 240); expect(g.ok()).toBe(false); // one frozen picture
    run(11, 16); expect(g.ok()).toBe(false); run(1, 16); expect(g.ok()).toBe(true);
  });
  it("a slow computer that draws evenly passes; one long build in between does not", () => {
    const g = smoothGate(); let t = 1000;
    const run = (n: number, dt: number) => { for (let i = 0; i < n; i++) g.feed((t += dt)); };
    run(1, 0); run(20, 70); expect(g.ok()).toBe(true); // 14 pictures a second, evenly
    run(1, 400); expect(g.ok()).toBe(false);
    g.reset(); expect(g.ok()).toBe(false);
  });
});
