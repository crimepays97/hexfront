import { describe, expect, it } from "vitest";
// @ts-ignore browser module
import { markModel } from "../public/plaza-mark.js";
// @ts-ignore browser module
import { PLAZA } from "../public/plaza.js";

const z = (o: any) => ({ own: -1, take: -1, p: 0, lock: 0, both: false, ...o });
const ctx = { me: 0, lang: "de", names: ["Ada", "Bo"] };

describe("the mark over the statue", () => {
  it("is not there while nobody holds or takes the square", () => expect(markModel(z({}), 100, ctx)).toBeNull());
  it("names the side that takes it, also while the other one holds it", () => {
    expect(markModel(z({ take: 0, p: 0.4 }), 100, ctx)).toMatchObject({ owner: null, take: { side: 0, part: 0.4 }, say: "Du nimmst ein", lock: null });
    expect(markModel(z({ own: 0, take: 1, p: 0.4 }), 100, ctx)).toMatchObject({ owner: 0, take: { side: 1 }, say: "Bo nimmt ein", state: "take" });
    expect(markModel(z({ own: 0, take: 1, p: 0.4 }), 100, { ...ctx, moving: false })).toMatchObject({ say: "Bo: angehalten", state: "halt" });
  });
  it("shows the lock only while it lasts", () => {
    const lock = 100 + PLAZA.lock * 60;
    expect(markModel(z({ own: 1, lock }), 100, ctx)).toMatchObject({ owner: 1, lock: { left: PLAZA.lock, part: 1 }, take: null, say: "", state: "lock" });
    expect(markModel(z({ own: 1, lock }), lock, ctx)).toMatchObject({ owner: 1, lock: null, state: "own" });
  });
  it("says so when both sides stand on it", () => expect(markModel(z({ own: 1, take: 0, p: 0.5, both: true }), 100, ctx)).toMatchObject({ say: "Umkämpft", state: "both" }));
});
