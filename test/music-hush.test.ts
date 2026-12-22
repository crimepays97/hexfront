import { afterEach, describe, expect, it, vi } from "vitest";
import { createMusic } from "../public/music.js";

// A little AudioContext: only the gains matter, every automation call is written down.
const fake = () => {
  const gains: any[] = [];
  const gain = () => { const g: any = { calls: [] as any[], value: 1 }; for (const k of ["setValueAtTime", "linearRampToValueAtTime", "cancelScheduledValues"]) g[k] = (...a: number[]) => { g.calls.push([k, ...a]); }; const n = { gain: g, connect() {} }; gains.push(n); return n; };
  const ac: any = { currentTime: 10, destination: {}, createGain: gain, createBufferSource: () => ({ connect() {}, start() {}, stop() {}, disconnect() {} }), decodeAudioData: async () => ({ duration: 100 }) };
  return { ac, gains };
};
const ramps = (g: any) => g.calls.filter((c: any) => c[0] === "linearRampToValueAtTime").map((c: any) => c.slice(1));

describe("the music around the atomic bomb (Bene 22.12.2026)", () => {
  afterEach(() => vi.unstubAllGlobals());
  const make = async () => {
    vi.stubGlobal("fetch", async () => ({ arrayBuffer: async () => new ArrayBuffer(0) }));
    vi.useFakeTimers();
    const { ac, gains } = fake(), m: any = createMusic();
    m.volume(0.5); await m.start(ac); vi.useRealTimers();
    return { ac, m, quiet: gains[1].gain, master: gains[0].gain };
  };
  it("goes out at once and comes back slowly after the hold; the volume stays untouched", async () => {
    const { m, quiet, master } = await make(), v = master.value;
    m.hush(11, 8);
    expect(ramps(quiet)).toEqual([[0, 10.35], [1, 29]]);
    expect(master.value).toBe(v);
  });
  it("a second bomb makes the silence longer, never shorter", async () => {
    const { ac, m, quiet } = await make();
    m.hush(11, 8); ac.currentTime = 12; quiet.calls.length = 0;
    m.hush(2, 8);
    expect(ramps(quiet).at(-1)).toEqual([1, 29]);
  });
  it("does nothing while the music has not started", () => { expect(() => (createMusic() as any).hush(5, 5)).not.toThrow(); });
});
