/* ZARI · Tanjore Villa — Meta static creative.
 *
 * Every factual claim below traces to one of two sources:
 *   Z = thezari.co.in/Booking/tanjore-villa
 *   S = saffronstays.com listing for the same house
 * Keep it that way. If a line can't be sourced, it doesn't ship.
 */

const CTA_PRIMARY  = { label: "Reserve your stay", style: "solid" };
const CTA_SOFT     = { label: "See the house",     style: "ghost" };

const FACTS_HOUSE = [
  { k: "Where",  v: "Coorg" },
  { k: "House",  v: "5 bedrooms" },
  { k: "Sleeps", v: "Up to 15" },
];

module.exports = [
  /* ---------------------------------------------------------------- *
   * A · THE DOOR — cold-audience brand hook. One object, one claim.
   * ---------------------------------------------------------------- */
  {
    id: "A-the-door",
    stage: "prospecting",
    layout: "bleed",
    image: "03-temple-door.jpg",
    pos: { "4x5": "center", "1x1": "center", "9x16": "center" },
    eyebrow: "Coorg · Karnataka",
    display: "The front door was carved<br>for a temple <em>172 years ago.</em>",
    body: "Push it open, and the gold in the Tanjore paintings catches the light.",
    cta: CTA_SOFT,
  },

  /* ---------------------------------------------------------------- *
   * B · ARRIVAL — the hero frame. Highest-intent conversion creative.
   * ---------------------------------------------------------------- */
  {
    id: "B-arrival",
    stage: "prospecting",
    layout: "bleed",
    image: "01-arrival-bridge-dusk.jpg",
    pos: { "4x5": "center", "1x1": "center", "9x16": "center" },
    eyebrow: "Tanjore Villa · Coorg",
    display: "You cross a bridge<br>to get to dinner.",
    facts: FACTS_HOUSE,
    cta: CTA_PRIMARY,
  },

  /* ---------------------------------------------------------------- *
   * C · THE WHOLE HOUSE — groups, families, offsites, celebrations.
   * ---------------------------------------------------------------- */
  {
    id: "C-whole-house",
    stage: "prospecting",
    layout: "bleed",
    image: "04-hall-swing-painting.jpg",
    pos: { "4x5": "left", "1x1": "left", "9x16": "left" },
    eyebrow: "The whole house, yours",
    display: "Five bedrooms. Fifteen people.<br>One rosewood table.",
    body: "A heritage villa near Madikeri, with coffee and avocado plantations around it.",
    cta: CTA_PRIMARY,
  },

  /* ---------------------------------------------------------------- *
   * D · SLOW MORNINGS — the feeling. Softest, most scroll-stopping.
   * ---------------------------------------------------------------- */
  {
    id: "D-slow-mornings",
    stage: "prospecting",
    layout: "bleed",
    image: "10-balcony-breakfast.jpg",
    pos: { "4x5": "left", "1x1": "left", "9x16": "left" },
    eyebrow: "Life here",
    display: "Breakfast on the balcony.<br>The mist hasn't lifted yet.",
    body: "Home-cooked meals — vegetarian, non-vegetarian or Jain.",
    cta: CTA_SOFT,
  },

  /* ---------------------------------------------------------------- *
   * E · THE STREAM — the single most ownable detail of the property.
   * ---------------------------------------------------------------- */
  {
    id: "E-the-stream",
    stage: "prospecting",
    layout: "split",
    image: "15-koi-pond-aerial.jpg",
    pos: { "4x5": "center", "1x1": "center", "9x16": "center" },
    eyebrow: "Near Madikeri, Coorg",
    display: "A stream runs<br>through the property.",
    body: "For much of the year you can hear it from the house — past the koi pond, on through the coffee.",
    cta: CTA_SOFT,
  },

  /* ---------------------------------------------------------------- *
   * F · THE RATE — retargeting. Price does the work, photo stays quiet.
   * ---------------------------------------------------------------- */
  {
    id: "F-the-rate",
    stage: "retargeting",
    layout: "bleed",
    image: "02-bridge-lamps-night.jpg",
    pos: { "4x5": "center", "1x1": "center", "9x16": "center" },
    eyebrow: "Tanjore Villa · Coorg",
    display: "Still thinking<br>about Coorg.",
    price: { from: "Heritage Room, from", amt: "₹17,700", unit: "/ night",
             note: "Per room · 2 adults · taxes included · book direct" },
    cta: CTA_PRIMARY,
  },

  /* ---------------------------------------------------------------- *
   * G · WHAT YOU GET — considered, spec-led. Mid-funnel workhorse.
   * ---------------------------------------------------------------- */
  {
    id: "G-what-you-get",
    stage: "retargeting",
    layout: "frame",
    image: "09-veranda-pillars.jpg",
    pos: { "4x5": "center", "1x1": "center", "9x16": "center" },
    eyebrow: "Tanjore Villa",
    display: "The house, in full.",
    list: [
      "Five bedrooms, five ensuite bathrooms",
      "A 172-year-old temple door at the entrance",
      "A swing in the living room, a rosewood table that seats everyone",
      "A stream, a koi pond, coffee and avocado plantations",
      "Home-cooked meals · bonfire · barbecue on request",
    ],
    cta: CTA_PRIMARY,
  },

  /* ---------------------------------------------------------------- *
   * H · THE QUIET ONE — nature-first, for cold interest audiences
   *     that bounce off interiors.
   * ---------------------------------------------------------------- */
  {
    id: "H-the-quiet-one",
    stage: "prospecting",
    layout: "bleed",
    image: "16-coorg-mist.jpg",
    pos: { "4x5": "center", "1x1": "center", "9x16": "center" },
    eyebrow: "Coorg · Karnataka",
    display: "The mist comes up<br>through <em>the coffee.</em>",
    body: "A five-bedroom heritage villa near Madikeri. Yours, whole.",
    cta: CTA_SOFT,
  },
];
