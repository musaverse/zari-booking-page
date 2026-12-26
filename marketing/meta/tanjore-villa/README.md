# Tanjore Villa — Meta advertising kit

Everything needed to run paid social for one property: the creative, the copy,
the campaign plan, and the tracking work that has to land before any of it is
worth the spend.

```
source/      20 curated master photographs, 2560px, colour-managed
static/      24 finished ads — 8 concepts × 4:5, 1:1, 9:16
video/       7 films — 3 edits × the ratios each one needs
copy/        the copy bank, by angle, with every claim sourced
.build/      the generator. Edit concepts.js / films.js and re-run.
```

Rebuild after any edit:

```bash
cd marketing/meta/tanjore-villa/.build && node render-static.js && node render-video.js
```

---

## 1. Read this before you spend anything

Three things on the live site will cost more money than any creative choice in
this folder can win back. The first two are quick fixes.

### 1.1 The landing page gives the wrong address

`thezari.co.in/Booking/tanjore-villa` opens with **"COORG · KARNATAKA"** and
"Near Madikeri, Coorg" — correct. Then, further down, the Heritage Room
description and the *At the house* block both read:

> 128/11, Emerald Enclave, Belagola, Srirangapatna, Mandya, Karnataka, 571606

Srirangapatna is in a different district, well over 100 km from Madikeri by road. A guest who clicks a Coorg ad
and reads a Mandya address on the booking page stops trusting the page, and
some of them stop at exactly that moment. The room description is also
generic boilerplate — *"offers guests a warm and comfortable accommodation
experience in a peaceful setting"* — sitting directly underneath genuinely
beautiful copy about the temple door. It reads as a different company wrote it.

**Fix before launch.** The address field and the Heritage Room description both
need the real Coorg location and a description written in the voice the rest of
the page already uses.

### 1.2 Check-in and check-out say "Confirm with reservations"

Under *Good to know → Arrivals*, both fields read "Confirm with reservations."
On a page whose job is to take a booking, an unanswered logistics question is a
reason to leave and ask on WhatsApp instead — and most people don't.

### 1.3 There is no Meta Pixel, and the funnel emits no events

This is the expensive one. The page loads GTM container `GTM-TVWJGBXN`, but:

- there is no `fbq` anywhere on the page or in `assets/js/app.js`;
- `app.js` (115 KB) contains **zero** `dataLayer.push` calls.

The booking engine is a single-page app — `renderHouse`, `renderJourney`,
`showCalendar`, `pay`, `renderReserved` all swap the view without a navigation.
So even GA4 currently sees one pageview for the entire booking flow, and Meta
sees nothing at all.

Without this you cannot optimise for purchases, cannot build retargeting
audiences, cannot compute ROAS, and cannot run any of the retargeting ads in
this kit. Campaigns will be limited to traffic optimisation, which for a
₹17,700-a-night villa is close to burning money.

**The minimum spec.** Add the Meta base pixel, then fire these five events from
the functions that already exist in `assets/js/app.js`:

| Event | Fire from | Parameters |
|---|---|---|
| `ViewContent` | `renderHouse(p)` | `content_ids:[p.id]`, `content_type:'product'`, `content_name:p.name` |
| `Search` | `showCalendar(p)` once dates are chosen | `content_ids`, `checkin_date`, `checkout_date`, `num_adults` |
| `AddToCart` | `goStep('you')` | `content_ids`, `value` from `quote(p, trip).total`, `currency:'INR'` |
| `InitiateCheckout` | `pay()`, after the consent check passes | `value`, `currency:'INR'`, `num_items` |
| `Purchase` | `renderReserved(p)` when `b.payment.status === 'paid'` | `value: b.payment.amount`, `currency:'INR'`, `order_id: b.bookingId` |

Guard `Purchase` against double-fires on re-render — key it on `b.bookingId` and
keep a seen-set, because `renderReserved` can run again on a hash change.

