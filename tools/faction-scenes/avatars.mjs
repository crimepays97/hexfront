// avatars.mjs - cuts the profile pictures (public/img/avatar/<key>.webp, 240 x 256, the frame of the commander badge) out of the unit scenes.
// First BIG=1 node tools/faction-scenes/cards.mjs <base url> <folder> <keys of CUT>, then node tools/faction-scenes/avatars.mjs <folder>
import sharp from 'sharp'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/img/avatar'), dir = process.argv[2];
const CUT = { ak: [50, 60, 250], gl: [45, 60, 250], mas: [190, 60, 350], dro: [215, 85, 350], eli: [45, 90, 250], flame: [40, 50, 280], snk: [40, 40, 260], zar: [165, 105, 350], bos: [30, 50, 270], uzi: [30, 45, 260], fco: [0, 40, 260], bik: [170, 40, 330], gue: [45, 40, 260], mol: [80, 60, 340], gur: [150, 50, 320], rkt: [60, 30, 320] }; // left, top, width in the 640 x 600 scene
fs.mkdirSync(out, { recursive: true });
for (const [k, [left, top, width]] of Object.entries(CUT)) await sharp(path.join(dir, k + '.webp')).extract({ left, top, width, height: Math.round(width / 0.9375) }).resize(240, 256).linear(k === 'eli' ? 1.15 : 1, 0).webp({ quality: 88 }).toFile(path.join(out, k + '.webp'));
