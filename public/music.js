// The soundtrack, looped without a seam. The file holds a bit more than one period of the
// piece, so the window [LEAD, LEAD + LENGTH] repeats cleanly despite the encoder's padding.
const URL_ = '/audio/soundtrack.m4a';
const LEAD = 1;
const LENGTH = 124.55175;
const GAIN = 0.49; // the master peaks near 0 dB; this keeps the loudness of the old track

export function createMusic() {
  let gain = null, started = false, level = 0;
  const apply = () => { if (gain) gain.gain.value = level * GAIN; };
  return {
    /** Volume 0..1 (0 while muted). */
    volume(v) { level = v; apply(); },
    /** Call from a user gesture with the running AudioContext; only the first call does anything. */
    async start(ac) {
      if (started || !ac) return;
      started = true;
      try {
        const buffer = await ac.decodeAudioData(await (await fetch(URL_)).arrayBuffer());
        const src = ac.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.loopStart = LEAD;
        src.loopEnd = LEAD + LENGTH;
        gain = ac.createGain();
        apply();
        src.connect(gain);
        gain.connect(ac.destination);
        src.start(0, 0.05);
        this.playing = true;
      } catch (e) {
        started = false; // try again on the next click
      }
    },
    playing: false,
  };
}
