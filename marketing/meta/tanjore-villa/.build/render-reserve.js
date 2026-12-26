/* The "Reserve" series: three quiet, seasonal ads on the graded bridge photograph.
 *   node render-reserve.js     -> static/reserve/*.jpg   (4:5 feed, 2160x2700)
 *
 * crop: x = left edge, scale and top are in the photo's 1500x1000 frame.
 * The photo dissolves into a dark field; type sits there, never on the figure.
 */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "static", "reserve");
const LOGO = fs.readFileSync(path.resolve(ROOT, "../../../assets/logos/zari.svg"), "utf8");
const PHOTO = "file://" + path.join(ROOT, "source", "02-bridge-lamps-night-graded.jpg");

const ADS = [
  { id: "01-just-for-you", crop: { x: 190, top: 62, scale: 1.1 },
    display: "A few days, just for you.",
    body: "Slow mornings and quiet moments in the hills of Coorg.",
    cta: "Reserve your holiday stay" },
  { id: "02-gentle-end", crop: { x: 180, top: 160, scale: 1.25 },
    display: "A gentle end to the year.",
    body: "Time away, in the quiet company of the hills.",
    cta: "Reserve your room at Tanjore Villa" },
  { id: "03-begin-quietly", crop: { x: 515, top: 62, scale: 1.1 }, hush: [0, 410],   // glow of a lamp that sits outside this crop
    display: "Begin the year quietly.",
    body: "Lamplit evenings and unhurried days in the hills of Coorg.",
    cta: "Reserve your New Year stay" },
];

const html = (a) => {
  const { x, top, scale } = a.crop;
  const end = (1000 - top) * scale;                       // where the photograph runs out
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="style.css"><style>
  .ad{background:#0C0A08}
  .ph{position:absolute;left:${-x * scale}px;top:${-top * scale}px;width:${1500 * scale}px;height:${1000 * scale}px}
  .fade{position:absolute;left:0;right:0;top:${end - 400}px;height:402px;background:linear-gradient(to bottom,
    rgba(12,10,8,0) 0%,rgba(12,10,8,.10) 22%,rgba(12,10,8,.38) 46%,rgba(12,10,8,.78) 70%,rgba(12,10,8,.97) 90%,#0C0A08 100%)}
  .top{position:absolute;inset:0 0 auto;height:260px;background:linear-gradient(to bottom,rgba(12,10,8,.5),rgba(12,10,8,0))}
  .copy{position:absolute;left:84px;right:84px;bottom:84px}
  .display{font-size:80px;line-height:1.06;margin-top:24px;text-shadow:none;white-space:nowrap}
  .body{font-size:29px;line-height:1.45;margin-top:18px;max-width:none;text-shadow:none;color:rgba(255,255,255,.84)}
  .cta{margin-top:38px;font-size:20px;padding:26px 38px;white-space:nowrap}
  </style><div class="ad r45"><img class="ph" src="${PHOTO}">${a.hush ? `<div style="position:absolute;inset:0;background:radial-gradient(circle 190px at ${a.hush[0]}px ${a.hush[1]}px,rgba(13,16,13,.88) 0%,rgba(13,16,13,.72) 35%,rgba(13,16,13,0) 100%)"></div>` : ""}<div class="top"></div><div class="fade"></div>
  <div class="mark" style="position:absolute;left:84px;top:84px;width:150px">${LOGO}</div>
  <div class="copy"><div class="eyebrow">Tanjore Villa · Coorg</div><div class="display">${a.display}</div>
  <div class="body">${a.body}</div><span class="cta">${a.cta}<span class="arrow">&#8594;</span></span></div></div>`;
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
      over: [...document.querySelectorAll(".display,.body,.cta")].some((e) => e.scrollWidth > 913) }));
    if (chk.err || chk.over) throw new Error(a.id + " " + JSON.stringify(chk));
    await p.screenshot({ path: path.join(OUT, a.id + "__4x5.jpg"), type: "jpeg", quality: 95 });
    await p.close(); fs.unlinkSync(tmp); console.log("✓", a.id);
  }
  await b.close();
})();
