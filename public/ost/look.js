// ost/look.js - the weather and the film look of the world "Ost" in one place, so that the style probe (ost-lab.js) and the match (ost-world.js, render3d.js) can never
// drift apart: both read these numbers. Pure data, no three.
// Bene 30.12.2026: the map was too foggy and too grey. It may look deserted and moody, but with colour in it: so less than half the fog and the mist, a stronger low sun against
// a weaker sky (deeper shadows, warmer walls), more saturation and more contrast. The sky stays overcast.
export const LOOK = {
  air: 0xa6aaa6, // the colour of the air: sky near the horizon, fog, far distance
  fog: [0.002, 0.06, 0.00019], // fog: thickness near the ground, how fast it thins with height (per metre), the thin haze everywhere
  mist: 0.4, // the banks of mist in the low places: their density, 1 = as thick as in the first probe
  sunCol: 0xffe4c2, sun: 1.85, // the low sun behind the clouds
  sky: 0xb4bfca, earth: 0x4b4439, hemi: 1.15, // the light of the sky and what the ground throws back
  env: 0.55, // how strongly the sky mirrors in what shines
  exposure: 1.12, // the fog used to add light to everything; with less of it the picture is exposed a little longer
  sat: 1.14, contrast: 1.14, pivot: 0.46, // the film look, on the finished picture: colour (1 = as lit), contrast about the brightness `pivot`
};
/** The numbers as GLSL floats. */
export const glf = (v) => (Number.isInteger(v) ? v + '.' : String(v));
