/* Builds the films.
 *
 *   node render-video.js              every film, every ratio
 *   node render-video.js arrival      one film
 *   node render-video.js arrival 9x16 one film, one ratio
 *
 * Pipeline, per shot:
 *   1. sharp/PIL-equivalent pre-crop to the output aspect at 3x scale
 *      (a dense source keeps zoompan's integer stepping invisible)
 *   2. a transparent type card rendered by the same CSS as the statics
 *   3. ffmpeg zoompan -> clip, card faded over it
 * Then an xfade chain joins the clips and a silent AAC track is attached,
 * because some players stutter on a video with no audio stream at all.
 */
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const films = require("./films.js");

const BUILD = __dirname;
const ROOT = path.resolve(BUILD, "..");
const SRC = path.join(ROOT, "source");
const OUT = path.join(ROOT, "video");
const TMP = path.join(BUILD, "_v");

const LOGO = fs
  .readFileSync(path.resolve(ROOT, "../../../assets/logos/zari.svg"), "utf8")
  .replace(/\s*role="img"|\s*aria-label="ZARI"/g, "");

const FPS = 30;
const XF = 0.6;              // crossfade length
const SS = 3;                // source supersample factor

const RATIOS = {
  "9x16": { w: 1080, h: 1920, pad: 92, logo: 150, dsp: 76, eyeb: 21, safeTop: 268, safeBot: 360 },
  "4x5":  { w: 1080, h: 1350, pad: 86, logo: 146, dsp: 74, eyeb: 20, safeTop: 86,  safeBot: 96  },
  "1x1":  { w: 1080, h: 1080, pad: 76, logo: 132, dsp: 64, eyeb: 19, safeTop: 76,  safeBot: 84  },
};

const sh = (cmd, args) =>
  execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 });

/* ---------- 1. pre-crop the still to the output aspect, supersampled ---------- */
function prepStill(image, ratio, focal, outFile) {
  const g = RATIOS[ratio];
  const W = g.w * SS, H = g.h * SS;
  const py = `
from PIL import Image
im = Image.open(${JSON.stringify(path.join(SRC, image))}).convert("RGB")
tw, th = ${W}, ${H}
sw, sh_ = im.size
s = max(tw / sw, th / sh_)
nw, nh = max(tw, int(round(sw * s))), max(th, int(round(sh_ * s)))
im = im.resize((nw, nh), Image.LANCZOS)
fx, fy = ${focal[0]}, ${focal[1]}
x = int(round((nw - tw) * fx)); y = int(round((nh - th) * fy))
x = max(0, min(nw - tw, x));    y = max(0, min(nh - th, y))
im.crop((x, y, x + tw, y + th)).save(${JSON.stringify(outFile)}, quality=96, subsampling=0)
`;
  sh("python3", ["-I", "-c", py]);
}

/* ---------- 2. type cards ---------- */
const CARD_CSS = `
<style>
@font-face{font-family:"Fraunces";src:url("../fonts/Fraunces.woff2") format("woff2");font-weight:300 700;font-display:block}
@font-face{font-family:"Fraunces";src:url("../fonts/Fraunces-Italic.woff2") format("woff2");font-weight:300 400;font-style:italic;font-display:block}
@font-face{font-family:"Fraunces";src:url("../fonts/Fraunces-ext.woff2") format("woff2");font-weight:300 700;font-display:block;unicode-range:U+20A0-20C0;}
@font-face{font-family:"Fraunces";src:url("../fonts/Fraunces-Italic-ext.woff2") format("woff2");font-weight:300 400;font-style:italic;font-display:block;unicode-range:U+20A0-20C0;}
@font-face{font-family:"Manrope";src:url("../fonts/Manrope.woff2") format("woff2");font-weight:400 800;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent}
.card{position:relative;overflow:hidden;font-family:"Manrope",sans-serif;-webkit-font-smoothing:antialiased}
.scrim{position:absolute;left:0;right:0;bottom:0;height:72%;
  background:linear-gradient(to top,rgba(14,10,8,.94) 0%,rgba(14,10,8,.88) 16%,rgba(14,10,8,.70) 34%,
  rgba(14,10,8,.42) 56%,rgba(14,10,8,.16) 78%,rgba(14,10,8,0) 100%)}
.eyebrow{font-weight:600;text-transform:uppercase;letter-spacing:.34em;color:#C9A45E;line-height:1}
.display{font-family:"Fraunces",Georgia,serif;font-weight:300;line-height:1.05;letter-spacing:-.012em;
  color:#fff;text-shadow:0 2px 30px rgba(0,0,0,.5)}
.display em{font-style:italic;font-weight:300}
.mark{color:#fff}.mark svg{display:block;width:100%;height:auto}
/* end card */
.end{position:absolute;inset:0;background:#FBF8F5;display:flex;flex-direction:column;
  align-items:center;justify-content:center;text-align:center;gap:30px}
.end .mark{color:#1D1613}
.end .eyebrow{color:#8C6A2C}
.end .display{color:#1D1613;text-shadow:none}
.end .cta{display:inline-flex;align-items:center;gap:16px;background:#1D1613;color:#FBF8F5;
  font-weight:700;letter-spacing:.2em;text-transform:uppercase;padding:26px 42px;border-radius:2px}
.end .url{font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:#6B5F5A}
.hair{width:88px;height:1px;background:#8C6A2C;opacity:.7}
</style>`;

