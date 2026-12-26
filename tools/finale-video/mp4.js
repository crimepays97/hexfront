// mp4.js - packs H.264 and AAC packets of the browser's encoders into one ordinary MP4 file (no B frames, one chunk per track piece).
const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const u32 = (...v) => { const o = new Uint8Array(v.length * 4), d = new DataView(o.buffer); v.forEach((x, i) => d.setUint32(i * 4, x >>> 0)); return o; };
const u16 = (...v) => { const o = new Uint8Array(v.length * 2), d = new DataView(o.buffer); v.forEach((x, i) => d.setUint16(i * 2, x)); return o; };
const str = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)), box = (t, ...b) => { const c = cat(...b); return cat(u32(c.length + 8), str(t), c); }, full = (t, f, ...b) => box(t, u32(f), ...b);
const MAT = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
/** v: { w, h, fps, desc, s: [{ d, key }] }, a: { rate, desc, s: [{ d }] } -> Uint8Array */
export function mp4(v, a) {
  const G = 30, chunks = []; // interleaved in half-second pieces, so that players need not jump
  const per = Math.max(1, Math.round(v.fps / 2)), nA = (k) => Math.round(k * a.rate / 1024 / 2); for (let k = 0; k * per < v.s.length || nA(k) < a.s.length; k++) { chunks.push({ t: 0, s: v.s.slice(k * per, (k + 1) * per) }); chunks.push({ t: 1, s: a.s.slice(nA(k), nA(k + 1)) }); }
  const list = chunks.filter((c) => c.s.length), ftyp = box('ftyp', str('isom'), u32(0x200), str('isomiso2avc1mp41')), TS = 1000, durV = Math.round(v.s.length / v.fps * TS), durA = Math.round(a.s.length * 1024 / a.rate * TS);
  const moov = (base) => {
    let p = base; const off = [[], []], cnt = [[], []]; for (const c of list) { off[c.t].push(p); cnt[c.t].push(c.s.length); p += c.s.reduce((s, x) => s + x.d.length, 0); }
    const stsc = (n) => { const e = []; n.forEach((x, i) => { if (!i || x !== n[i - 1]) e.push(i + 1, x, 1); }); return full('stsc', 0, u32(e.length / 3, ...e)); };
    const trak = (id, dur, ts, mdur, w, h, hd, hn, mh, entry, delta, S, k) => box('trak', full('tkhd', 3, u32(0, 0, id, 0, dur, 0, 0), u16(0, 0, id === 2 ? 0x100 : 0, 0), MAT, u32(w << 16, h << 16)), box('mdia', full('mdhd', 0, u32(0, 0, ts, mdur), u16(0x55c4, 0)), full('hdlr', 0, u32(0), str(hd), u32(0, 0, 0), str(hn + '\0')), box('minf', mh, box('dinf', full('dref', 0, u32(1), full('url ', 1))), box('stbl', full('stsd', 0, u32(1), entry), full('stts', 0, u32(1, S.length, delta)), ...(id === 1 ? [full('stss', 0, u32(S.filter((x) => x.key).length, ...S.map((x, i) => (x.key ? i + 1 : 0)).filter(Boolean)))] : []), stsc(cnt[k]), full('stsz', 0, u32(0, S.length, ...S.map((x) => x.d.length))), full('stco', 0, u32(off[k].length, ...off[k]))))));
    const avc1 = box('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(v.w, v.h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(0x18, 0xffff), box('avcC', v.desc), box('colr', str('nclx'), u16(1, 1, 1), new Uint8Array([0])));
    const L = (t, ...b) => { const c = cat(...b); return cat(new Uint8Array([t, 0x80, 0x80, 0x80, c.length]), c); }, esds = full('esds', 0, L(3, u16(2), new Uint8Array([0]), L(4, new Uint8Array([0x40, 0x15, 0, 0, 0]), u32(192000, 192000), L(5, a.desc)), L(6, new Uint8Array([2]))));
    const mp4a = box('mp4a', u32(0), u16(0, 1), u32(0, 0), u16(2, 16, 0, 0), u32(a.rate * 65536), esds);
    return box('moov', full('mvhd', 0, u32(0, 0, TS, Math.max(durV, durA), 0x10000), u16(0x100, 0), u32(0, 0), MAT, u32(0, 0, 0, 0, 0, 0, 3)), trak(1, durV, v.fps * 256, v.s.length * 256, v.w, v.h, 'vide', 'Video', full('vmhd', 1, u32(0, 0)), avc1, 256, v.s, 0), trak(2, durA, a.rate, a.s.length * 1024, 0, 0, 'soun', 'Audio', full('smhd', 0, u32(0)), mp4a, 1024, a.s, 1));
  };
  const size = moov(0).length, data = cat(...list.flatMap((c) => c.s.map((x) => x.d))); return cat(ftyp, moov(ftyp.length + size + 8), u32(data.length + 8), str('mdat'), data);
}
