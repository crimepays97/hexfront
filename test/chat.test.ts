// The text chat (public/chat.js): what the room makes of a line. The real GameRoom over an in-memory storage.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));
import { GameRoom } from "../src/game-room";
// @ts-ignore plain JS module
import { chatSpot } from "../public/chat.js";
type Any = any; // eslint-disable-line

async function room() {
  const m = new Map<string, Any>(), sockets: Any[] = [];
  const put = vi.fn(async (k: Any, v?: Any) => { for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) m.set(a as string, structuredClone(b)); });
  const storage = { get: async (k: string) => structuredClone(m.get(k)), put, delete: async () => {}, setAlarm: async () => {}, deleteAlarm: async () => {} };
  const env: Any = { STATS: { idFromName: () => 0, get: () => ({ rating: async () => ({ rating: 1000 }), pairCount: async () => 0 }) } };
  const r = new (GameRoom as Any)({ storage, id: { toString: () => "room" }, waitUntil: () => {}, getWebSockets: () => sockets }, env) as GameRoom;
  const join = async (name: string) => {
    let att: Any = { seat: null };
    const ws = { readyState: 1, sent: [] as Any[], send: (t: string) => { ws.sent.push(JSON.parse(t)); }, close: () => {}, serializeAttachment: (a: Any) => { att = a; }, deserializeAttachment: () => att };
    sockets.push(ws); await r.webSocketMessage(ws as Any, JSON.stringify({ type: "join", name, alt: true }));
    return { lines: () => ws.sent.filter((x) => x.type === "chat"), errors: () => ws.sent.filter((x) => x.type === "error"), say: (text: unknown) => r.webSocketMessage(ws as Any, JSON.stringify({ type: "chat", text })) };
  };
  return { a: await join("Ada"), b: await join("Bob"), c: await join("Cleo"), put };
}

describe("text chat", () => {
  beforeEach(() => { vi.stubGlobal("WebSocket", { READY_STATE_OPEN: 1 }); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("a line reaches both players, with the name and seat the server knows, and is not stored", async () => {
    const { a, b, put } = await room(); put.mockClear();
    await a.say("  Viel Glück!  ");
    const line = { type: "chat", seat: 0, name: "Ada", text: "Viel Glück!" };
    expect(a.lines()).toEqual([line]); expect(b.lines()).toEqual([line]); expect(put).not.toHaveBeenCalled();
  });
  it("cuts long lines, drops control and direction marks, ignores empty and wrong ones", async () => {
    const { a, b } = await room();
    await a.say("x".repeat(500)); await a.say("a\n\u202eb\u0000c"); await a.say("   "); await a.say(5); await a.say({});
    expect(b.lines().map((l) => l.text)).toEqual(["x".repeat(160), "a b c"]); expect(a.errors()).toEqual([]);
  });
  it("at most eight lines in ten seconds; a spectator writes nothing", async () => {
    const { a, b, c } = await room();
    for (let i = 0; i < 12; i++) await a.say(`n${i}`);
    expect(b.lines()).toHaveLength(8);
    vi.advanceTimersByTime(10_001); await a.say("wieder"); expect(b.lines()).toHaveLength(9);
    await c.say("hallo"); expect(b.lines()).toHaveLength(9);
  });
});

describe("where the chat stands", () => {
  const box = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height });
  const hits = (a: Any, b: Any) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  it("is always above the money and never on the situation cards", () => {
    for (const [w, h] of [[1280, 720], [1440, 810], [1600, 900], [1920, 1080], [2560, 1440]]) for (const top of [h - 456, h - 380]) {
      const money = box(9, top, 303, 168);
      for (const cards of [null, box(12, 150, 120, 80), box(12, 150, 120, 168), box(12, 150, 120, 256), box(12, 150, 182, 124), box(12, 150, 182, 189)]) {
        const p = chatSpot(money, cards, w, h), low = h - p.bottom, chat = { left: p.left, right: p.left + 300, bottom: low, top: low - 34 - p.log };
        expect(chat.bottom).toBeLessThanOrEqual(money.top - 8); expect(p.log).toBeGreaterThanOrEqual(24); expect(cards && hits(chat, cards)).toBeFalsy();
      }
    }
  });
});
