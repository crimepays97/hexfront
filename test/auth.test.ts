import { describe, expect, it } from "vitest";
import { signSession, verifySession } from "../src/auth";

const user = { uid: "d123456", name: "Ben", avatar: null };

describe("Sitzungs-Cookie", () => {
  it("gueltiges Token ergibt den Nutzer", async () => {
    const t = await signSession("geheim", user);
    expect(await verifySession("geheim", t)).toEqual(user);
  });
  it("veraenderter Inhalt oder falsches Geheimnis wird abgelehnt", async () => {
    const t = await signSession("geheim", user);
    const [body, sig] = t.split(".");
    const forged = btoa(JSON.stringify({ ...user, uid: "d999", exp: Date.now() + 1e9 })).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    expect(await verifySession("geheim", `${forged}.${sig}`)).toBeNull();
    expect(await verifySession("anders", t)).toBeNull();
    expect(await verifySession("geheim", body)).toBeNull();
    expect(await verifySession("geheim", "")).toBeNull();
    expect(await verifySession(undefined, t)).toBeNull();
  });
  it("abgelaufenes Token wird abgelehnt", async () => {
    const t = await signSession("geheim", user, Date.now() - 181 * 24 * 3600 * 1000);
    expect(await verifySession("geheim", t)).toBeNull();
  });
});
