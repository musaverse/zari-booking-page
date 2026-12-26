/* Builds a self-contained review page (preview/) for the whole kit:
   web-weight copies of every film and ad, plus an index that plays them. */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "preview");
const sh = (c, a) => execFileSync(c, a, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 });

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "v"), { recursive: true });
fs.mkdirSync(path.join(OUT, "s"), { recursive: true });

/* --- films: half-size, higher CRF. Viewing copies, not the masters. --- */
const films = fs.readdirSync(path.join(ROOT, "video")).filter((f) => f.endsWith(".mp4"));
for (const f of films) {
  const src = path.join(ROOT, "video", f);
  const dst = path.join(OUT, "v", f);
  sh("ffmpeg", ["-y", "-loglevel", "error", "-i", src,
    "-vf", "scale=trunc(iw/4)*2:trunc(ih/4)*2:flags=lanczos", "-c:v", "libx264", "-preset", "slow",
    "-crf", "29", "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", dst]);
  process.stdout.write(`  film ${f} ${Math.round(fs.statSync(dst).size / 1024)}KB\n`);
}

/* --- statics: long edge 760 --- */
const stills = fs.readdirSync(path.join(ROOT, "static")).filter((f) => f.endsWith(".jpg"));
for (const f of stills) {
  sh("python3", ["-I", "-c", `
from PIL import Image
im = Image.open(${JSON.stringify(path.join(ROOT, "static", f))})
im.thumbnail((760, 760), Image.LANCZOS)
im.save(${JSON.stringify(path.join(OUT, "s", f))}, quality=80, optimize=True)`]);
}
console.log(`  ${stills.length} stills`);

const reserve = fs.readdirSync(path.join(ROOT, "static", "reserve")).filter((f) => f.endsWith(".jpg")).sort();
for (const f of reserve) {
  sh("python3", ["-I", "-c", `
from PIL import Image
im = Image.open(${JSON.stringify(path.join(ROOT, "static", "reserve", f))})
im.thumbnail((1350, 1350), Image.LANCZOS)
im.save(${JSON.stringify(path.join(OUT, "s", f))}, quality=88, optimize=True)`]);
}

/* --- index --- */
const CONCEPTS = [
  ["A-the-door",      "The door",          "Cold · brand hook",      "The 172-year-old temple door. One object, one claim."],
  ["B-arrival",       "Arrival",           "Cold · hero",            "Blue hour over the bridge. The strongest single frame on the property."],
  ["C-whole-house",   "The whole house",   "Cold · groups",          "Five bedrooms, fifteen people, one table. Reunions and offsites."],
  ["D-slow-mornings", "Slow mornings",     "Cold · feeling",         "Breakfast before the mist lifts. The softest, broadest angle."],
  ["E-the-stream",    "The stream",        "Cold · editorial",       "Photo over a paper panel. Reads like a magazine page, not an ad."],
  ["F-the-rate",      "The rate",          "Retargeting",            "Price does the work. Serve only to people who already visited."],
  ["G-what-you-get",  "The house in full", "Retargeting · objections","Every answer on one card, for the people still deciding."],
  ["H-the-quiet-one", "The quiet one",     "Cold · nature-first",    "For audiences that scroll past interiors."],
];

const FILMS = [
  ["arrival", "Arrival", "~20s · flagship", "Cold audiences, every placement. Six frames and an end card.",
   ["9x16", "4x5", "1x1"]],
  ["house",   "The house", "~17s · mid-funnel", "Rooms, scale and meals. For warm audiences and page engagers.",
   ["9x16", "4x5"]],
  ["six",     "Six seconds", "~6s · bumper", "Retargeting and frequency. One idea, one price, out.",
   ["9x16", "4x5"]],
];

const RATIO_LABEL = { "9x16": "9:16 Reels & Stories", "4x5": "4:5 Feed", "1x1": "1:1 Carousel" };

const filmBlock = (id, name, meta, note, ratios) => `
<section class="film">
  <div class="fhead"><h3>${name}</h3><span class="meta">${meta}</span></div>
  <p class="note">${note}</p>
  <div class="row">
    ${ratios.map((r) => `
    <figure class="vid ${r}">
      <video src="v/${id}__${r}.mp4" muted loop playsinline preload="metadata" controls></video>
      <figcaption>${RATIO_LABEL[r]}</figcaption>
    </figure>`).join("")}
  </div>
</section>`;