function shotCardHTML(shot, ratio) {
  const g = RATIOS[ratio];
  const bottom = ratio === "9x16" ? g.safeBot : g.safeBot + 10;
  return `<!doctype html><meta charset="utf-8">${CARD_CSS}
  <div class="card" style="width:${g.w}px;height:${g.h}px">
    <div class="scrim"></div>
    <div class="mark" style="position:absolute;left:${g.pad}px;top:${g.safeTop}px;width:${g.logo}px">${LOGO}</div>
    <div style="position:absolute;left:${g.pad}px;right:${g.pad}px;bottom:${bottom}px;display:flex;flex-direction:column;gap:26px">
      ${shot.eyebrow ? `<div class="eyebrow" style="font-size:${g.eyeb}px">${shot.eyebrow}</div>` : ""}
      <div class="display" style="font-size:${g.dsp}px">${shot.display}</div>
    </div>
  </div>`;
}

function endCardHTML(shot, ratio) {
  const g = RATIOS[ratio];
  return `<!doctype html><meta charset="utf-8">${CARD_CSS}
  <div class="card" style="width:${g.w}px;height:${g.h}px">
    <div class="end" style="padding:${g.safeTop}px ${g.pad}px ${g.safeBot}px">
      <div class="mark" style="width:${Math.round(g.logo * 2.1)}px">${LOGO}</div>
      <div class="hair"></div>
      <div class="eyebrow" style="font-size:${Math.round(g.eyeb * 1.05)}px">${shot.eyebrow}</div>
      <div class="display" style="font-size:${Math.round(g.dsp * 1.3)}px">${shot.display}</div>
      ${shot.cta ? `<div class="cta" style="font-size:${Math.round(g.eyeb * 1.15)}px;margin-top:14px">${shot.cta}</div>` : ""}
      ${shot.url ? `<div class="url" style="font-size:${Math.round(g.eyeb * 0.95)}px">${shot.url}</div>` : ""}
    </div>
  </div>`;
}

async function renderCard(browser, html, w, h, file) {
  const tmp = path.join(TMP, "card.html");
  fs.writeFileSync(tmp, html);
  const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await pg.goto("file://" + tmp, { waitUntil: "load" });
  await pg.evaluate(() => document.fonts.ready);
  // Never ship a film in a fallback face again: fail if a brand font didn't load.
  const bad = await pg.evaluate(() => [...document.fonts].filter((f) => f.status === "error").map((f) => f.family));
  const ok = await pg.evaluate(() => [...document.fonts].some((f) => f.family.includes("Fraunces") && f.status === "loaded"));
  if (bad.length || !ok) throw new Error("brand font failed to load: " + bad.join(", "));
  await pg.waitForTimeout(220);
  await pg.screenshot({ path: file, omitBackground: true });
  await pg.close();
}

/* ---------- 3. one shot -> one clip ---------- */
function zoompanExpr(move, frames) {
  const n = Math.max(1, frames - 1);
  const Z = 0.115;                       // total travel
  const ease = `(on/${n})`;              // linear; the moves are slow enough that
                                         // easing would read as a stall
  switch (move) {
    case "push":  return { z: `1+${Z}*${ease}`, x: `iw/2-(iw/zoom/2)`, y: `ih/2-(ih/zoom/2)` };
    case "pull":  return { z: `${1 + Z}-${Z}*${ease}`, x: `iw/2-(iw/zoom/2)`, y: `ih/2-(ih/zoom/2)` };
    case "panR":  return { z: `${1 + Z}`, x: `(iw-iw/zoom)*${ease}`,        y: `ih/2-(ih/zoom/2)` };
    case "panL":  return { z: `${1 + Z}`, x: `(iw-iw/zoom)*(1-${ease})`,    y: `ih/2-(ih/zoom/2)` };
    case "panU":  return { z: `${1 + Z}`, x: `iw/2-(iw/zoom/2)`,            y: `(ih-ih/zoom)*(1-${ease})` };
    case "riseL": return { z: `1+${Z}*${ease}`, x: `(iw-iw/zoom)*(1-${ease}*0.7)`, y: `(ih-ih/zoom)*(1-${ease}*0.5)` };
    case "riseR": return { z: `1+${Z}*${ease}`, x: `(iw-iw/zoom)*(${ease}*0.7)`,   y: `(ih-ih/zoom)*(1-${ease}*0.5)` };
    default:      return { z: `1+${Z}*${ease}`, x: `iw/2-(iw/zoom/2)`, y: `ih/2-(ih/zoom/2)` };
  }
}

