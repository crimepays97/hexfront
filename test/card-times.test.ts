// Every card on the admin page carries the time it was created and the time of its last change (Ben 19.12.2026), shown on the card.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const cards: any[] = JSON.parse(readFileSync(new URL("../public/changes.json", import.meta.url), "utf8")).items;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

describe("card times", () => {
  it("every card has created and updated as ISO time with zone, updated not before created", () => {
    for (const c of cards) {
      expect(ISO.test(c.created), c.id + " created").toBe(true);
      expect(ISO.test(c.updated), c.id + " updated").toBe(true);
      expect(Date.parse(c.updated) >= Date.parse(c.created), c.id + " updated >= created").toBe(true);
    }
  });
});
