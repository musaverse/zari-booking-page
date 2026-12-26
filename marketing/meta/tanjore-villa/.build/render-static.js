/* Renders every concept × every Meta placement ratio to PNG + JPG.
 *   node render-static.js            all concepts
 *   node render-static.js A-the-door  one concept
 */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const concepts = require("./concepts.js");

const BUILD = __dirname;
const ROOT = path.resolve(BUILD, "..");
const SRC = path.join(ROOT, "source");
const OUT = path.join(ROOT, "static");

const LOGO = fs
  .readFileSync(path.resolve(ROOT, "../../../assets/logos/zari.svg"), "utf8")
  .replace(/\s*role="img"|\s*aria-label="ZARI"/g, "");

/* Per-ratio geometry. 9:16 keeps everything inside Meta's Stories/Reels
   safe area: nothing important above 250px or below 1580px. */
const RATIOS = {
  "4x5":  { w: 1080, h: 1350, pad: 84,  logo: 148, dsp: 82, sub: 27, eyeb: 20, top: 84,  bot: 84  },
  "1x1":  { w: 1080, h: 1080, pad: 76,  logo: 134, dsp: 70, sub: 25, eyeb: 19, top: 76,  bot: 76  },
  "9x16": { w: 1080, h: 1920, pad: 88,  logo: 152, dsp: 86, sub: 28, eyeb: 21, top: 268, bot: 348 },
};

