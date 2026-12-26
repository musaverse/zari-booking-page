/* Type for the Reserve film: one transparent PNG per line, in the approved fonts.  node film-type.js <outdir> */
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path");
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const LOGO = fs.readFileSync(path.resolve(__dirname, "../../../../assets/logos/zari.svg"), "utf8");
const F = (n) => "file://" + path.join(__dirname, "fonts", n);
const L = {
  logo: `<div style="width:150px">${LOGO}</div>`, name: `<div class="n">TANJORE VILLA BY ZARI</div>`,
  h1: `<div class="h">Wake up in Coorg.</div>`, s1: `<div class="s">Breakfast on the verandah,<br>overlooking the hills.</div>`,
  h2: `<div class="h">A few days at Tanjore Villa.</div>`, s2: `<div class="s">With nowhere in particular to be.</div>`,
  h3: `<div class="h">Stay a little longer.</div>`, s3: `<div class="s">Evenings on the terrace,<br>long after the sun has gone down.</div>`,
  e1: `<div class="h" style="font-size:146px;letter-spacing:-.02em">Tanjore Villa</div>`,
  e2: `<div style="display:flex;align-items:center;gap:20px"><span style="font:44px/1 A">by</span><span style="display:block;width:172px">${LOGO}</span></div>`,
  e3: `<div class="h" style="font-size:84px;letter-spacing:0">Coorg</div>`,
  cta: `<div style="font:46px/1 A">Enquire about your stay.</div>`,
};
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 400 } });
  for (const [k, h] of Object.entries(L)) {
    fs.writeFileSync(path.join(out, "_t.html"), `<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:C;src:url("${F("Cormorant-400.woff2")}")}@font-face{font-family:G;src:url("${F("CormorantGaramond-400.woff2")}")}@font-face{font-family:A;src:url("${F("AlegreyaSans-400.woff2")}")}
    *{margin:0}body{background:transparent;color:#fff;-webkit-font-smoothing:antialiased}#x{display:inline-block;padding:24px;white-space:nowrap}svg{display:block;width:100%;height:auto}
    .n{font:33px/1 A;letter-spacing:.03em;color:#E2BE7C}.h{font:90px/1 C;letter-spacing:-.02em}.s{font:44px/1.22 A}</style><div id="x">${h}</div>`);
    await p.goto("file://" + path.join(out, "_t.html")); await p.evaluate(() => document.fonts.ready);
    const st = await p.evaluate(() => [...document.fonts].map((f) => f.status));
    if (st.includes("error") || (k !== "logo" && !st.includes("loaded"))) throw new Error("font " + k + st);
    await p.locator("#x").screenshot({ path: path.join(out, k + ".png"), omitBackground: true });
  }
  fs.unlinkSync(path.join(out, "_t.html")); await b.close(); console.log("type ok");
})();