Also send **Conversions API** server-side from `payment.php`, where the Razorpay
webhook already verifies the payment. Browser-only pixels lose a meaningful
share of iOS conversions, and `payment.php` is the one place that knows for
certain that money moved. Deduplicate browser and server events with a shared
`event_id`.

> This is a developer task, not a marketing task, and it is the single highest
> return item in this document. I have not changed any site code — say the word
> and I'll implement it.

### 1.4 The house answers to three different names

The gate is physically signed **"NP VILLA"** — clearly legible in both aerial
photographs (`source/14-aerial-dusk.jpg`, `source/20-aerial-valley-house.jpg`).
SaffronStays lists it as **"Tanjore"**. Zari sells it as **"Tanjore Villa"**.

Neither aerial is used in this kit for that reason, and you should not run
either one as-is. Longer term it is worth deciding what a guest sees when they
pull up to the gate after booking a "ZARI house" — arriving at a sign with a
different name on it is a small thing that undercuts an expensive stay.

### 1.5 One commercial question you need to answer

The Zari page sells the **Heritage Room** at ₹17,700/night for 2 adults. The
SaffronStays listing sells the **whole five-bedroom villa** from ₹33,999/night
+ GST. Those are two different products at two very different price points,
and the ads in this kit lean on *"five bedrooms, sleeps 15, yours whole"*,
which is the stronger and more differentiated offer.

If direct booking can only sell one room at a time, the whole-house creative
(`C`, `G`, the `house` film) will generate enquiries you cannot fulfil, and the
landing page will contradict the ad. **Decide before launch whether
thezari.co.in can sell the full villa**, and if it can't, either add it or run
only the room-led angles.

---

## 2. Creative inventory

### Static — `static/`

| ID | Angle | Layout | Best for |
|---|---|---|---|
| `A-the-door` | The 172-year-old temple door | Full-bleed | Cold. Strongest single-idea hook. |
| `B-arrival` | Blue-hour arrival over the bridge | Full-bleed + facts | Cold. The hero frame. |
| `C-whole-house` | Five bedrooms, fifteen people | Full-bleed | Cold. Groups, reunions, offsites. |
| `D-slow-mornings` | Breakfast on the balcony | Full-bleed | Cold. Softest, broadest. |
| `E-the-stream` | The stream and koi pond | Photo + paper panel | Cold. Reads editorial, not ad-like. |
| `F-the-rate` | ₹17,700, book direct | Full-bleed + price | **Retargeting only.** |
| `G-what-you-get` | The house in full, as a list | Paper + inset photo | Retargeting, objection handling. |
| `H-the-quiet-one` | Mist over the coffee | Full-bleed | Cold. For audiences that bounce off interiors. |

Each exists at `__4x5` (feed), `__1x1` (carousel, right column, Audience
Network) and `__9x16` (Stories, Reels). The 9:16 files keep all type between
268px and 1560px, clear of Meta's top and bottom UI.

### Reserve series — `static/reserve/`

Three 4:5 options (2160×2700), each on its own graded photograph (`source/*-graded.jpg`):
`01-just-for-you` (balcony, morning), `02-gentle-end` (bay window), `03-still-thinking` (bridge, night).
Type: Cormorant (heading), Cormorant Garamond (subheading), Alegreya Sans (name and reserve line).
Option 2 is year-end copy, so stop it after 31 December. Rebuild with `.build/render-reserve.js`;
the grades are `.build/grade-day.py` and `.build/grade.py`. Retouched out: a loose cable, a camera
and a sensor on the wall (bridge), and a sticker on the curtain rod (bay window).

### A few days at Tanjore Villa — `video/a-few-days__*.mp4`

