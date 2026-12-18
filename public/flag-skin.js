// flag-skin.js - the players' own flags in the picture (Bene 18.12.2026): one texture (the "atlas", left half = team 0, right half = team 1) holds the designs
// of both sides; the flags and banners on the houses (city3d.js) and the flags of the bases (models3d.js) take their picture from it. A side without a design
// keeps the plain team colour. setFlag(team, design) is called with what the browser knows: the own saved design and what the server says about the opponent.
import * as THREE from 'three';
import { drawDesign, FLAG_W, FLAG_H, flagRect } from './flag-design.js';

export const FLAGS = { key: ['', ''], design: [null, null], atlas: new THREE.Texture(), ver: 0 };
FLAGS.atlas.colorSpace = THREE.SRGBColorSpace; FLAGS.atlas.minFilter = FLAGS.atlas.magFilter = THREE.LinearFilter; FLAGS.atlas.generateMipmaps = false;
FLAGS.atlas.wrapS = FLAGS.atlas.wrapT = THREE.ClampToEdgeWrapping;
let cv = null;
const subs = new Set();
/** Called when a design appears, changes or goes away. Returns the function that removes the call. */
export const onFlags = (fn) => { subs.add(fn); return () => subs.delete(fn); };
/** Does this side have its own design? */
export const hasFlag = (team) => !!FLAGS.design[team];

/** Sets (or, with null, removes) the design of a side. Nothing happens when it is the same as before. */
export function setFlag(team, design) {
  if (team !== 0 && team !== 1) return;
  const key = design ? JSON.stringify(design) : '';
  if (FLAGS.key[team] === key) return;
  FLAGS.key[team] = key; FLAGS.design[team] = design || null;
  if (typeof document === 'undefined') return; // a test without a page: only the state
  if (!cv) { cv = document.createElement('canvas'); cv.width = FLAG_W * 2; cv.height = FLAG_H; FLAGS.atlas.image = cv; }
  const g = cv.getContext('2d');
  g.save(); g.beginPath(); g.rect(team * FLAG_W, 0, FLAG_W, FLAG_H); g.clip(); g.clearRect(team * FLAG_W, 0, FLAG_W, FLAG_H);
  if (design) { g.translate(team * FLAG_W, 0); drawDesign(g, design, FLAG_W, FLAG_H); }
  g.restore();
  FLAGS.atlas.needsUpdate = true; FLAGS.ver++;
  for (const fn of subs) fn(team);
}

export { flagRect };
