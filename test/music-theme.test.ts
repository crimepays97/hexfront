// The Main Theme and the loading screen of a map (Bene 31.12.2026): the screen always starts the track from its beginning, and the match that follows does not start it anew.
import { afterEach, describe, expect, it, vi } from "vitest";
// @ts-ignore
import { createMusic } from "../public/music.js";

const fake = () => {
  const starts: number[] = [];
  const gain = () => { const g: any = { value: 1 }; for (const k of ["setValueAtTime", "linearRampToValueAtTime", "cancelScheduledValues"]) g[k] = () => {}; return { gain: g, connect() {} }; };
  const ac: any = { currentTime: 10, destination: {}, createGain: gain, createBufferSource: () => ({ connect() {}, start(_w: number, at: number) { starts.push(at); }, stop() {}, disconnect() {} }), decodeAudioData: async () => ({ duration: 120 }) };
  return { ac, starts };
};
const tick = () => new Promise((f) => setTimeout(f, 0));

describe("the Main Theme on the loading screen of a map", () => {
  afterEach(() => vi.unstubAllGlobals());
  const make = async () => {
    vi.stubGlobal("fetch", async () => ({ arrayBuffer: async () => new ArrayBuffer(0) }));
    const { ac, starts } = fake(), m: any = createMusic();
    m.menu(true); m.volume(0.5); await m.start(ac); await tick();
    return { ac, m, starts };
  };
  it("the menu plays its start title; the loading screen puts the Main Theme on from its beginning", async () => {
    const { m, starts } = await make();
    expect(m.info().name).toBe("Krasny 01");
    m.theme(true); await tick();
    expect(m.info().name).toBe("Main Theme"); expect(starts.at(-1)).toBe(0); expect(starts.length).toBe(2);
  });
  it("the later screens of the same match and the match itself let it play on", async () => {
    const { m, starts } = await make();
    m.theme(true); await tick(); const n = starts.length;
    m.theme(); m.theme(); m.menu(false); await tick();
    expect(starts.length).toBe(n); expect(m.info().name).toBe("Main Theme");
  });
  it("a new match set up from the menu starts it again; so does a screen after another track came on", async () => {
    const { m, starts } = await make();
    m.theme(true); await tick(); const n = starts.length;
    m.theme(true); await tick(); expect(starts.length).toBe(n + 1);
    m.next(); await tick(); expect(m.info().name).not.toBe("Main Theme");
    m.theme(); await tick(); expect(m.info().name).toBe("Main Theme"); expect(starts.at(-1)).toBe(0);
  });
  it("without a loading screen the match starts the playlist as before; back in the menu too", async () => {
    const { m, starts } = await make(), n = starts.length;
    m.menu(false); await tick(); expect(starts.length).toBe(n + 1); expect(m.info().name).toBe("Main Theme");
    m.theme(); await tick(); m.menu(true); await tick(); expect(starts.length).toBe(n + 3);
  });
  it("a paused radio stays silent and remembers the track; before the first click nothing plays", async () => {
    const { m, starts } = await make();
    m.toggle(); const n = starts.length;
    m.theme(true); await tick(); expect(starts.length).toBe(n); expect(m.info().name).toBe("Main Theme"); expect(m.info().paused).toBe(true);
    const { ac, starts: s2 } = fake(), cold: any = createMusic();
    cold.menu(true); cold.theme(true); expect(s2.length).toBe(0);
    await cold.start(ac); await tick(); expect(cold.info().name).toBe("Main Theme"); const k = s2.length;
    cold.menu(false); await tick(); expect(s2.length).toBe(k);
  });
});
