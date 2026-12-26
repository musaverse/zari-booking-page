/* The "Reserve" series: morning, day's end, night. Three quiet ads, three graded photographs.
 *   node render-reserve.js     -> static/reserve/*.jpg   (4:5 feed, 2160x2700)
 *
 * crop: w = photo width on the 1080 canvas, h = its height, x/y = offset, end = where it has dissolved.
 */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "static", "reserve");
const LOGO = fs.readFileSync(path.resolve(ROOT, "../../../assets/logos/zari.svg"), "utf8");
const photo = (f) => "file://" + path.join(ROOT, "source", f);
const EYEBROW = "TANJORE VILLA BY ZARI";

const ADS = [
  { id: "01-just-for-you", photo: "10-balcony-breakfast-graded.jpg", crop: { w: 1410, h: 940, x: -50, y: 0, end: 940 },
    display: "A few days, just for you.",
    body: "Slow mornings and quiet moments in the hills of Coorg.",
    cta: "Reserve your holiday stay." },
  { id: "02-gentle-end", photo: "11-bay-window-graded.jpg", crop: { w: 1425, h: 950, x: -223, y: 0, end: 945 },
    display: "A gentle end to the year.",
    body: "Time away, in the quiet company of the hills.",
    cta: "Reserve your room at Tanjore Villa." },
  { id: "03-still-thinking", photo: "02-bridge-lamps-night-graded.jpg", crop: { w: 1500, h: 1000, x: -85, y: -55, end: 945 },
    display: "Still thinking about Coorg.",
    body: "Lamplit evenings and unhurried days in the hills.",
    cta: "Reserve your stay." },
];

const html = (a) => {
  const c = a.crop;
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="style.css"><style>
  @font-face{font-family:"Cormorant";src:url("fonts/Cormorant-400.woff2");font-weight:400;font-display:block}
  @font-face{font-family:"Cormorant Garamond";src:url("fonts/CormorantGaramond-400.woff2");font-weight:400;font-display:block}
  @font-face{font-family:"Alegreya Sans";src:url("fonts/AlegreyaSans-400.woff2");font-weight:400;font-display:block}
  .ad{background:#0C0A08}
  .ph{position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px}
  .fade{position:absolute;left:0;right:0;bottom:0;top:${c.end - 400}px;background:linear-gradient(to bottom,
    rgba(12,10,8,0) 0,rgba(12,10,8,.10) 88px,rgba(12,10,8,.38) 184px,rgba(12,10,8,.78) 280px,rgba(12,10,8,.97) 360px,#0C0A08 399px)}
  .top{position:absolute;inset:0 0 auto;height:260px;background:linear-gradient(to bottom,rgba(12,10,8,.5),rgba(12,10,8,0))}
  /* approved type: Cormorant (heading), Cormorant Garamond (subheading), Alegreya Sans (small text).
     no wide tracking anywhere; one vertical rhythm for all three ads.
     the bottom 230px stay empty for the Meta button */
  .copy{position:absolute;left:84px;right:84px;bottom:230px;color:#fff;letter-spacing:0;white-space:nowrap}
  .name{font:400 29px/1 "Alegreya Sans";letter-spacing:.03em;color:var(--bronze-lift)}
  .head{font:400 90px/1 "Cormorant";letter-spacing:-.02em;margin:18px 0 0 -3px}
  .sub{font:400 38px/1.2 "Cormorant Garamond";margin-top:14px;color:rgba(255,255,255,.9)}
  .reserve{font:400 32px/1 "Alegreya Sans";margin-top:32px}
  </style><div class="ad r45"><img class="ph" src="${photo(a.photo)}"><div class="top"></div><div class="fade"></div>
  <div class="mark" style="position:absolute;left:84px;top:84px;width:150px">${LOGO}</div>
  <div class="copy"><div class="name">${EYEBROW}</div><div class="head">${a.display}</div>
  <div class="sub">${a.body}</div><div class="reserve">${a.cta}</div></div></div>`;
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });
  for (const a of ADS) {
    const tmp = path.join(__dirname, "_tmp-reserve.html");
    fs.writeFileSync(tmp, html(a));
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
    await p.goto("file://" + tmp, { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    const chk = await p.evaluate(() => ({
      loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, "")).sort().join(),
      widths: [...document.querySelectorAll(".copy > div")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return Math.round(r.getBoundingClientRect().width); }) }));
    console.log("  line widths", chk.widths.join(" "));
    if (chk.loaded !== "Alegreya Sans,Cormorant,Cormorant Garamond" || Math.max(...chk.widths) > 912) throw new Error(a.id + " " + JSON.stringify(chk));
    await p.screenshot({ path: path.join(OUT, a.id + "__4x5.jpg"), type: "jpeg", quality: 95 });
    await p.close(); fs.unlinkSync(tmp); console.log("✓", a.id);
  }
  await b.close();
})();
