// tug-pop-look.js - how the points of "Tauziehen" look: styles and markup of the score plates, the number at the kill, its tracer and the series
// banner: dark olive steel with rivets and cut corners, stencil lettering, splinters and sparks, a red "×" stamp, warning stripes. Everything about
// the appearance is here, the behaviour is tug-combo-hud.js. All drawings are made once; only transform and opacity move.
const INK = '#0e0b08';
const rivet = (at) => `radial-gradient(circle at ${at},#d8d3bd 0 1px,#4a4a36 2.5px,#14130d 3.5px,#0000 4px)`;
const RIVETS = ['8px 8px', 'calc(100% - 8px) 8px', '8px calc(100% - 9px)', 'calc(100% - 8px) calc(100% - 9px)'].map(rivet).join(',');
const STEEL = 'linear-gradient(#4d5236,#2c301f 55%,#232619)';
const cut = (c) => `polygon(${c}px 0,100% 0,100% calc(100% - ${c}px),calc(100% - ${c}px) 100%,0 100%,0 ${c}px)`;
const HAZ = `repeating-linear-gradient(-45deg,#ffc61a 0 14px,${INK} 14px 28px)`;

export const CSS = `
#tug .tch{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;font-family:Impact,"Arial Narrow","Arial Black",sans-serif;font-variant-numeric:tabular-nums;line-height:1.1;text-align:center}
/* what can be clicked on the field (dam, the own ready fire trench) stays above the plates, the plain signs below; not while a window is open */
#tug:not(:has(.tg-screen:not([hidden]))) button.tg-tank:is([data-dam],.tg-hot){z-index:2}
#tug .tch-plate{position:absolute;top:104px;min-width:184px;padding:2px 16px 8px;box-sizing:border-box;isolation:isolate;filter:drop-shadow(0 5px 6px #000b);color:#ffc61a;font-size:clamp(30px,2.9vw,44px);line-height:.9;letter-spacing:2px;white-space:nowrap;text-shadow:3px 4px 0 ${INK}}
#tug .tch-plate::before{content:'';position:absolute;inset:0;z-index:-1;box-sizing:border-box;background:${RIVETS},${STEEL};border:2px solid ${INK};border-top-color:#8d9069;border-bottom:7px solid var(--c);clip-path:${cut(10)}}
#tug .tch-plate span{display:block}
#tug .tch-plate small{display:block;font-size:11px;line-height:12px;letter-spacing:4px;color:#e8dcb6;text-shadow:none}
#tug .tch-l{left:14px} #tug .tch-r{right:14px}
#tug .tch-foe{min-width:112px;padding:2px 14px 6px;font-size:clamp(20px,1.7vw,26px);color:#fff}
#tug .tch-foe::before{border-bottom-width:5px}
#tug .tch-pop,#tug .tch-banner{position:absolute;left:0;top:0;width:0;height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;white-space:nowrap;visibility:hidden}
#tug .tch-w{position:relative;display:inline-block;line-height:1.1;color:${INK};-webkit-text-stroke:.16em ${INK};text-shadow:.06em .08em 0 ${INK}}
#tug .tch-w::after{content:attr(data-t);position:absolute;left:0;top:0;width:100%;-webkit-text-stroke:0;text-shadow:none;color:transparent;background:linear-gradient(var(--a) .52em,${INK} 0 .558em,var(--b) 0);-webkit-background-clip:text;background-clip:text}
#tug .tch-line{position:relative;transform:rotate(-5deg)}
#tug .tch-num{--a:#d4ff3a;--b:#6fc415;font-size:68px}
#tug .tch-big .tch-num{--a:#ffd21f;--b:#ff6a00;font-size:clamp(100px,9.8vw,156px)}
#tug .tch-foe-pop .tch-num{--a:var(--c);--b:var(--c);font-size:36px}
#tug .tch-sub{--a:#8fe3ff;--b:#1fb8ff;font-size:28px;margin-top:-.15em;transform:rotate(-3deg)}
#tug .tch-big .tch-sub{font-size:42px}
#tug .tch-x{position:absolute;left:100%;top:0;margin:-20px 0 0 -16px;padding:0 9px;font-weight:400;font-size:34px;color:#fff;background:#d81f12;border:3px solid ${INK};outline:3px solid #d81f12;outline-offset:2px;box-shadow:inset 0 0 0 2px #ffe2b0,5px 7px 0 2px #0009}
#tug .tch-big .tch-x{margin:-28px 0 0 -26px;padding:2px 14px;font-size:58px;border-width:4px}
#tug .tch-bits{position:absolute;left:-90px;top:-58px;width:180px;height:117px;overflow:visible;opacity:0;background:radial-gradient(closest-side,#fff0aaf2,#fff0aa00)}
#tug .tch-big .tch-bits{left:-230px;top:-150px;width:460px;height:300px;background:radial-gradient(closest-side,#ff961ed9,#ff961e00)}
#tug .tch-trail{position:absolute;left:0;top:0;box-sizing:border-box;border-top:6px dashed #ffb300;border-radius:50% 50% 0 0/100% 100% 0 0;transform-origin:0 0;filter:drop-shadow(0 0 4px #ff8c00);opacity:0}
#tug .tch-banner .tch-bits{left:-430px;top:-280px;width:860px;height:560px;background:radial-gradient(closest-side,#ff5a1499,#ff5a1400)}
#tug .tch-bn{position:relative;isolation:isolate;min-width:500px;padding:13px 34px 11px;box-sizing:border-box;line-height:1;transform:rotate(-2deg);filter:drop-shadow(0 8px 10px #000c)}
#tug .tch-bn::before{content:'';position:absolute;inset:0;z-index:-1;box-sizing:border-box;background:${HAZ} top/100% 11px no-repeat,${HAZ} bottom/100% 11px no-repeat,${['8px 19px', 'calc(100% - 8px) 19px', '8px calc(100% - 19px)', 'calc(100% - 8px) calc(100% - 19px)'].map(rivet).join(',')},linear-gradient(#474c33,#25281a);border:3px solid ${INK};clip-path:${cut(18)}}
#tug .tch-serie{display:block;--a:#ffd21f;--b:#ff8c00;font-size:clamp(46px,4.2vw,66px)}
#tug .tch-sum{display:block;--a:#fff;--b:#ffe7a0;font-size:clamp(58px,5.3vw,84px);margin-top:-.12em}
@media (orientation:portrait) and (max-width:700px){#tug .tch-plate{top:178px}}
`;

