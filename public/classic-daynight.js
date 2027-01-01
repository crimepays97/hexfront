// classic-daynight.js - the new Classic surface follows the day of the map: at night body.cu gets cu-night (the night values live in classic-tokens.css).
// Looks only. It reads the night share the sky is painted with (day-cycle.js SKYU.uNight, 0 by day and on maps or views without the cycle).
export const NIGHT_AT = 0.25; // share of night at which the surface turns, about 20:36 on the map: one switch, no grey mix in between

export function applyNight(body, night) {
  body.classList.toggle('cu-night', body.classList.contains('cu') && night >= NIGHT_AT);
}

if (typeof document !== 'undefined') {
  let sky = null, asked = false;
  setInterval(() => {
    const body = document.body;
    // loaded only once the new surface is up: day-cycle.js pulls in three.js, which the menu must not wait for
    if (!asked && body.classList.contains('cu')) { asked = true; import('./day-cycle.js').then((m) => { sky = m.SKYU; }, () => { asked = false; }); }
    applyNight(body, sky ? sky.uNight.value : 0);
  }, 500);
}
