// The soundtrack: a playlist that plays one track after the other and starts again. The radio in the top right corner
// (game.js) pauses it or skips to the next track. Every track is loaded when its turn comes (the next one a little ahead),
// so the first notes do not wait for all of them.
//   from/length (optional): the window [from, from + length] of a track that plays; without them the whole file plays. gain: levels the tracks to the same loudness (measured RMS against the first one).
const TRACKS = [
  { name: 'Main Theme', url: '/audio/soundtrack.m4a', gain: 1 }, // new mix (Bene 18.12.2026, 139 s): plays whole
  { name: 'When Diplomacy Fails', url: '/audio/diplomacy-fails.m4a', gain: 0.8 },
  { name: 'Frenemies', url: '/audio/frenemies.m4a', gain: 0.87 },
  { name: 'Krasny 01', url: '/audio/krasny-01.mp3', gain: 0.93 }, // RMS 0.121 against 0.112 of the Main Theme (measured 18.12.2026); the file is the MP3 as delivered (118 s)
];
/* the end of a match belongs to Frenemies: its piano outro runs from OUTRO.from to OUTRO.to (measured in the decoded file: from
   52.36 s on the drums are gone). The briefing loops what comes before, the closing scene (finale.js) puts the outro under its title. */
/** The start title (Bene 26.12.2026, V692): it opens the menu when the page is entered or reloaded, plays once and hands on to the playlist. Back from a match the menu starts the playlist from its top. */
export const MENU_TRACK = 'Krasny 01';
export const END_TRACK = 'Frenemies';
export const OUTRO = { from: 52.36, to: 71, hold: 5 }; // hold: seconds the title of the closing scene stands; the track is started so that it ends with it (Bene 17.12.2026), as loud under the title as before it (Bene 29.12.2026); the last chord comes at 69.9 and has died away at 71
const FADE = 0.8; // seconds of cross fade when the end of a match takes the radio over
const ARTIST = 'CRIMEPAYS97';
const MASTER = 0.49; // the master peaks near 0 dB; this keeps the loudness of the old track

