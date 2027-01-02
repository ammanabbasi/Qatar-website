# PPF installation page — claims and evidence (read 20 October 2026, re-read 3 November 2026: no changes at the sources)

Page: `/en|ar/b2c/ppf-installation`. Code: `src/data/ppfEvidence.ts` (sources and copy), `src/data/ppfInstall.ts`
(prices, warranty terms), `src/components/ppf/Ppf{TrustStrip,FilmChoice,Warranty,PriceList}.tsx`.
The repository is public: no cost, margin or installer-fee data belongs here.

Rule for this page: a claim stays only if (a) a visitor can open a third-party source that says it, or (b) it is a
commitment ABK makes in its own booking terms. Everything else was removed (section 3).

## 1. What the page claims, and where it is checked

| Claim on the page | Evidence | Status |
|---|---|---|
| VTEK lists ABK's showroom address and phone as its Qatar contact | vtekfilms.com/contact-us, Qatar block: "Zone 56, Shop 2, Building 1306 Street 70, Mesaimer, Qatar", +974 3083 8355 | Verified. The page does not name ABK and does not use "distributor", "official" or "authorised". |
| VTEK warranty covers film "professionally installed by authorized film installers" against "manufacturing defects such as bubbling, cracking, peeling and fading" | vtekfilms.com/warranty | Verified |
| Terms by film: PRO 10, MATTE 5, PRISM 5, ULTIMATE 15 (NEX 5, not sold) | vtekfilms.com/warranty table | Verified, re-read 25 December 2026: unchanged. **PRO PLUS is not on the chart, and the site's 8 years for MATTE and PRISM is ABK's term, not VTEK's** (section 4, decision 1). |
| Claims start with the original installer; VTEK makes the final decision | vtekfilms.com/warranty, "Claim Process" | Verified |
| Each job is registered on the NFC e-Warranty; the record shows vehicle, product installed, installation date, installer details, warranty terms and status | vtekfilms.com/warranty, "Your digital warranty" | Verified |
| The portal checks coverage with plate number + phone number | nfc.vtekfilms.com/verify (form read live; nothing was entered) | Verified |
| Warranty can pass to a new owner with proof of purchase | vtekfilms.com/faq | Verified, but that FAQ still uses the old "VERTEK" name; re-check periodically |
| Wait about 7 days before automatic or pressure washing; keep the jet off the edges; no wax or sealant on the film; PPF-specific coating (Autotriz PPF & Vinyl Wrap Coating) once a year; coat after fitting, not before | vtekfilms.com/faq | Verified |
| Fit on a new car; wait about 2 months after a respray | vtekfilms.com/faq | Verified |
| Self-healing top layer; a scratch through it will not heal | vtekfilms.com/faq (layer about 13 microns) | Verified |
| Finish descriptions (PRO balance of protection, gloss, flexibility; MATTE non-reflective satin; PRISM colour options) | vtekfilms.com/weather-armor | Verified (paraphrased) |
| 4.9 on Google from 11 reviews | Google Maps listing for ABK (`SITE.mapsUrl`) | Verified. Shown as text with a link, dated; not marked up as review schema. |
| 12-month ABK fitting guarantee, its exclusions, full refund up to 48 h before, one free reschedule, pay after slot is confirmed | ABK booking terms (`Terms.section4Body`, `/terms#ppf-bookings`) | ABK's own commitment |
| Installed prices | `src/data/ppfInstall.ts` (owner-confirmed, updated 2026-10-04) | Owner data |
| Published competitor prices | `src/data/ppfMarket.ts` (provider-published statements only, read 2026-10-20) | Sourced |

### VORQN ARMOR and ARMOR X, the films recommended since 31 December 2026

Read on vorqnlabs.com on 31 December 2026 (product pages and `/warranty`, English and Arabic).

| Claim on the page | Evidence | Status |
|---|---|---|
| Clear gloss that keeps the paint's own look; light swirl marks fade with warmth; repels water, resists yellowing; shields against stone chips, scratches and stains | ARMOR product page | Verified (paraphrased) |
| ARMOR X is VORQN's flagship and highest grade of clear film | ARMOR X product page | Verified. Said of VORQN's own range only, never against VTEK. |
| Elongation at least 295% (ARMOR) and 340% (ARMOR X); 7.5 mil; QUV 2,000 hours, delta under 1.5; roll 1.52 × 15 m | Product pages, "product data supplied to VORQN LABS" | Verified |
| TPU | Product pages | Verified. ABK's pages used to name the resin makers ("Covestro", "Lubrizol"); VORQN's pages do not, so the names were removed. |
| Written film warranty of 8 (ARMOR) and 10 years (ARMOR X), backed by VORQN LABS LLC; what it covers and excludes; not transferable; claims confirmed in 2 business days and decided in 10 | vorqnlabs.com/warranty | Verified |
| One installed price per film and car size. Never shown as a discount, a saving or a launch offer, and with no end date | Owner, 1 January 2027: the discount wording is removed, and the prices customers were paying stay as the normal prices. `VORQN_PRICE_PERCENT` in `src/data/ppfInstall.ts` | ABK's own prices |
| VTEK PPF is temporarily out of stock in Qatar: no Qatar price and no booking. The UAE page has its own supply and still sells it | Owner, 1 January 2027. `OUT_OF_STOCK_BRANDS` in `src/data/ppfInstall.ts`; empty the list when the film is back | ABK's own statement |
| In stock, and fitted at a VORQN-approved partner centre in Doha | Owner, 31 December 2026 | ABK's own statement |

