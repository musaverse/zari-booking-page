/* ZARI · Tanjore Villa — Meta video.
 *
 * Built sound-off-first: the type carries the whole story, because most of
 * the feed watches muted. Nothing moves fast; the house doesn't.
 *
 * move:  push | pull | panR | panL | panU | riseL | riseR
 * dur:   seconds on screen BEFORE the 0.6s crossfade is subtracted
 */

const BRAND = {
  url: "thezari.co.in",
  house: "Tanjore Villa · Coorg",
};

const END_RESERVE = {
  kind: "end",
  dur: 2.6,
  eyebrow: "Tanjore Villa · Coorg",
  display: "Book direct<br>with <em>ZARI.</em>",
  cta: "Reserve your stay",
  url: BRAND.url,
};

const END_SEE = {
  kind: "end",
  dur: 2.4,
  eyebrow: "Tanjore Villa · Coorg",
  display: "Five bedrooms.<br><em>Yours, whole.</em>",
  cta: "See the house",
  url: BRAND.url,
};

module.exports = {
  /* ------------------------------------------------------------------ *
   * ARRIVAL — the flagship. Cold audiences, Reels + Stories + Feed.
   * ------------------------------------------------------------------ */
  arrival: {
    id: "arrival",
    ratios: ["9x16", "4x5", "1x1"],
    shots: [
      { image: "01-arrival-bridge-dusk.jpg", move: "push",  dur: 3.8, focal: [0.50, 0.46],
        eyebrow: "Coorg · Karnataka",
        display: "You cross a bridge<br>to get to dinner." },

      { image: "03-temple-door.jpg",         move: "push",  dur: 3.4, focal: [0.50, 0.46],
        display: "The front door was carved<br>for a temple <em>172 years ago.</em>" },

      { image: "05-tanjore-painting.jpg",    move: "push",  dur: 3.4, focal: [0.42, 0.46],
        display: "Gold leaf in the<br>Tanjore paintings." },

      { image: "10-balcony-breakfast.jpg",   move: "riseL", dur: 3.4, focal: [0.40, 0.55],
        display: "Breakfast on the balcony,<br>before the mist lifts." },

      { image: "15-koi-pond-aerial.jpg",     move: "pull",  dur: 3.4, focal: [0.52, 0.52],
        display: "A stream runs<br>through the property." },

      { image: "07-dining-candlelit.jpg",    move: "push",  dur: 3.4, focal: [0.50, 0.55],
        display: "Five bedrooms.<br>One long rosewood table." },

      END_RESERVE,
    ],
  },

  /* ------------------------------------------------------------------ *
   * THE HOUSE — mid-funnel. Shows rooms and scale; answers "what do I
   * actually get". Runs to warm audiences and page engagers.
   * ------------------------------------------------------------------ */
  house: {
    id: "house",
    ratios: ["9x16", "4x5"],
    shots: [
      { image: "19-facade-front-night.jpg",       move: "push",  dur: 3.2, focal: [0.50, 0.42],
        eyebrow: "The whole house, yours",
        display: "A five-bedroom villa<br>near Madikeri." },

      { image: "06-living-swing.jpg",             move: "panR",  dur: 3.0, focal: [0.50, 0.50],
        display: "A living room<br>with a swing in it." },

      { image: "13-bedroom-ochre.jpg",            move: "panR",  dur: 3.0, focal: [0.45, 0.52],
        display: "Five bedrooms.<br>Five ensuite bathrooms." },

      { image: "09-veranda-pillars.jpg",          move: "panL",  dur: 3.0, focal: [0.45, 0.52],
        display: "Verandas on<br>both floors." },

      { image: "08-dining-day.jpg",               move: "push",  dur: 3.0, focal: [0.50, 0.55],
        display: "Home-cooked meals —<br>veg, non-veg or Jain." },

      { image: "17-estate-coffee.jpg",            move: "push",  dur: 3.0, focal: [0.50, 0.50],
        display: "Coffee and avocado<br>plantations all around." },

      END_SEE,
    ],
  },

  /* ------------------------------------------------------------------ *
   * SIX — retargeting bumper. One idea, one price, out.
   * ------------------------------------------------------------------ */
  six: {
    id: "six",
    ratios: ["9x16", "4x5"],
    shots: [
      { image: "02-bridge-lamps-night.jpg", move: "push", dur: 2.6, focal: [0.52, 0.50],
        eyebrow: "Tanjore Villa · Coorg",
        display: "Still thinking<br>about Coorg." },

      { image: "11-bay-window-stained-glass.jpg", move: "push", dur: 2.4, focal: [0.50, 0.50],
        display: "Heritage Room,<br>from <em>₹17,700</em> a night." },

      { kind: "end", dur: 2.0,
        eyebrow: "Taxes included · book direct",
        display: "Reserve<br><em>your stay.</em>",
        cta: "thezari.co.in",
        url: "" },
    ],
  },
};