export function createMusic() {
  let ac = null, master = null, quiet = null, quietTo = 0, started = false, level = 0, index = 0;
  let src = null, trackGain = null, startedAt = 0, offset = 0, paused = false, run = 0, menuOn = false, turn = 0, loopEnd = 0; // turn: length after which the current track goes round (0: it ends); loopEnd > 0: the track turns round there
  const buffers = new Map(), listeners = new Set();
  let intro = true; // the start title has not had its turn yet
  let endTimer = 0;
  let themeRun = -1; // the run of the Main Theme that the loading screen of a map started (theme): while it is the current one, the match that follows does not start the track anew
  /** fade: seconds in which the loudness glides to its new value (the showroom and the duel simulator, Bene 23.12.2026), 0 at once (slider, mute). */
  const apply = (fade = 0) => {
    if (!master) return;
    const g = master.gain, now = g.value, t = ac.currentTime, to = level * MASTER;
    g.cancelScheduledValues?.(t);
    if (fade) { g.setValueAtTime(now, t); g.linearRampToValueAtTime(to, t + fade); } else g.value = to;
  };
  /** The music goes out (`out` seconds) and comes back slowly (`back` seconds) once `hold` seconds are over; a second call in between only makes it longer. Works beside volume and pause, so neither is touched. */
  const hush = (hold, back, out = 0.35) => {
    if (!quiet) return;
    const t = ac.currentTime, g = quiet.gain; quietTo = Math.max(quietTo, t + hold);
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + out);
    g.setValueAtTime(0, Math.max(t + out, quietTo)); g.linearRampToValueAtTime(1, Math.max(t + out, quietTo) + back);
  };
  const unhush = (back = 1.5) => { if (!quiet || !quietTo) return; const t = ac.currentTime, g = quiet.gain; quietTo = 0; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(1, t + back); };
  const info = () => ({ name: TRACKS[index].name, artist: ARTIST, index, count: TRACKS.length, paused, on: started });
  const tell = () => listeners.forEach((f) => f(info()));
  const load = (i) => {
    if (!buffers.has(i)) buffers.set(i, fetch(TRACKS[i].url).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).catch((e) => { buffers.delete(i); throw e; }));
    return buffers.get(i);
  };
  const silence = (fade = 0) => {
    run++; // whatever is still loading or about to end belongs to a track that is no longer the current one
    if (!src) return;
    const old = src, g = trackGain.gain;
    src = null; old.onended = null;
    if (fade) { g.setValueAtTime(g.value, ac.currentTime); g.linearRampToValueAtTime(0, ac.currentTime + fade); }
    try { old.stop(ac.currentTime + fade); } catch { /* already over */ }
    if (!fade) old.disconnect();
  };
  /** moving: the position asked for runs on while the track is still loading */
  async function play(at = 0, fade = 0, moving = false) {
    const me = ++run, t = TRACKS[index], asked = ac.currentTime;
    let buffer;
    try { buffer = await load(index); } catch { started = false; return; } // try again on the next click
    if (me !== run) return;
    // a decoded track takes about 45 MB: only the one that plays stays, and the end track once it is there (26.12.2026)
    for (const i of buffers.keys()) if (i !== index && TRACKS[i].name !== END_TRACK) buffers.delete(i);
    const from = t.from ?? 0, length = t.length ?? buffer.duration - from;
    src = ac.createBufferSource();
    src.buffer = buffer;
    trackGain = ac.createGain();
    trackGain.gain.value = t.gain;
    if (fade) { trackGain.gain.setValueAtTime(0, ac.currentTime); trackGain.gain.linearRampToValueAtTime(t.gain, ac.currentTime + fade); }
    src.connect(trackGain); trackGain.connect(master);
    turn = loopEnd;
    offset = Math.min(at + (moving ? ac.currentTime - asked : 0), (turn || length) - 0.05);
    startedAt = ac.currentTime - offset;
    src.onended = () => { if (me === run && !paused) next(); };
    if (turn) { src.loop = true; src.loopStart = from; src.loopEnd = from + turn; src.start(0, from + offset); }
    else src.start(0, from + offset, length - offset);
    // the next track is fetched only shortly before this one ends (Ben 21.12.2026: no loading in advance; 3 to 4 MB each). A track that loops (the briefing) fetches none.
    if (me === run && TRACKS.length > 1 && !turn) setTimeout(() => me === run && load((index + 1) % TRACKS.length).catch(() => {}), Math.max(8, length - offset - 20) * 1000);
    if (!endTimer && TRACKS.length > 1) endTimer = setTimeout(() => { const i = TRACKS.findIndex((x) => x.name === END_TRACK); if (i >= 0) load(i).catch(() => {}); }, 100000); // the closing scene needs the end track: ready after about 100 s of the match
    tell();
  }
  function next() {
    index = (index + 1) % TRACKS.length;
    silence(); offset = 0; loopEnd = 0;
    if (paused) tell(); else play(0);
  }
  function prev() {
    index = (index + TRACKS.length - 1) % TRACKS.length;
    silence(); offset = 0; loopEnd = 0;
    if (paused) tell(); else play(0);
  }
  /** Puts the end track on at position `at`, with a cross fade; a paused radio stays paused and only remembers the place. */
  function cue(at, loop, moving) {
    const end = TRACKS.findIndex((t) => t.name === END_TRACK);
    if (!started) return;
    unhush(); // the end of the match has its own music
    silence(FADE); index = end; offset = at; loopEnd = loop;
    if (paused) tell(); else play(at, FADE, moving);
  }
  return {
    /** In the main menu (true) or in a match (false); only a change does anything. */
    menu(on) {
      if (on === menuOn) return;
      menuOn = on;
      if (!on && themeRun === run) { intro = false; return; } // the Main Theme of the loading screen plays on into the match
      index = on && intro ? TRACKS.findIndex((t) => t.name === MENU_TRACK) : 0; intro = false; offset = 0; loopEnd = 0;
      if (!started) return tell();
      silence(FADE);
      if (paused) tell(); else play(0, FADE);
    },
    /** The loading screen of a map is up (Bene 31.12.2026): the Main Theme from its start, with a cross fade. again: also when it already plays from an earlier loading screen
     *  (a new match is being set up); else that one plays on. A paused radio stays paused and only remembers the track. */
    theme(again = false) {
      if (!again && themeRun === run) return;
      index = 0; offset = 0; loopEnd = 0;
      if (!started) { themeRun = run + 1; return tell(); } // the first click starts the music with it
      unhush(); silence(FADE);
      if (paused) tell(); else play(0, FADE);
      themeRun = run;
    },
    /** The match is over: Frenemies from the start, going round before the outro for as long as the briefing takes. */
    endBriefing() { cue(0, OUTRO.from, false); },
    /** The closing scene begins and its title comes in `lead` seconds: the last `hold` seconds of the piano outro play under it. */
    endTitle(lead) { cue(Math.max(0, OUTRO.to - OUTRO.hold - lead), 0, true); },
    /** The end of the match was left early: the track plays on like any other. */
    endLeave() { if (started && loopEnd) { const at = (ac.currentTime - startedAt) % loopEnd; loopEnd = 0; if (paused) return; silence(FADE); play(at, FADE, true); } },
    /** Volume 0..1 (0 while muted), reached in `fade` seconds. */
    volume(v, fade = 0) { level = v; apply(fade); },
    /** Call from a user gesture with the running AudioContext; only the first call does anything. */
    async start(audio) {
      if (started || !audio) return;
      started = true; ac = audio;
      master = ac.createGain(); apply(); quiet = ac.createGain(); master.connect(quiet); quiet.connect(ac.destination);
      await play(0);
      this.playing = !!src;
    },
    hush, unhush,
    get hushed() { return quiet ? 1 - quiet.gain.value : 0; },
    /** Stops or goes on where it stopped. */
    toggle() {
      if (!started) return;
      if (paused) { paused = false; play(offset); } else { offset = ac.currentTime - startedAt; if (turn) offset %= turn; paused = true; silence(); tell(); }
    },
    /** The next track (also while paused: it then waits for the button). */
    next() { if (started) next(); },
    /** The track before (also while paused). */
    prev() { if (started) prev(); },
    /** f(info) on every change; called once at once. */
    onChange(f) { listeners.add(f); f(info()); return () => listeners.delete(f); },
    info,
    playing: false,
  };
}