One 17.6s film (4:5 feed, 9:16 Stories and Reels), revised to the client's notes. It replaces "One day". No seasonal lines, so
it has no end date. Verandah breakfast, the villa at dusk, the terrace after dark, then the lit front with the name, Coorg and
the enquiry line. The photographs fill the frame: a light shade sits under the words only. Same score as before, synthesised by
`.build/film-sound.py`, so there is no music to license. Grades: `.build/grade-stay.py`. Rebuild with `.build/film-type.js`,
then `.build/film.py`. All four photographs are from the SaffronStays listing: confirm the rights first (§7). No gate sign and
no people are in frame.

### Video — `video/`

| File | Length | Use |
|---|---|---|
| `arrival__9x16` / `__4x5` / `__1x1` | ~21s | Flagship. Cold audiences, all placements. |
| `house__9x16` / `__4x5` | ~18s | Mid-funnel. Rooms, scale, meals. |
| `six__9x16` / `__4x5` | ~6s | Retargeting bumper and frequency filler. |

All three are built **sound-off-first** — the type carries the whole story,
because most of the feed watches muted. They currently ship with a silent audio
track. Adding a licensed score will lift completion rates; see §7.

---

## 3. Campaign structure

Two campaigns. Resist the urge to add more — one property cannot feed six ad
sets, and splitting the data will keep every one of them out of learning.

### Campaign 1 — Sales (prospecting)
- **Objective:** Sales. Optimise for `Purchase` once §1.3 is live and you are
  clearing ~15–20 purchases a week; until then optimise for `InitiateCheckout`,
  and before *that* exists, for Landing Page Views.
- **Budget:** Advantage+ campaign budget.
- **Ad set 1 — Advantage+ / broad.** No interest stack. Age 28–60, all genders.
  Let the pixel find them. This is the default winner for a single high-ticket
  SKU in India.
- **Ad set 2 — Interest stack** (run only as a check against broad; kill it if
  broad wins twice in a row):
  travel interests — *luxury travel, boutique hotel, villa rental, homestay,
  Coorg, Madikeri, coffee plantation, weekend getaway*; brand adjacency —
  *SaffronStays, Airbnb Luxe, Evolve Back, The Postcard Hotel, Taj Hotels*;
  behaviours — *frequent international travellers, engaged shoppers*.
- **Geography:** Bengaluru first and heaviest — it is the drive-in market.
  Then Mysuru, Mangaluru, Hyderabad, Chennai. Add Mumbai, Delhi NCR and Pune
  only once Bengaluru is profitable; they are fly-in markets with longer
  consideration and worse first-touch economics.
- **Placements:** Advantage+ placements. The kit covers every ratio Meta will
  ask for.

### Campaign 2 — Sales (retargeting)
- **Audiences,** in one ad set, stacked and deduplicated:
  - site visitors, 30 days (needs §1.3)
  - `ViewContent` but not `Purchase`, 30 days
  - `InitiateCheckout` but not `Purchase`, 14 days — bid hardest here
  - video viewers ≥50%, 30 days (works today, no pixel needed)
  - Instagram and Facebook page engagers, 90 days (works today)
- **Creative:** `F-the-rate`, `G-what-you-get`, `six`.
- **Frequency cap:** watch it weekly. Above ~4 in 7 days on a list this small
  you are annoying people who already said no.

### Lookalikes — later
Build 1% lookalikes of purchasers only once you have 100+ purchase events.
A lookalike seeded on 20 conversions is noise.

---

## 4. A first-month plan

Figures below are a **planning frame to validate against your own data**, not a
forecast. Coorg villa demand is strongly seasonal and weekend-weighted.

| Week | Prospecting / day | Retargeting / day | What you are buying |
|---|---|---|---|
| 1–2 | ₹2,000 | ₹500 | Creative signal. Do not judge ROAS yet. |
| 3 | ₹2,500 | ₹800 | First read on which angle wins. |
| 4 | ₹3,000 | ₹1,000 | Scale the winner, cut the bottom two ads. |

Roughly **₹70–80k in month one.** Below about ₹1,500/day prospecting you will
not exit the learning phase on a purchase event and the whole exercise becomes
guesswork.

