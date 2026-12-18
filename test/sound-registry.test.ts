import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { scan } from "../tools/sound-scan.mjs";
// @ts-expect-error plain JS module without types
import { REGISTRY, GROUPS } from "../public/sound-registry.js";
import { existsSync } from "node:fs";

type E = { key: string; fn: string; group: string; kind: string; file?: string; ev?: boolean; de: string; en: string };
const reg = REGISTRY as E[];
const r = scan() as { sfx: Record<string, string>; ui: Record<string, string> };

describe("sound registry", () => {
  it("lists every sfx() key with the measured kind", () => {
    expect(Object.keys(r.sfx).length).toBeGreaterThan(40);
    for (const [k, kind] of Object.entries(r.sfx)) {
      const e = reg.find((x) => x.fn === "sfx" && x.key === k);
      expect(e, `sfx key '${k}' missing in public/sound-registry.js`).toBeTruthy();
      expect(e!.kind, `kind of sfx '${k}'`).toBe(kind);
    }
  });
  it("lists every uiSnd() key", () => {
    for (const k of Object.keys(r.ui)) expect(reg.some((x) => x.fn === "ui" && x.key === k), `ui key '${k}' missing`).toBe(true);
  });
  it("has no entry that game.js does not know (except events)", () => {
    for (const e of reg) if (!e.ev) expect(e.key in (e.fn === "ui" ? r.ui : r.sfx), `${e.fn}:${e.key} not in game.js`).toBe(true);
  });
  it("has unique channels, known groups, both languages", () => {
    const ids = reg.map((e) => `${e.fn}:${e.key}`);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of reg) { expect(GROUPS.some((g: { id: string }) => g.id === e.group)).toBe(true); expect(e.de && e.en).toBeTruthy(); }
  });
  it("points every sample to an existing file", () => {
    for (const e of reg) if (e.kind === "sample") expect(existsSync(`public/audio/${e.file}`), `${e.key}: ${e.file}`).toBe(true);
  });
});
