import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-expect-error plain JS module without types
import { build } from "../tools/audio-index.mjs";

describe("audio index", () => {
  it("public/audio/index.json lists every file (run: node tools/audio-index.mjs)", () => {
    const saved = JSON.parse(readFileSync("public/audio/index.json", "utf8")) as { files: unknown[] };
    expect(saved.files).toEqual(build());
  });
});
