// Main-menu background slideshow (Bene 22.12.2026, V544): 40 action scenes (10 per faction, 1600x900 WebP in img/show/, about 23 KB each; `node tools/faction-scenes/show-webp.mjs` encodes them)
// crossfade slowly with a Ken-Burns drift behind the menu. Not for automated browsers (unless ?start); ?noshow switches it off.
const PER = 10;
export const SHOW_FILES = [];
for (const f of ['aegis', 'cartel', 'krasny', 'freedom']) for (let i = 1; i <= PER; i++) SHOW_FILES.push(`/img/show/${f}${i}.webp`);

const HOLD = 9000; // ms per picture

// the order alternates between the four factions and is new for every visit; a picture never repeats before the others were shown
export function showOrder(rand = Math.random) {
  const by = [0, 1, 2, 3].map((k) => SHOW_FILES.slice(k * PER, k * PER + PER));
  by.forEach((a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } });
  const f = [0, 1, 2, 3]; for (let i = f.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [f[i], f[j]] = [f[j], f[i]]; }
  const out = [];
  for (let r = 0; r < PER; r++) for (const k of f) out.push(by[k][r]);
  return out;
}

export function mountShow(host) {
  if (/[?&]noshow\b/.test(location.search)) return null;
  const root = document.createElement('div');
  root.className = 'st-show';
  root.setAttribute('aria-hidden', 'true');
  const layers = [document.createElement('img'), document.createElement('img')];
  layers.forEach((im) => { im.alt = ''; im.decoding = 'async'; root.appendChild(im); });
  host.insertBefore(root, host.firstChild);
  const order = showOrder();
  let n = 0, cur = 0, first = true;
  async function next() {
    if (!root.isConnected) return;
    const src = order[n++ % order.length];
    const im = layers[cur ^ 1];
    im.src = src;
    const got = await im.decode().then(() => true, () => false); // decoded off the main thread before it is shown: no hitch when it fades in
    if (!root.isConnected) return;
    if (got) {
      im.classList.remove('on'); void im.offsetWidth; // restart the drift animation
      im.style.setProperty('--dx', (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 1.5) + '%');
      im.style.setProperty('--dy', (Math.random() < .5 ? -1 : 1) * (.5 + Math.random()) + '%');
      im.style.transitionDuration = first ? '.5s' : ''; first = false; // the first picture is there quickly
      im.classList.add('on');
      layers[cur].classList.remove('on-top');
      im.classList.add('on-top');
      cur ^= 1;
      setTimeout(() => layers[cur ^ 1].classList.remove('on'), 2400); // the old one stays until the new one has faded in
    }
    setTimeout(next, HOLD);
  }
  next();
  return root;
}
