/* Ambara by ZARI, 4:5 feed posts (2160x2700), in the Tanjore Villa Reserve layout.  node render.js */
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), OUT = path.join(ROOT, "static", "reserve");
const LOGO = fs.readFileSync(path.resolve(ROOT, "../../../assets/logos/zari.svg"), "utf8");
const FONT = (n) => "file://" + path.resolve(ROOT, "../tanjore-villa/.build/fonts", n);
const ADS = [
  { id: "01-evening-of-your-own", photo: "lounge-graded.jpg", w: 1364, x: -65, y: 14,
    head: "An evening of your own.", sub: "A private villa, familiar faces and time together.", cta: "Reserve the entire villa." },
  { id: "02-being-together", photo: "dining-graded.jpg", w: 1424, x: -236, y: 0,
    head: "For the joy of being together.", sub: "A place to gather with your loved ones.", cta: "Available for exclusive venue hire." },
];
const F0 = 520, F1 = 950;      // the photo fades between these, into one solid tone
const e = (t) => t * t * t * (t * (6 * t - 15) + 10);
const stops = Array.from({ length: 25 }, (_, i) => `rgba(12,10,8,${e(i / 24).toFixed(4)}) ${(F0 + (F1 - F0) * i / 24).toFixed(1)}px`).join(",");
const html = (a) => { const h = Math.round(a.w * 2 / 3), src = "file://" + path.join(ROOT, "source", a.photo); return `<!doctype html><meta charset="utf-8"><style>
  @font-face{font-family:"Cormorant";src:url("${FONT("Cormorant-400.woff2")}")}
  @font-face{font-family:"Cormorant Garamond";src:url("${FONT("CormorantGaramond-400.woff2")}")}
  @font-face{font-family:"Alegreya Sans";src:url("${FONT("AlegreyaSans-400.woff2")}")}
  *{margin:0;box-sizing:border-box}body{-webkit-font-smoothing:antialiased}
  .ad{position:relative;overflow:hidden;width:1080px;height:1350px;background:#0C0A08;color:#fff}
  .ad>*{position:absolute}img{width:${a.w}px;height:${h}px;left:${a.x}px}
  .top{inset:0 0 auto;height:260px;background:linear-gradient(rgba(12,10,8,.5),rgba(12,10,8,0))}
  .fade{inset:0;background:linear-gradient(to bottom,rgba(12,10,8,0) 0,${stops})}
  .mark{left:84px;top:84px;width:150px}.mark svg{display:block;width:100%;height:auto}
  .copy{left:84px;right:84px;bottom:230px;white-space:nowrap}
  .name{font:400 29px/1 "Alegreya Sans";letter-spacing:.03em;color:#C9A45E}
  .head{font:400 85px/1 "Cormorant";letter-spacing:-.02em;margin:18px 0 0 -3px}
  .sub{font:400 38px/1.2 "Cormorant Garamond";margin-top:14px;color:rgba(255,255,255,.9)}
  .cta{font:400 32px/1 "Alegreya Sans";margin-top:32px}
  </style><div class="ad">${a.y > 0 ? `<img src="${src}" style="top:${a.y - h}px;transform:scaleY(-1)">` : ""}<img src="${src}" style="top:${a.y}px">
  <div class="top"></div><div class="fade"></div><div class="mark">${LOGO}</div>
  <div class="copy"><div class="name">AMBARA BY ZARI</div><div class="head">${a.head}</div><div class="sub">${a.sub}</div><div class="cta">${a.cta}</div></div></div>`; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });
  for (const a of ADS) {
    const tmp = path.join(__dirname, "_tmp.html"); fs.writeFileSync(tmp, html(a));
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
    await p.goto("file://" + tmp, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready);
    const c = await p.evaluate(() => ({ fonts: [...document.fonts].filter((f) => f.status === "loaded").length,
      widths: [...document.querySelectorAll(".copy > div")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return Math.round(r.getBoundingClientRect().width); }) }));
    console.log(a.id, JSON.stringify(c)); if (c.fonts !== 3 || Math.max(...c.widths) > 915) process.exitCode = 1;
    await p.screenshot({ path: path.join(OUT, a.id + "__4x5.jpg"), type: "jpeg", quality: 95 }); await p.close(); fs.unlinkSync(tmp);
  }
  await b.close();
})();
