// tug-pop-look.js - how the points of "Tauziehen" look: styles and markup of the score plates, the number at the kill and the series banner.
// Plain on purpose (the final look follows the owner's picture); everything about the appearance is here, the behaviour is tug-combo-hud.js.
export const CSS = `
#tug .tch{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:Impact,"Arial Narrow","Arial Black",sans-serif;font-variant-numeric:tabular-nums;line-height:1.05;text-align:center}
#tug .tch-plate{position:absolute;top:108px;min-width:max(150px,4.2em);padding:6px 14px 8px;box-sizing:border-box;background:#2c301ff2;border:2px solid #0e0b08;border-bottom:6px solid var(--c);color:#ffc61a;font-size:clamp(34px,3.4vw,54px)}
#tug .tch-plate small{display:block;font-size:13px;letter-spacing:.25em;color:#e8dcb6}
#tug .tch-l{left:14px} #tug .tch-r{right:14px}
#tug .tch-foe{min-width:max(100px,4.2em);font-size:clamp(22px,2vw,32px);color:#fff}
#tug .tch-pop,#tug .tch-banner{position:absolute;left:0;top:0;width:0;height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;white-space:nowrap;visibility:hidden}
#tug .tch-pop span,#tug .tch-banner span,#tug .tch-pop b{-webkit-text-stroke:.14em #0e0b08;paint-order:stroke fill}
#tug .tch-num{color:#b9f02a;font-size:40px}
#tug .tch-big .tch-num{color:#ffb300;font-size:84px}
#tug .tch-foe-pop .tch-num{color:var(--c);font-size:28px}
#tug .tch-sub{color:#8fe3ff;font-size:26px}
#tug .tch-x{position:absolute;left:52px;top:-72px;padding:3px 10px;font-weight:400;font-size:38px;color:#fff;background:#d81f12;border:3px solid #0e0b08}
#tug .tch-bits{position:absolute;left:-60px;top:-45px;width:120px;height:90px;background:repeating-conic-gradient(#ffd21f 0 5deg,#0000 5deg 30deg);-webkit-mask:radial-gradient(closest-side,#0000 45%,#000 60%,#0000);mask:radial-gradient(closest-side,#0000 45%,#000 60%,#0000);opacity:0}
#tug .tch-banner{font-size:clamp(40px,4.6vw,72px);color:#ffb300}
#tug .tch-banner span{background:#2c301fe6;padding:0 .4em} #tug .tch-banner strong{font-weight:400;font-size:1.2em;color:#fff;-webkit-text-stroke:.12em #0e0b08;paint-order:stroke fill}
@media (orientation:portrait) and (max-width:700px){#tug .tch-plate{top:178px}}
`;
export const plateHtml = (label) => `<small>${label}</small><span></span>`;
export const popHtml = '<i class="tch-bits"></i><span class="tch-num"></span><span class="tch-sub"></span><b class="tch-x"></b>';
export const bannerHtml = '<span></span><strong></strong>';
export const seriesText = (de, n) => (de ? `SERIE ×${n}!` : `STREAK ×${n}!`);
