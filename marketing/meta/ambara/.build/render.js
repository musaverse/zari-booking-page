/* Ambara by ZARI, 4:5 feed posts (2160x2700), in the Tanjore Villa Reserve layout.  node render.js */
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path"); const { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), OUT = path.join(ROOT, "static", "reserve");
const LOGO = fs.readFileSync(path.resolve(ROOT, "../../../assets/logos/zari.svg"), "utf8");
const FONT = (n) => "file://" + path.resolve(ROOT, "../tanjore-villa/.build/fonts", n);
const ADS = [
  { id: "01-evening-of-your-own", photo: "lounge-graded.jpg", w: 1364, x: -65, y: 14,
    head: "An evening of your own.", sub: "A private villa, familiar faces and time together.", cta: "Reserve the entire villa." },
  { id: "02-being-together", photo: "dining-graded.jpg", w: 1424, x: -236, y: 0,
    head: "For the joy of being together.", sub: "A place to gather with your loved ones.", cta: "Available for exclusive venue hire." },
  { id: "03-stay-a-little-longer", photo: "garden-graded.jpg", w: 1560, x: -282, y: 0,
    head: "Stay a little longer.", sub: "Warm lights, an open lawn and unhurried company.", cta: "Reserve the entire villa." },
];
const plate = (a) => path.join(__dirname, "_" + a.id + ".png");
const html = (a) => { return `<!doctype html><meta charset="utf-8"><style>
  @font-face{font-family:"Cormorant";src:url("${FONT("Cormorant-400.woff2")}")}
  @font-face{font-family:"Cormorant Garamond";src:url("${FONT("CormorantGaramond-400.woff2")}")}
  @font-face{font-family:"Alegreya Sans";src:url("${FONT("AlegreyaSans-400.woff2")}")}
  *{margin:0;box-sizing:border-box}body{-webkit-font-smoothing:antialiased}
  .ad{position:relative;overflow:hidden;width:1080px;height:1350px;color:#fff}
  .ad>*{position:absolute}img{inset:0;width:1080px;height:1350px}
  .mark{left:84px;top:84px;width:150px}.mark svg{display:block;width:100%;height:auto}
  .copy{left:84px;right:84px;bottom:230px;white-space:nowrap}
  .name{font:400 29px/1 "Alegreya Sans";letter-spacing:.03em;color:#C9A45E}
  .head{font:400 85px/1 "Cormorant";letter-spacing:-.02em;margin:18px 0 0 -3px}
  .sub{font:400 38px/1.2 "Cormorant Garamond";margin-top:14px;color:rgba(255,255,255,.9)}
  .cta{font:400 32px/1 "Alegreya Sans";margin-top:32px}
  </style><div class="ad"><img src="file://${plate(a)}"><div class="mark">${LOGO}</div>
  <div class="copy"><div class="name">AMBARA BY ZARI</div><div class="head">${a.head}</div><div class="sub">${a.sub}</div><div class="cta">${a.cta}</div></div></div>`; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });
  for (const a of ADS) {
    process.stdout.write(execFileSync("python3", [path.join(__dirname, "plate.py"), path.join(ROOT, "source", a.photo), a.w, a.x, a.y, plate(a)].map(String)));
    const tmp = path.join(__dirname, "_tmp.html"); fs.writeFileSync(tmp, html(a));
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
    await p.goto("file://" + tmp, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready);
    const c = await p.evaluate(() => ({ fonts: [...document.fonts].filter((f) => f.status === "loaded").length,
      widths: [...document.querySelectorAll(".copy > div")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return Math.round(r.getBoundingClientRect().width); }) }));
    console.log(a.id, JSON.stringify(c)); if (c.fonts !== 3 || Math.max(...c.widths) > 915) process.exitCode = 1;
    const png = path.join(__dirname, "_" + a.id + "-ad.png"); await p.screenshot({ path: png });
    execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=95, subsampling=0)", png, path.join(OUT, a.id + "__4x5.jpg")]); fs.unlinkSync(png); await p.close(); fs.unlinkSync(tmp); fs.unlinkSync(plate(a));
  }
  await b.close();
})();