No claim that VORQN is better than VTEK or the best in Qatar (owner, 31 December 2026). The page shows the
warranty years of both brands side by side, and says that VORQN's warranty stays with the first owner while
VTEK's can pass on. "Authorised installer" and the e-warranty check are said of VTEK films only.

## 2. How to refresh

Open each URL, compare it with the copy, then bump `EVIDENCE_CHECKED_AT` in `src/data/ppfEvidence.ts` (the page, the
WebPage `lastReviewed` date and `llms*.txt` all read it) and release. A source that no longer says it
means the copy goes. Update `GOOGLE_REVIEWS` from the Maps listing at the same time.

## 3. Claims removed, and why

| Removed | Why |
|---|---|
| "Installation photo": Toyota Land Cruiser in a Doha clean booth, "QAR 5,499 installed" | The file (`products/vertek/vertek-landcruiser-installation.webp`) is a stylised render of a Vertek film box, not a photo of a job. Removed from the page and from the Service schema. |
| Film thickness (7.5 / 8.0 / 8.5 mil), "aliphatic", "100% PVC-free", "99% gloss", "stable to 105°C", "UV index 11+", "repels desalinated tap water" | VTEK publishes none of these for its current films. Its FAQ says PRO is 8.0 mil and Ultra/Matte/Black 6.5 mil, which contradicts the page. |
| "Dust-filtered, climate-controlled clean booth", "VTEK-trained technicians", "VPC 2.0 plotted patterns, zero blade on paint", "Certified Installation Studio Network" | Nothing shows how the partner centre is equipped. VPC 2.0 is a real VTEK product, but nothing shows the centre uses it. These were added by the 4 and 17 October SEO passes, not by the owner. |
| "Official" / "exclusive" distributor, "no middleman", "zero reseller markup", "climate-controlled warehouse" | VTEK's pages use none of these words, and ABK is the middleman between customer and installer. The page now says "authorised distributor" and links the VTEK contact listing. The Arabic copy said "exclusive" (الحصري) while English said "official". |
| "Check your roll UID on nfc.vtekfilms.com/verify" | The portal asks for plate number and phone number. |
| "Wait 48 to 72 hours before the first wash" | VTEK says about 7 days before an automatic or pressure wash. |
| "9H ceramic over PPF is the gold standard" | VTEK says only a PPF-specific coating goes on the film, and coatings go on after fitting. |
| "5–12 year" warranty range | Installed films now run 8–12 years (15 for special-order ULTIMATE). ABK set PRO PLUS at 12 and MATTE and PRISM at 8 (decision 1). |

## 4. Decisions only the owner can make

1. **PRO PLUS warranty (12 years).** On 14 December 2026 ABK confirmed the 12-year term for Weather Armor PRO PLUS.
   The [PRO PLUS packaging](../../public/products/vtek/vtek-weather-armor-pro-plus.webp) also shows 12 years.
   VTEK's public warranty chart lists standard PRO at 10 years and omits PRO PLUS. The 12-year figure for
   this Qatar offer comes from ABK and the product artwork. The separate ABK fitting guarantee remains 12 months.
   **In the UAE PRO PLUS is sold with 10 years** (owner, 1 January 2027; `src/data/ppfUae.ts`), two fewer than in
   Qatar and on the packaging. No UAE term was given for MATTE or PRISM, so that page confirms it with the price.
   **MATTE and PRISM (8 years).** ABK's owner set both to 8 years on 25 December 2026. VTEK's public chart and its box
   artwork both say 5. So the site calls the 8 years a "film warranty", never a VTEK warranty. The PPF page still links
   to VTEK's warranty page for its terms, and a customer who opens it will see 5 years there. The "5 YEARS"
   badge was taken off the two product pictures and the line-up picture (it was not redrawn as 8).
   Terms section 4 now says so openly: VTEK publishes 5 years, and ABK itself covers the same defects from then until
   8 years from the fitting date. If VTEK confirms 8 years in writing, shorten that paragraph to VTEK's warranty alone.
2. **Installer proof.** The partner centres stay unnamed, so the page points to what VTEK's own record shows (installer
   details on the e-warranty). To go further, ask VTEK for an authorisation letter or a crawlable installer listing, and
   decide whether a redacted certificate can be shown.
3. **Real photographs.** No image in the repo is proven to be a real job or showroom photo, so the page shows none as
   evidence. Send handover photos, a photo of a registered NFC tag, and a screenshot of an e-warranty record
   (plate number blurred) and a "recent jobs" strip can be added.
4. **Process the new copy now promises.** The page says every job is registered on VTEK's e-warranty before the car
   leaves, that the installer's details appear on it, and that you can check it with plate number and phone number.
   Make sure the centre registers each job with the customer's plate and mobile.
5. **Other pages (updated 20 Oct, second pass).** The five VTEK PPF product pages, the film category page and the
   VTEK brand hub now follow the same rule: no thickness, "aliphatic", nano-coat or "Made in USA" claims; "authorised
   distributor" with the VTEK contact listing instead of "official & exclusive"; warranty registration on VTEK's NFC
   e-Warranty. The Arabic gateway no longer says "exclusive" where the English does not. **Not changed:** the home
   page's "Official & Exclusive Distributor" badge (your own wording since launch, covering VTEK, Autotriz, Briller and
   Grizzly — keep it only if you hold exclusivity agreements), Grizzly's own roll specs, and the Solar Armor
   "99% UV / 95% IR" figures (window film, not checked here).
6. **Google Business Profile.** The listing name still carries "Vertek & Autotriz" (see the 20 Oct traffic audit).