function buildShotClip(still, card, move, dur, ratio, out) {
  const g = RATIOS[ratio];
  const frames = Math.round(dur * FPS);
  const { z, x, y } = zoompanExpr(move, frames);
  const fadeIn = 0.45, fadeOut = 0.5;
  const cardIn = 0.15;                                  // card lands almost on the cut
  const cardHold = Math.max(0.6, dur - cardIn - fadeOut);

  const filter = [
    `[0:v]zoompan=z='${z}':x='${x}':y='${y}':d=1:s=${g.w}x${g.h}:fps=${FPS},` +
      `trim=duration=${dur},setpts=PTS-STARTPTS,format=rgba[bg]`,
    `[1:v]format=rgba,` +
      `fade=t=in:st=${cardIn}:d=${fadeIn}:alpha=1,` +
      `fade=t=out:st=${(cardIn + cardHold).toFixed(3)}:d=${fadeOut}:alpha=1,` +
      `trim=duration=${dur},setpts=PTS-STARTPTS[fg]`,
    `[bg][fg]overlay=0:0:format=auto,format=yuv420p[v]`,
  ].join(";");

  sh("ffmpeg", [
    "-y", "-loglevel", "error",
    "-loop", "1", "-framerate", String(FPS), "-t", String(dur), "-i", still,
    "-loop", "1", "-framerate", String(FPS), "-t", String(dur), "-i", card,
    "-filter_complex", filter, "-map", "[v]",
    "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
    "-r", String(FPS), out,
  ]);
}

function buildEndClip(card, dur, ratio, out) {
  const g = RATIOS[ratio];
  sh("ffmpeg", [
    "-y", "-loglevel", "error",
    "-loop", "1", "-framerate", String(FPS), "-t", String(dur), "-i", card,
    "-vf", `scale=${g.w}:${g.h},fade=t=in:st=0:d=0.4,format=yuv420p`,
    "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
    "-r", String(FPS), out,
  ]);
}

/* ---------- 4. xfade the clips together ---------- */
function joinClips(clips, durs, ratio, out) {
  const g = RATIOS[ratio];
  const inputs = [];
  clips.forEach((c) => inputs.push("-i", c));

  let filter = [];
  let last = "[0:v]";
  let acc = durs[0];
  for (let i = 1; i < clips.length; i++) {
    const off = (acc - XF).toFixed(3);
    const label = i === clips.length - 1 ? "[vout]" : `[x${i}]`;
    filter.push(`${last}[${i}:v]xfade=transition=fade:duration=${XF}:offset=${off}${label}`);
    last = label;
    acc = acc - XF + durs[i];
  }
  const total = acc;

  const args = ["-y", "-loglevel", "error", ...inputs,
    "-f", "lavfi", "-t", total.toFixed(3), "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"];

  if (filter.length) {
    args.push("-filter_complex", filter.join(";"), "-map", "[vout]");
  } else {
    args.push("-map", "0:v");
  }
  args.push(
    "-map", `${clips.length}:a`,
    "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-preset", "slow",
    "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "96k", "-shortest",
    "-movflags", "+faststart", "-s", `${g.w}x${g.h}`, out
  );
  sh("ffmpeg", args);
  return total;
}

/* ---------- main ---------- */
(async () => {
  const onlyFilm = process.argv[2];
  const onlyRatio = process.argv[3];
  fs.mkdirSync(OUT, { recursive: true });
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(TMP, { recursive: true });

  const browser = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });

  for (const film of Object.values(films)) {
    if (onlyFilm && film.id !== onlyFilm) continue;
    for (const ratio of film.ratios) {
      if (onlyRatio && ratio !== onlyRatio) continue;
      const g = RATIOS[ratio];
      process.stdout.write(`\n${film.id} · ${ratio}\n`);

      const clips = [], durs = [];
      for (let i = 0; i < film.shots.length; i++) {
        const s = film.shots[i];
        const clip = path.join(TMP, `${film.id}-${ratio}-${i}.mp4`);
        const card = path.join(TMP, `${film.id}-${ratio}-${i}.png`);

        if (s.kind === "end") {
          await renderCard(browser, endCardHTML(s, ratio), g.w, g.h, card);
          buildEndClip(card, s.dur, ratio, clip);
        } else {
          const still = path.join(TMP, `${film.id}-${ratio}-${i}.jpg`);
          prepStill(s.image, ratio, s.focal || [0.5, 0.5], still);
          await renderCard(browser, shotCardHTML(s, ratio), g.w, g.h, card);
          buildShotClip(still, card, s.move, s.dur, ratio, clip);
          fs.unlinkSync(still);
        }
        clips.push(clip); durs.push(s.dur);
        process.stdout.write(`   shot ${i + 1}/${film.shots.length}\r`);
      }

      const out = path.join(OUT, `${film.id}__${ratio}.mp4`);
      const total = joinClips(clips, durs, ratio, out);
      const kb = Math.round(fs.statSync(out).size / 1024);
      console.log(`   ✓ ${path.basename(out)}  ${total.toFixed(1)}s  ${kb} KB      `);
      clips.forEach((c) => fs.unlinkSync(c));
    }
  }

  await browser.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n→ ${OUT}`);
})();
