// perf.js - performance mode (options): no smoke, no dust, no tyre tracks, wheels and tracks stand still. Looks only.
export const PERF = { on: false };
/** High-quality mode (options, Ben 18.12.2026): the opposite of the performance mode, the two exclude each other. Sharper picture (pixel ratio up to 2.5, 4x multisampling), full anisotropic filtering on every texture; models and textures may bring a richer variant when `HQ.on` (docs/packages/hq-texturen.md). Looks only, never the rules. */
export const HQ = { on: false };
/** Blood on the field (options, Bene 22.12.2026): pools under the fallen and the beheading of the biker's victims. Looks only. */
/** Options, Graphics: the shimmer of the units on the ground under them (team-glow.js; Bene 30.12.2026). */
export const FLOOR_GLOW = { on: (() => { try { return localStorage.getItem('wf_floorglow') !== '0'; } catch (e) { return true; } })() };
export const BLOOD = { on: (() => { try { return localStorage.getItem('wf_blood') !== '0'; } catch (e) { return true; } })() };