const esc = (s) => String(s).replace(/&(?!#?\w+;)/g, "&amp;");

function factsHTML(facts) {
  if (!facts) return "";
  return `<div class="facts">${facts
    .map((f) => `<div class="f"><div class="k">${esc(f.k)}</div><div class="v">${esc(f.v)}</div></div>`)
    .join("")}</div>`;
}

function priceHTML(p) {
  if (!p) return "";
  return `<div class="price">
    <div class="from">${esc(p.from)}</div>
    <div><span class="amt">${esc(p.amt)}</span><span class="unit">${esc(p.unit)}</span></div>
    <div class="note">${esc(p.note)}</div>
  </div>`;
}

function ctaHTML(c) {
  if (!c) return "";
  return `<div><span class="cta ${c.style === "ghost" ? "ghost" : ""}">${esc(c.label)}<span class="arrow">&#8594;</span></span></div>`;
}

function listHTML(items) {
  if (!items) return "";
  return `<ul class="list">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
}

/* ---------- layouts ---------- */

function layoutBleed(c, r, g, img) {
  const gap = r === "9x16" ? 34 : 28;
  return `
  <div class="ad r${r.replace("x", "")}">
    <div class="shot pos-${c.pos[r]}"><img src="${img}"></div>
    <div class="scrim-t"></div>
    <div class="scrim-b"></div>
    <div class="mark" style="position:absolute;left:${g.pad}px;top:${g.top}px;width:${g.logo}px">${LOGO}</div>
    <div class="stack" style="position:absolute;left:${g.pad}px;right:${g.pad}px;bottom:${g.bot}px;gap:${gap}px">
      <div class="eyebrow" style="font-size:${g.eyeb}px">${esc(c.eyebrow)}</div>
      <div class="display" style="font-size:${g.dsp}px">${c.display}</div>
      ${c.body ? `<div class="body" style="font-size:${g.sub}px">${esc(c.body)}</div>` : ""}
      ${c.facts || c.price ? `<div class="rule" style="margin-top:${gap * 0.4}px"></div>` : ""}
      ${factsHTML(c.facts)}
      ${priceHTML(c.price)}
      <div style="margin-top:${gap * 0.5}px">${ctaHTML(c.cta)}</div>
    </div>
  </div>`;
}

/* Photo above, paper panel below — reads like a hotel brochure spread.
   On 9:16 the panel is centred in the band between the photo and Meta's
   bottom UI, so the safe area reads as margin rather than dead space. */
function layoutSplit(c, r, g, img) {
  // The panel sizes itself to its type; the photo takes everything left over.
  // On 9:16 a spacer reserves Meta's bottom UI band so nothing hides behind it.
  const gap = r === "1x1" ? 22 : 28;
  const padY = r === "1x1" ? 64 : 78;
  return `
  <div class="ad r${r.replace("x", "")} panel" style="display:flex;flex-direction:column">
    <div style="position:relative;flex:1 1 auto;min-height:0;overflow:hidden">
      <div class="shot pos-${c.pos[r]}"><img src="${img}"></div>
      <div class="scrim-t" style="height:46%"></div>
      <div class="mark" style="position:absolute;left:${g.pad}px;top:${r === "9x16" ? 268 : g.top}px;width:${g.logo}px;color:#fff">${LOGO}</div>
    </div>
    <div class="stack" style="flex:0 0 auto;padding:${padY}px ${g.pad}px ${padY}px;gap:${gap}px">
      <div class="eyebrow" style="font-size:${g.eyeb}px">${esc(c.eyebrow)}</div>
      <div class="display" style="font-size:${Math.round(g.dsp * 0.86)}px">${c.display}</div>
      ${c.body ? `<div class="body" style="font-size:${g.sub}px;max-width:23em">${esc(c.body)}</div>` : ""}
      <div style="margin-top:10px">${ctaHTML({ ...c.cta, style: "solid" })}</div>
    </div>
    ${r === "9x16" ? `<div style="flex:0 0 ${g.bot - padY}px"></div>` : ""}
  </div>`;
}

/* Paper field, inset photo, specification list. Mid-funnel / retargeting. */
function layoutFrame(c, r, g, img) {
  const inset = r === "1x1" ? 64 : 76;
  const photoH = r === "9x16" ? 900 : r === "1x1" ? 430 : 560;
  return `
  <div class="ad r${r.replace("x", "")} panel" style="background:var(--paper)">
    <div class="stack" style="position:absolute;inset:0;padding:${r === "9x16" ? g.top : inset}px ${inset}px ${r === "9x16" ? g.bot : inset}px;gap:${r === "1x1" ? 26 : 34}px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div class="mark" style="width:${g.logo}px;color:var(--ink)">${LOGO}</div>
        <div class="eyebrow" style="font-size:${Math.round(g.eyeb * 0.82)}px">${esc(c.eyebrow)}</div>
      </div>
      <div style="height:${photoH}px;overflow:hidden;border-radius:2px">
        <div class="shot pos-${c.pos[r]}" style="position:relative;height:100%"><img src="${img}"></div>
      </div>
      <div class="display" style="font-size:${Math.round(g.dsp * 0.8)}px">${c.display}</div>
      <div class="rule"></div>
      ${listHTML(c.list)}
      <div style="margin-top:auto">${ctaHTML({ ...c.cta, style: "solid" })}</div>
    </div>
  </div>`;
}

const LAYOUTS = { bleed: layoutBleed, split: layoutSplit, frame: layoutFrame };

const EXTRA_CSS = `
.list { list-style:none; display:flex; flex-direction:column; gap:18px; }
.list li { position:relative; padding-left:34px; font-family:var(--sans); font-weight:400;
  font-size:26px; line-height:1.4; color:var(--ink-2); }
.list li::before { content:""; position:absolute; left:0; top:.62em; width:14px; height:1px; background:var(--bronze); }
`;

function page(body) {
  return `<!doctype html><html><head><meta charset="utf-8">
  <link rel="stylesheet" href="style.css"><style>${EXTRA_CSS}</style></head>
  <body>${body}</body></html>`;
}

(async () => {
  const only = process.argv[2];
  const list = only ? concepts.filter((c) => c.id === only) : concepts;
  fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });
  let n = 0;

  for (const c of list) {
    for (const [r, g] of Object.entries(RATIOS)) {
      const img = "file://" + path.join(SRC, c.image);
      const html = page(LAYOUTS[c.layout](c, r, g, img));
      const tmp = path.join(BUILD, `_tmp-${c.id}-${r}.html`);
      fs.writeFileSync(tmp, html);

      const pg = await browser.newPage({
        viewport: { width: g.w, height: g.h },
        deviceScaleFactor: 1,
      });
      await pg.goto("file://" + tmp, { waitUntil: "load" });
      await pg.evaluate(() => document.fonts.ready);
      await pg.waitForTimeout(260);

      const file = path.join(OUT, `${c.id}__${r}.jpg`);
      await pg.screenshot({ path: file, type: "jpeg", quality: 92 });
      await pg.close();
      fs.unlinkSync(tmp);
      n++;
      console.log("  ✓", path.basename(file));
    }
  }
  await browser.close();
  console.log(`\n${n} files → ${OUT}`);
})();
