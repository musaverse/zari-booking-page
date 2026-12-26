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
const EYEBROW = "Tanjore Villa by Coorg";

const ADS = [
  { id: "01-just-for-you", photo: "10-balcony-breakfast-graded.jpg", crop: { w: 1590, h: 1060, x: -80, y: 0, end: 1060 },
    display: "A few days, just for you.",
    body: "Slow mornings and quiet moments in the hills of Coorg.",
    cta: "Reserve your holiday stay." },
  { id: "02-gentle-end", photo: "11-bay-window-graded.jpg", crop: { w: 1620, h: 1080, x: -328, y: -10, end: 1070 },
    display: "A gentle end to the year.",
    body: "Time away, in the quiet company of the hills.",
    cta: "Reserve your room at Tanjore Villa." },
  { id: "03-still-thinking", photo: "02-bridge-lamps-night-graded.jpg", crop: { w: 1650, h: 1100, x: -209, y: -110, end: 990 },
    display: "Still thinking about Coorg.",
    price: ["Heritage Room, from", "₹17,700", "/ night"], note: "Per room · 2 adults · taxes included",
    cta: "Reserve your stay." },
];

const html = (a) => {
  const c = a.crop;
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="style.css"><style>
  .ad{background:#0C0A08}
  .ph{position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px}
  .fade{position:absolute;left:0;right:0;bottom:0;top:${c.end - 400}px;background:linear-gradient(to bottom,
    rgba(12,10,8,0) 0,rgba(12,10,8,.10) 88px,rgba(12,10,8,.38) 184px,rgba(12,10,8,.78) 280px,rgba(12,10,8,.97) 360px,#0C0A08 399px)}
  .top{position:absolute;inset:0 0 auto;height:260px;background:linear-gradient(to bottom,rgba(12,10,8,.5),rgba(12,10,8,0))}
  .copy{position:absolute;left:84px;right:84px;bottom:84px}
  .display{font-size:80px;line-height:1.06;margin-top:24px;text-shadow:none;white-space:nowrap}
  .body{font-size:29px;line-height:1.45;margin-top:16px;max-width:none;text-shadow:none;color:rgba(255,255,255,.84)}
  .rate{display:flex;align-items:baseline;gap:16px;margin-top:20px;font-size:29px;color:rgba(255,255,255,.84)}
  .rate b{font-family:var(--serif);font-weight:300;font-size:58px;line-height:1;color:#fff}
  .note{font-size:22px;margin-top:10px;color:rgba(255,255,255,.66)}
  .reserve{font-size:29px;line-height:1.3;font-weight:600;margin-top:36px;color:#fff}
  </style><div class="ad r45"><img class="ph" src="${photo(a.photo)}"><div class="top"></div><div class="fade"></div>
  <div class="mark" style="position:absolute;left:84px;top:84px;width:150px">${LOGO}</div>
  <div class="copy"><div class="eyebrow">${EYEBROW}</div><div class="display">${a.display}</div>
  ${a.body ? `<div class="body">${a.body}</div>` : ""}
  ${a.price ? `<div class="rate"><span>${a.price[0]}</span><b>${a.price[1]}</b><span>${a.price[2]}</span></div><div class="note">${a.note}</div>` : ""}
  <div class="reserve">${a.cta}</div></div></div>`;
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
    const chk = await p.evaluate(() => ({ err: [...document.fonts].filter((f) => f.status === "error").length,
      over: [...document.querySelectorAll(".display,.body,.rate,.reserve")].some((e) => e.scrollWidth > 913) }));
    if (chk.err || chk.over) throw new Error(a.id + " " + JSON.stringify(chk));
    await p.screenshot({ path: path.join(OUT, a.id + "__4x5.jpg"), type: "jpeg", quality: 95 });
    await p.close(); fs.unlinkSync(tmp); console.log("✓", a.id);
  }
  await b.close();
})();
