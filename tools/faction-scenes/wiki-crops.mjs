// wiki-crops.mjs - cuts the tiles (public/img/wiki/<faction>.webp, 640 x 960) and banners (banner/<faction>.webp, 1920 x 420) of the wiki out of the pictures of the main menu. Run it after rendering one of those again: node tools/faction-scenes/wiki-crops.mjs
import sharp from 'sharp';
const P = new URL('../../public/img/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), src = (n) => sharp(`${P}show/${n}.avif`);
const TILE = { cartel: ['cartel14', 0.58], freedom: ['freedom9', 0.31] }, BANNER = { aegis: ['aegis1', 0.45], freedom: ['freedom11', 0.328] }; // picture, left (tile) or upper (banner) edge as a share
for (const [f, [n, x]] of Object.entries(TILE)) await src(n).extract({ left: Math.round(2560 * x), top: 0, width: 960, height: 1440 }).resize(640, 960).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(`${P}wiki/${f}.webp`);
for (const [f, [n, y]] of Object.entries(BANNER)) await src(n).extract({ left: 0, top: Math.round(1440 * y), width: 2560, height: 560 }).resize(1920, 420).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(`${P}wiki/banner/${f}.webp`);
