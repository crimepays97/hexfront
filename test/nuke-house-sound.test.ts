import { afterEach, describe, expect, it, vi } from "vitest";
import { HOUSE, hushNuke, playNukeHouse, preloadNuke } from "../public/nuke-sfx.js";

// A little AudioContext that writes down which recording starts, how fast and how loud.
const started: any[] = [];
const param = (value = 1) => ({ value, setValueAtTime(v: number) { this.value = v; }, linearRampToValueAtTime() {} });
const ac: any = {
  currentTime: 0, n: 0,
  decodeAudioData: async (a: any) => ({ url: a.url, sampleRate: 100, getChannelData: () => new Float32Array([0, 0.5]) }),
  createStereoPanner: () => ({ pan: param(0), connect() {} }), createGain: () => ({ gain: param(), connect() {} }),
  createBufferSource: () => { const s: any = { playbackRate: param(), connect() {}, start() { started.push(s); }, stop() {} }; return s; },
};
describe("the houses the blast wave blows down (Bene 22.12.2026)", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("plays at most HOUSE.max of a hundred, apart from each other, never the same recording twice in a row", async () => {
    vi.stubGlobal("fetch", async (url: string) => ({ arrayBuffer: async () => ({ url }) }));
    expect(playNukeHouse(ac, {} as any)).toBe(false); // nothing loaded yet: the caller plays the old sound
    preloadNuke(ac); await new Promise((r) => setTimeout(r, 20));
    for (let i = 0; i < 100; i++) { ac.currentTime = 1 + i * 0.016; expect(playNukeHouse(ac, {} as any, i / 50 - 1)).toBe(true); }
    expect(started.length).toBe(HOUSE.max);
    for (let i = 1; i < started.length; i++) expect(started[i].buffer.url).not.toBe(started[i - 1].buffer.url);
    for (const s of started) s.onended(); // over: the next bomb is heard again
    ac.currentTime = 30; playNukeHouse(ac, {} as any); expect(started.length).toBe(HOUSE.max + 1);
    hushNuke();
  });
});