**Launch with four ads in prospecting, not eight:** `A-the-door`,
`B-arrival`, `C-whole-house`, and the `arrival` film. Add `D`, `E`, `H` in
week 3 as refreshes. Shipping all eight at once starves every one of them.

**Weekend bias.** Dayparting is usually over-engineered, but for a two-night
leisure villa, Thursday–Sunday consistently carries the intent. Check it in
your own breakdown before acting on it.

---

## 5. Launch checklist

- [ ] Fix the Srirangapatna address and the boilerplate room description (§1.1)
- [ ] Publish real check-in / check-out times (§1.2)
- [ ] Meta Pixel + the five funnel events + Conversions API (§1.3)
- [ ] Decide whether direct booking sells the whole villa (§1.5)
- [ ] Note the "NP VILLA" gate signage (§1.4) — do not run either aerial as-is
- [ ] Verify the ₹17,700 rate is still current — it was quoted for 27–28 Dec 2026
- [ ] Domain verified in Business Manager; Aggregated Event Measurement configured
      with `Purchase` as priority 1
- [ ] UTMs on every ad (template in `copy/ad-copy.md`)
- [ ] Confirm photo licensing (§7)
- [ ] Instagram account linked, so Reels and Stories placements can run

---

## 6. What to look at, and when

- **Days 1–3.** Delivery and CPM only. Do not touch anything. Edits reset learning.
- **Day 7.** Hook rate (3-second views ÷ impressions) and cost per landing page
  view by ad. Kill the bottom two ads. Nothing else.
- **Day 14.** Cost per `InitiateCheckout`. If it is more than ~8% of average
  booking value, the problem is the landing page, not the creative.
- **Day 30.** ROAS by angle. Scale the winning angle by producing two more
  variants of it rather than raising budget on a tiring ad.

The honest read on a property like this: Meta's reported ROAS will understate
reality, because a share of guests will see an ad, then search the brand, then
book direct or phone the house (`+91 98450 50968` is on the page). Keep an eye
on branded search volume and direct traffic as a corroborating signal, and ask
the reservations desk to log "where did you hear about us".

---

## 7. Rights, compliance and the music question

**Photography.** `source/` mixes two origins. Files `01`, `03`, `06`, `07`,
`10`, `15`, `16` come from `thezari.co.in` and are already in Zari's own use.
The rest were published on the SaffronStays listing for the same house.
**Confirm with the owner that Zari holds the rights to those before running
them in paid media** — a listing partner's photography is often licensed to
that partner. If the answer is no, every ad can be rebuilt from the Zari set
alone; the `.build` scripts make that a one-line change.

**People in frame.** `02-bridge-lamps-night` shows an identifiable person.
Confirm a model release exists, or swap that frame — it is used in `F-the-rate`
and in the `six` bumper.

**Meta policy.** Nothing in this kit uses before/after claims, personal
attributes, or exaggerated benefit language, which are the usual rejection
causes in travel. Prices are stated with their conditions attached.

**Music.** The films ship silent by design and work that way. If you want a
score, licence one — Meta's own Sound Collection is free and cleared for ads,
and a slow solo piano or sparse strings suits this house. Do not use a
commercial track; Reels audio rights do not extend to paid ads.

---

## 8. A note on repository weight

`source/`, `static/` and `video/` are about 68 MB of binaries in a repository
that was previously around 1 MB. They are committed because they are the
deliverable and you should not need a build toolchain to get at them.

If creative iteration becomes regular, move the rendered output to object
storage or a shared drive and keep only `source/` and `.build/` here —
the build scripts regenerate every still and every film deterministically from
`source/`, so nothing is lost.

## 9. Changing the creative

Copy lives in `.build/concepts.js` (static) and `.build/films.js` (video).
Both are plain data. Change a headline, swap an image, re-run the renderer —
the type system, scrims, safe areas and export settings stay consistent across
all 32 files.
