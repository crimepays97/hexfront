// ost/mats.js - the materials the world "Ost" is built from, for the style probe (ost-lab.js) and for the game (ost-world.js) alike.
import * as THREE from 'three';
import { rng } from './kit.js';
import { plainTex } from './tex.js';

/** The photos of ground and walls that have to be loaded first (tex.js loadPhotos). */
export const PHOTOS = ['dryGrass', 'mud', 'forest', 'gravel', 'slabs', 'oldAsphalt', 'field', 'concrete', 'brick', 'steel', 'planks', 'asphalt', 'rubble', 'cracked'];
export const std = (map, o = {}) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, ...o });
export const makeMats = () => ({
  concrete: std(plainTex('concrete', '#8e8c85')), curb: std(plainTex('concrete', '#5f5e5a')), brickRed: std(plainTex('brick', '#80503f', { strength: 0.9 })), brickSil: std(plainTex('brick', '#a39e92')),
  paint: std(plainTex('concrete', '#c9c7c0', { strength: 0.3 }), { roughness: 0.72 }), rust: std(plainTex('steel', '#6b4732', { strength: 0.9, draw: (c, n) => { const r = rng(5); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '120,62,30' : '40,28,22'},${0.1 + r() * 0.25})`; c.beginPath(); c.arc(r() * n, r() * n, 6 + r() * 40, 0, 7); c.fill(); } } }), { roughness: 0.85 }),
  wood: std(plainTex('planks', '#6a5a49')), slate: std(plainTex('concrete', '#62625f', { strength: 0.3, draw: (c, n) => { c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 3; for (let x = 0; x < n; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, n); c.stroke(); } c.strokeStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < n; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(n, y); c.stroke(); } const r = rng(3); for (let i = 0; i < 26; i++) { const x = r() * n, g = c.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(40,46,34,0)'); g.addColorStop(1, `rgba(40,46,34,${0.1 + r() * 0.25})`); c.fillStyle = g; c.fillRect(x, 0, 8 + r() * 30, n); } } })),
  roofTar: std(plainTex('oldAsphalt', '#3c3c3d', { draw: (c, n) => { const r = rng(9); c.strokeStyle = 'rgba(8,8,8,.6)'; c.lineWidth = 4; for (let y = 0; y < n; y += 73) { c.beginPath(); c.moveTo(0, y); c.lineTo(n, y); c.stroke(); } for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '20,20,21' : '74,74,72'},${0.3 + r() * 0.3})`; c.fillRect(r() * n, r() * n, 30 + r() * 120, 20 + r() * 70); } } }), { roughness: 0.75 }),
  steelGreen: std(plainTex('steel', '#59655c', { strength: 0.8, draw: (c, n) => { const r = rng(15); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${r() < 0.6 ? '112,60,32' : '38,30,24'},${0.12 + r() * 0.3})`; c.beginPath(); c.arc(r() * n, r() * n, 4 + r() * 30, 0, 7); c.fill(); } } }), { roughness: 0.8 }), // old bridge paint with the rust coming through
  glass: new THREE.MeshStandardMaterial({ color: '#1a2126', roughness: 0.12, metalness: 0.7, vertexColors: true }),
});