const conceptBlock = ([id, name, stage, note]) => `
<section class="concept">
  <div class="fhead"><h3>${name}</h3><span class="meta">${stage}</span></div>
  <p class="note">${note}</p>
  <div class="row">
    ${["4x5", "1x1", "9x16"].map((r) => `
    <figure class="still ${r}">
      <img src="s/${id}__${r}.jpg" alt="${name}, ${RATIO_LABEL[r]}" loading="lazy">
      <figcaption>${RATIO_LABEL[r]}</figcaption>
    </figure>`).join("")}
  </div>
</section>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tanjore Villa — Meta ad kit</title>
<meta name="claude:search" content="A review page for a set of paid social advertisements for Tanjore Villa, a five-bedroom heritage villa in Coorg, Karnataka, let by ZARI. It plays three short films in Reels, Feed and square formats and shows twenty-seven still ads, most across the same three aspect ratios, with notes on which audience each one is for. It also lists four problems found on the property's own booking page that would waste ad spend. Looks like a dark agency creative deck or campaign presentation.">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..500;1,9..144,300..400&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--paper:#FBF8F5;--ink:#12100F;--ink-2:#1B1816;--line:rgba(255,255,255,.12);
 --t1:rgba(255,255,255,.95);--t2:rgba(255,255,255,.60);--t3:rgba(255,255,255,.40);--bronze:#C9A45E;
 --serif:"Fraunces",Georgia,serif;--sans:"Manrope",system-ui,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--ink);color:var(--t1);font-family:var(--sans);line-height:1.6;
 -webkit-font-smoothing:antialiased}
.wrap{max-width:1240px;margin:0 auto;padding:0 clamp(20px,4vw,56px)}
header{padding:clamp(56px,9vw,120px) 0 clamp(40px,6vw,72px);border-bottom:1px solid var(--line)}
.eyebrow{font-size:12px;font-weight:600;letter-spacing:.34em;text-transform:uppercase;color:var(--bronze)}
h1{font-family:var(--serif);font-weight:300;font-size:clamp(38px,6.5vw,76px);line-height:1.05;
 letter-spacing:-.015em;margin:22px 0 0;text-wrap:balance}
h1 em{font-style:italic}
.lede{font-size:clamp(16px,1.6vw,19px);color:var(--t2);max-width:62ch;margin-top:24px}
h2{font-family:var(--serif);font-weight:300;font-size:clamp(28px,3.6vw,42px);line-height:1.1;
 letter-spacing:-.01em;margin:0}
.sec{padding:clamp(48px,7vw,96px) 0;border-bottom:1px solid var(--line)}
.sechead{display:flex;align-items:baseline;gap:20px;flex-wrap:wrap;margin-bottom:12px}
.count{font-size:12px;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:var(--t3)}
.secnote{color:var(--t2);max-width:60ch;margin-bottom:44px}
.fhead{display:flex;align-items:baseline;gap:16px;flex-wrap:wrap}
h3{font-family:var(--serif);font-weight:400;font-size:24px;letter-spacing:-.005em}
.meta{font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--bronze)}
.note{color:var(--t2);font-size:15px;margin:8px 0 22px;max-width:58ch}
.film,.concept{padding:36px 0;border-top:1px solid var(--line)}
.film:first-of-type,.concept:first-of-type{border-top:0;padding-top:0}
.row{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px;
 scrollbar-width:thin}
figure{flex:0 0 auto;min-width:0;scroll-snap-align:start}
video,img{display:block;width:100%;height:auto;background:#000;border-radius:3px}
.vid.r916,.vid\\39 16{}
figure.\\39 x16{width:min(230px,46vw)}
figure.\\34 x5{width:min(300px,60vw)}
figure.\\31 x1{width:min(300px,60vw)}
figcaption{font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;
 color:var(--t3);margin-top:10px}
.flags{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:36px}
.flag{background:var(--ink-2);border:1px solid var(--line);border-left:2px solid var(--bronze);
 border-radius:3px;padding:24px}
.flag h4{font-family:var(--serif);font-weight:400;font-size:19px;margin-bottom:10px}
.flag p{font-size:14.5px;color:var(--t2)}
.flag code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;
 background:rgba(255,255,255,.07);padding:1px 5px;border-radius:2px;color:var(--t1)}
footer{padding:clamp(48px,7vw,90px) 0 clamp(64px,9vw,120px);color:var(--t3);font-size:14px}
footer a{color:var(--t2)}
.hint{font-size:12px;color:var(--t3);margin-bottom:18px;letter-spacing:.02em}
@media (max-width:640px){.row{gap:12px}}
</style>
</head>
<body>

<header><div class="wrap">
  <div class="eyebrow">ZARI · Tanjore Villa · Coorg</div>
  <h1>Paid social kit,<br><em>built from the house itself.</em></h1>
  <p class="lede">Three films and twenty-seven still ads, in every ratio Meta serves. Every line of copy traces to the live booking page or the listing for the same property — nothing here is invented. Four things on the site need fixing before any spend; they are listed below.</p>
</div></header>

<div class="sec"><div class="wrap">
  <div class="sechead"><h2>The Reserve series</h2><span class="count">3 options · 4:5 feed</span></div>
  <p class="secnote">Three photographs, each graded from its original: morning on the balcony, day&rsquo;s end at the bay window, night on the bridge.</p>
  <div class="row">${reserve.map((f, i) => `
    <figure class="still 4x5" style="width:min(364px,78vw)"><img src="s/${f}" alt="Reserve series, option ${i + 1}"><figcaption>Option 0${i + 1}</figcaption></figure>`).join("")}
  </div>
</div></div>

<div class="sec"><div class="wrap">
  <div class="sechead"><h2>Fix these first</h2><span class="count">Before any spend</span></div>
  <p class="secnote">Found by reading the live page and its JavaScript.</p>
  <div class="flags">
    <div class="flag"><h4>No Meta Pixel. No funnel events.</h4><p>The page loads GTM, but <code>app.js</code> contains zero <code>dataLayer.push</code> calls and there is no <code>fbq</code> anywhere. The booking engine is a single-page app, so nothing is tracked past the first view. Without this you cannot optimise for bookings, retarget, or measure return.</p></div>
    <div class="flag"><h4>The address is wrong</h4><p>The page opens on “Coorg · Karnataka”, then gives the address as Srirangapatna, a different district from Coorg. The room description underneath it is generic boilerplate in a different voice to the rest of the page.</p></div>
    <div class="flag"><h4>Check-in time is unanswered</h4><p>Arrivals reads “Confirm with reservations” for both check-in and check-out. On a page whose job is to take the booking, that is a reason to leave and ask elsewhere.</p></div>
    <div class="flag"><h4>Three names, one house</h4><p>The gate is signed <strong>NP&nbsp;VILLA</strong>, clearly legible in both aerial photographs. The listing partner calls it “Tanjore”. Zari sells it as “Tanjore Villa”. Neither aerial is used here for that reason.</p></div>
  </div>
</div></div>

<div class="sec"><div class="wrap">
  <div class="sechead"><h2>The films</h2><span class="count">3 edits · 7 files</span></div>
  <p class="secnote">Built sound-off-first: the type carries the whole story, because most of the feed watches muted. They ship silent — licence a score before launch if you want one.</p>
  <p class="hint">Tap play. Scroll each row sideways for the other ratios.</p>
  ${FILMS.map((f) => filmBlock(...f)).join("")}
</div></div>

<div class="sec"><div class="wrap">
  <div class="sechead"><h2>The still ads</h2><span class="count">8 concepts · 24 files</span></div>
  <p class="secnote">Each concept exists at 4:5 for feed, 1:1 for carousel and right column, and 9:16 for Stories and Reels. The 9:16 files keep all type clear of Meta's top and bottom interface.</p>
  <p class="hint">Scroll each row sideways.</p>
  ${CONCEPTS.map(conceptBlock).join("")}
</div></div>

<footer><div class="wrap">
  <p>Destination for every ad: <a href="https://thezari.co.in/Booking/tanjore-villa">thezari.co.in/Booking/tanjore-villa</a></p>
  <p style="margin-top:10px">Masters, copy bank and campaign plan live in the repository at <code style="font-family:ui-monospace,monospace;font-size:12.5px">marketing/meta/tanjore-villa/</code>. Films and stills on this page are compressed viewing copies.</p>
</div></footer>

</body></html>`;

fs.writeFileSync(path.join(OUT, "index.html"), html);
const total = sh("du", ["-sh", OUT]).toString().trim();
console.log(`\n→ ${OUT}  (${total.split("\t")[0]})`);
