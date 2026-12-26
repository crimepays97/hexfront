import { describe, it, expect, vi, afterEach } from 'vitest';
// @ts-ignore
import { createMusic, OUTRO } from '../public/music.js';

const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} });
function fakeAudio() {
  const started: any[] = [];
  const ac = {
    currentTime: 0, destination: {},
    createGain: () => ({ gain: param(), connect() {} }),
    createBufferSource() {
      const s: any = { loop: false, connect() {}, disconnect() {}, stop() {}, start(_w: number, at: number) { s.at = at; started.push(s); } };
      return s;
    },
    decodeAudioData: async () => ({ duration: 71.9 }),
  };
  return { ac, started };
}
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('music at the end of a match', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('loops Frenemies before the outro, then starts the outro with the title', async () => {
    vi.stubGlobal('fetch', async () => ({ arrayBuffer: async () => new ArrayBuffer(1) }));
    const { ac, started } = fakeAudio();
    const m = createMusic();
    await m.start(ac);
    m.endBriefing(); await settle();
    let s = started.at(-1);
    expect(m.info().name).toBe('Frenemies');
    expect(s.loop).toBe(true);
    expect(s.loopEnd).toBeCloseTo(OUTRO.from);
    ac.currentTime = 100; // a briefing longer than the track
    m.endTitle(8.9); await settle();
    s = started.at(-1);
    expect(s.loop).toBe(false);
    expect(s.at).toBeCloseTo(OUTRO.to - OUTRO.hold - 8.9);
  });
});

describe('music of the main menu (V585)', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('plays Krasny 01 once as the start title; the playlist starts from its top with the match and back in the menu', async () => {
    vi.stubGlobal('fetch', async () => ({ arrayBuffer: async () => new ArrayBuffer(1) }));
    const { ac, started } = fakeAudio(), m = createMusic();
    m.menu(true); await m.start(ac);
    expect(m.info().name).toBe('Krasny 01'); expect(!!started.at(-1).loop).toBe(false); // the start title, once
    m.menu(true); await settle(); expect(started.length).toBe(1);
    m.menu(false); await settle();
    expect(m.info().name).toBe('Main Theme'); expect(started.at(-1).loop).toBe(false);
    m.endBriefing(); await settle(); m.endTitle(1); await settle(); started.at(-1).onended(); await settle();
    expect(m.info().name).toBe('Krasny 01'); expect(started.at(-1).loop).toBe(false); // after Frenemies, on the statistics page
    m.menu(true); await settle(); expect(m.info().name).toBe('Main Theme'); expect(!!started.at(-1).loop).toBe(false);
  });
});