// splinters, sparks and tracer streaks flying out from a hit: one drawing per size, made once
/** k: how thick the streaks and how large the splinters are drawn (the larger the box, the smaller k). */
function burst(seed, streaks, splinters, k) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, n = (v) => v.toFixed(1);
  let out = '';
  for (let i = 0; i < streaks; i++) {
    const a = (i / streaks) * 6.283 + rnd() * 0.3, r0 = 55 + rnd() * 25, r1 = 105 + rnd() * 45;
    out += `<line x1="${n(Math.cos(a) * r0)}" y1="${n(Math.sin(a) * r0 * 0.65)}" x2="${n(Math.cos(a) * r1)}" y2="${n(Math.sin(a) * r1 * 0.65)}" stroke="${['#ffd21f', '#ff5a14', '#fff1b0'][i % 3]}" stroke-width="${n(k * (1.5 + rnd() * 2))}" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < splinters; i++) {
    const a = rnd() * 6.283, r = 50 + rnd() * 65, size = k * (4 + rnd() * 5);
    out += `<polygon points="0,${n(-size)} ${n(size * 0.55)},${n(size * 0.6)} ${n(-size * 0.8)},${n(size * 0.3)}" transform="translate(${n(Math.cos(a) * r)} ${n(Math.sin(a) * r * 0.65)}) rotate(${n(rnd() * 360)})" fill="${['#ffb300', '#ff4d12', '#8fd12a', '#1fb8ff', '#6b6f4a', '#2e2a22'][i % 6]}" stroke="${INK}" stroke-width="${n(k)}"/>`;
  }
  return `<svg class="tch-bits" viewBox="-100 -65 200 130">${out}</svg>`;
}

export const plateHtml = (label) => `<small>${label}</small><span></span>`;
export const popHtml = `${burst(9, 12, 20, 0.8)}<span class="tch-line"><span class="tch-w tch-num"></span><b class="tch-x"></b></span><span class="tch-w tch-sub"></span>`;
export const trailHtml = '<i class="tch-trail"></i>';
export const bannerHtml = `${burst(31, 26, 52, 0.45)}<div class="tch-bn"><span class="tch-w tch-serie"></span><span class="tch-w tch-sum"></span></div>`;
export const seriesText = (de, n) => (de ? `SERIE ×${n}!` : `STREAK ×${n}!`);
