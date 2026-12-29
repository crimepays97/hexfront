// @ts-nocheck
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { holdNukeWarning, playNukeWarning, preloadNukeWarning } from "../public/nuke-sfx.js";

// no warning signals while the match stands still for the situation cards (Bene 29.12.2026)
describe("warnings during the choice of the situation cards", () => {
  it("the siren of the atomic bomb stops where it is and goes on afterwards", async () => {
    const made = [], node = () => ({ gain: { value: 1 }, connect() {} });
    const ac = { currentTime: 0, decodeAudioData: async () => ({ getChannelData: () => new Float32Array(4), sampleRate: 4 }), createGain: () => { const g = node(); made.push(g); return g; },
      createBufferSource: () => { const s = { playbackRate: { value: 1 }, connect() {}, start() {} }; made.push(s); return s; } };
    globalThis.fetch = async () => ({ arrayBuffer: async () => new ArrayBuffer(0) });
    preloadNukeWarning(ac); await new Promise((r) => setTimeout(r, 5));
    expect(playNukeWarning(ac, {}, 0.8)).toBe(true); const [s, g] = made;
    holdNukeWarning(false); expect([s.playbackRate.value, g.gain.value]).toEqual([1, 0.8]);
    holdNukeWarning(true); holdNukeWarning(true); expect([s.playbackRate.value, g.gain.value]).toEqual([0, 0]);
    holdNukeWarning(false); expect([s.playbackRate.value, g.gain.value]).toEqual([1, 0.8]);
  });
  it("the page skips the oil alarm and the news of attacks while b.hold is set", () => {
    const g = readFileSync("public/game.js", "utf8");
    expect(g).toMatch(/if\(b\.hold\)warnStill\(\);else\{[^}]*msg\('dry'\)[^}]*dryWatch\(b\)/);
    expect(g.indexOf("if(b.hold)return;/* the cards */")).toBeLessThan(g.indexOf("alertStep(ALMEM"));
  });
});
