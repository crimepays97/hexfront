// Main-menu background slideshow (Bene 22.12.2026, V544): 88 action scenes (`PER` per faction without `GONE`, 2560x1440 AVIF in img/show/, about 80 KB each; `node tools/faction-scenes/show-webp.mjs` and `show-new.mjs` encode them)
// crossfade slowly with a Ken-Burns drift behind the menu. Not for automated browsers (unless ?start); ?noshow switches it off.
const PER = { aegis: 37, cartel: 42, krasny: 33, freedom: 31 }; // a new picture only needs the higher number here
const GONE = new Set(['aegis7', 'aegis15', 'aegis16', 'aegis19', 'cartel4', 'cartel9', 'cartel12', 'cartel14', 'cartel15', 'krasny2', 'krasny3', 'krasny8', 'krasny10', 'krasny13', 'krasny17', 'freedom9', 'freedom14', 'aegis2', 'aegis5', 'cartel1', 'cartel3', 'cartel5', 'cartel7', 'cartel8', 'cartel13', 'cartel19', 'cartel22', 'krasny5', 'freedom7', 'aegis1', 'aegis3', 'aegis4', 'aegis6', 'aegis8', 'aegis10', 'aegis11', 'cartel2', 'cartel6', 'cartel10', 'krasny1', 'krasny4', 'krasny6', 'krasny7', 'krasny9', 'krasny11', 'krasny14', 'freedom1', 'freedom2', 'freedom3', 'freedom4', 'freedom5', 'freedom6', 'freedom10', 'freedom11', 'freedom12']); // taken out by Bene (25.12. and 31.12.2026): the others keep their numbers, do not use these again
export const SHOW_FILES = [];
for (const f in PER) for (let i = 1; i <= PER[f]; i++) if (!GONE.has(f + i)) SHOW_FILES.push(`/img/show/${f}${i}.avif`);

const HOLD = 9000; // ms per picture

const facOf = (s) => s.match(/([a-z]+)\d+\.avif$/)[1];

// Pure chance (Bene 22.12.2026, V594): every picture is equally likely to come first, new for every visit and after every round; a picture never repeats before
// the others were shown. The next faction is drawn by the number of its pictures left, never the same one twice in a row (`before`: the faction shown last).
export function showOrder(rand = Math.random, before = null) {
  const by = Object.keys(PER).map((f) => SHOW_FILES.filter((s) => s.startsWith(`/img/show/${f}`)));
  by.forEach((a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } });
  const out = [];
  let last = by[Object.keys(PER).indexOf(before)];
  while (out.length < SHOW_FILES.length) {
    const left = SHOW_FILES.length - out.length, free = by.filter((a) => a !== last && a.length);
    let pick = free.find((a) => a.length * 2 > left); // more than half of the rest: it has to come now, or two of them would meet at the end
    if (!pick) { let r = rand() * free.reduce((n, a) => n + a.length, 0); pick = free.find((a) => (r -= a.length) < 0) || free[free.length - 1]; }
    last = pick; out.push(pick.pop());
  }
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
  let order = showOrder();
  let n = 0, cur = 0, first = true;
  async function next() {
    if (!root.isConnected) return;
    if (n === order.length) { order = showOrder(Math.random, facOf(order[n - 1])); n = 0; } // a new mix for every round
    const src = order[n++];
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
