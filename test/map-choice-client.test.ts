// @ts-nocheck
// The list of maps a match can be played on (public/maps/list.js) and what the client hands to the rules.
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAPS, mapOf, mapReady, mapName, loadMap } from "../public/maps/list.js";
import { newMap } from "../public/map-data.js";
import { createSession } from "../public/rt-session.js";

const answer = (body, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
afterEach(() => vi.unstubAllGlobals());

describe("map choice: the list", () => {
  it("today's map comes first and is no map object", async () => {
    expect(MAPS[0]).toMatchObject({ id: "", de: "Sandy Outpost", en: "Sandy Outpost" });
    expect(mapOf("")).toBeUndefined(); expect(mapReady("")).toBe(true); expect(await loadMap("")).toBeUndefined();
  });
  it("a map of its own file is cleaned and kept", async () => {
    MAPS.push({ id: "probe", de: "Probe", en: "Trial", file: "/maps/probe.json" });
    const fetch = answer({ ...newMap(3000, 2000), items: [{ a: "nothing", x: 1, y: 1 }] }); vi.stubGlobal("fetch", fetch);
    const m = await loadMap("probe"); expect(m.w).toBe(3000); expect(m.items).toEqual([]);
    expect(await loadMap("probe")).toBe(m); expect(mapOf("probe")).toBe(m); expect(fetch).toHaveBeenCalledTimes(1); expect(mapName("probe", "en")).toBe("Trial");
    MAPS.pop();
  });
  it("a community map comes from the server, with its name", async () => {
    const fetch = answer({ name: "Hof", map: newMap() }); vi.stubGlobal("fetch", fetch);
    expect((await loadMap("c:abcde12345")).w).toBe(6000); expect(fetch).toHaveBeenCalledWith("/api/maps/abcde12345"); expect(mapName("c:abcde12345", "de")).toBe("Hof");
  });
  it("a missing map is refused and may be asked for again", async () => {
    vi.stubGlobal("fetch", answer({ error: "not-found" }, 404));
    await expect(loadMap("c:zzzzz99999")).rejects.toThrow(); await expect(loadMap("unknown")).rejects.toThrow(); expect(mapReady("c:zzzzz99999")).toBe(false);
    vi.stubGlobal("fetch", answer({ name: "Neu", map: newMap() })); await expect(loadMap("c:zzzzz99999")).resolves.toBeTruthy();
  });
});

describe("map choice: what the rules get", () => {
  it("no map key for today's map, the object for a loaded one", async () => {
    const s = createSession(); s.map = "";
    expect(Object.keys(s.opts())).toEqual(["factions", "tactics", "probe", "alt"]);
    vi.stubGlobal("fetch", answer({ name: "Hof", map: newMap() })); const m = await loadMap("c:aaaaa11111");
    s.map = "c:aaaaa11111"; expect(s.opts().map).toBe(m);
  });
});
