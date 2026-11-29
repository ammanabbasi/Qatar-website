# Account optimisation — applied 2026-11-30 (01:50–02:05 AST)

Account 502-538-6770 (ABK Trading and Service, USD, time zone GMT+3). Every change
below was made in the Google Ads web UI under ceo.abktrading and read back from
**Change history** or from the saved asset. Old values are listed so each change
can be reverted by hand. Total daily budget is unchanged at **US$6.18/day**.

## Baseline the changes are judged against

No account changes were made between 23 Oct and 29 Nov, so **24 Oct – 29 Nov 2026
(37 days)** is a clean baseline. "Qualified lead" here means a saved PPF booking,
a cart order (WhatsApp cart send or online payment) or a wholesale dealer
application. WhatsApp clicks and phone taps are contact intent, not qualified
leads: a `wa.me` click does not prove a message was sent.

| 24 Oct – 29 Nov | Budget/day | Spend | Clicks | Avg CPC | Conversions (all) | Qualified | Search IS | Lost IS rank / budget |
|---|---|---|---|---|---|---|---|---|
| Campaign #1 | $4.18 | $159.66 | 341 | $0.47 | 17 (15 WhatsApp, 1 booking, 1 cart) | 2 | 10.2% | 66.6% / 23.3% |
| EN PPF Installation | $1.00 | $38.98 | 46 | $0.85 | 3 (3 WhatsApp) | 0 | 37.8% | 38.6% / 23.6% |
| AR PPF Installation | $1.00 | $26.37 | 26 | $1.01 | 3 (1 booking, 1 phone, 1 WhatsApp) | 1 | 47.6% | 48.1% / 4.3% |
| **Account** | **$6.18** | **$225.01** | **413** | **$0.54** | **23** | **3 ($75 each)** | 11.9% | 65.1% / 23.0% |

Over 90 days (1 Sep – 29 Nov, $431.80) the cost per qualified lead was $146 in
Campaign #1 (2), $53 in EN PPF (2 bookings) and $34 in AR PPF (1 booking).
Volumes are small; treat every per-campaign figure as directional.

## Changes

| # | Problem → evidence | Before | After | Expected benefit | Evaluate / roll back |
|---|---|---|---|---|---|
| 1 | Campaign #1's broad keywords on Maximize clicks drift into unrelated car searches. In the visible 90-day search terms, about $52 of $135 (≈39%) went to car makes, dealers, classifieds, spare parts, garages, model accessories, body repair and detailing services, with no conversions. 62% of search clicks are in Google's hidden "other search terms", so the true share is unknown. | 24 campaign negatives | **+90 campaign negatives** (63 phrase, 22 exact, 5 broad), e.g. `"toyota qatar"`, `"qatar living"`, `"car parts"`, `"car garage"`, `"car detailing near me"`, `[kia]`, `[land cruiser]`. None blocks a product the site sells; none blocks a Campaign #1 keyword except the routing terms in #2. | Same budget buys relevant searches instead of car-shopping traffic | At 14 days read Campaign #1's search terms; remove any negative that blocks a term with a past conversion. Revert set if Campaign #1 conversions per click fall >30% on ≥300 clicks. Remove from Keywords → Negative keywords. |
| 2 | Installation searches could be served by Campaign #1 (homepage landing) although the PPF Installation campaigns (configurator landing) have been live since 7 Oct. The launch-day routing negatives prepared on 6 Oct were never applied. | none | Campaign #1 broad negatives **installation, install, installer, installing, تركيب** (`"near me"` deliberately not added: it is Campaign #1's main keyword) | Installation intent lands on the booking configurator | Part of the same review as #1. Remove the five terms to revert. Campaign #1's `ppf installation` keyword (1 impression in 37 days) is now inert by design. |
| 3 | Campaign #1 used "Presence or interest", so people outside Qatar who search about Qatar can see the ads. ABK only sells in Qatar; both PPF campaigns already use Presence. The UI cannot split physical vs interest traffic, so the waste is a hypothesis. | Presence or interest | **Presence** (people in or regularly in Qatar) | Removes out-of-country clicks | Revert in Campaign settings → Locations → Location options if Campaign #1 impressions fall >40% with no other cause. |
| 4 | Budget was weighted to the campaign with the weakest qualified-lead cost. EN PPF lost 23.6% of impression share to budget. | C1 $4.18 · EN $1.00 · AR $1.00 | **C1 $3.18 · EN $2.00 · AR $1.00** (total $6.18) | More booking-intent clicks for the same total | If EN spends < $1.30/day over the first 14 days, move the unspent amount back to Campaign #1 so total delivery stays near $6.18. Revert if PPF cost per booking exceeds Campaign #1's cost per qualified lead over 6 weeks with ≥$100 PPF spend. |
| 5 | Both PPF campaigns lose about 40–48% of impression share to rank; several keywords already average $1.14–$1.18 against the $1.20 ceiling. Google gives no bid estimates under Maximize clicks. | Max CPC limit $1.20 (EN, AR) | **$1.60** (EN, AR) | Wins more booking-intent auctions | Keep if average CPC stays ≤ $1.30 and impression share rises. Lower to $1.40 if CPC rises >40% without an impression-share gain. |
| 6 | All six Campaign #1 sitelinks pointed at `/en/b2b/products?category=…`, which 308-redirects to the retail listing; `tint` and `ppf` are not category keys there, so two of them opened the unfiltered catalogue. | b2b listing URLs | Polish → `/en/b2c/categories/polish` · Car Shampoo → `…/shampoo` · Ceramic → `…/ceramic` · Tire Cleaner → `…/tyre` · Window Tint → `…/film` · PPF → `/en/b2c/ppf-installation` | No redirect hop; each sitelink opens the matching page | Sitelink edits go through review (Pending at time of change). Revert by editing the final URL back. |

### Added in the same-day review (2026-11-30, ~03:30 AST)

| # | Problem → evidence | Before | After | Expected benefit | Evaluate / roll back |
|---|---|---|---|---|---|
| 7 | Both PPF campaigns had **no advertiser sitelinks**. EN showed Google-AI sitelinks on a handful of impressions (0–6 each in the baseline); AR had none. Both campaigns lose 38–48% of impression share to rank, and assets count towards Ad Rank. | none | **Six campaign-level sitelinks each**, EN and AR: Matte (`?film=matte#quote`), Colour/PRISM (`?film=prism#quote`), Gloss PRO 10-year (`?film=pro#quote`), Instant quote (`#quote`), PPF cost guide (`/b2c/blog/ppf-cost-qatar`), brand comparison guide (`/b2c/blog/best-ppf-brands-qatar`). Descriptions repeat only what the site states (MATTE/PRISM 5 years, PRO 10 years, fixed installed prices, published warranty terms); no brand names in sitelink text. | Bigger ads and a direct path to the film the searcher wants | At 14 days: all 12 approved; sitelink-level clicks in Assets. Remove any sitelink with a policy issue. |

A headless check on Railway confirmed each deep link opens the quote sheet. It also
caught two wrong first drafts, fixed before review: `#quote-custom` opens the
"custom car type" path, and `#quote` goes straight to film choice with Full Body
preselected (panels only via "Change"). So the sixth sitelink is now worded as an
instant quote rather than "pick your own panels".

Reviewed, not changed: the account also serves Google-AI sitelinks and images.
The six images are genuine product pack shots of items ABK sells, and the dynamic
sitelinks are built from site pages, so they stay on. The AR callout
"فيلم VTEK أصلي" is **disapproved (copyrighted content)** and does not serve; only
VTEK can authorise the use. Billing runs on automatic payments with a $200
threshold; there is no account-level spending limit beyond the daily budgets.

## Verified

- Change history lists all 12 entries (01:50–02:02 AST) with old → new values, and
  all six sitelinks read back with the new final URLs from the saved assets.
- All destination URLs return 200 from Railway production (`/en`, both PPF pages,
  the five category pages, `/en/b2b/become-a-dealer`).
- Live tracking check against Railway production (headless Chrome, booking API
  mocked, every request to Google and Plausible blocked so nothing was recorded):
  the Google tag configures `AW-18200382552`; a WhatsApp click, a phone tap, a
  saved booking (value and booking ref as `transaction_id`) and a dealer application
  each push the right conversion label; the landing `gclid` reaches the booking API.
- The "Misconfigured" status on *PPF booking request* and *Wholesale Dealer
  Application* means no event in the last 7 days (last booking conversion 11 Nov;
  the dealer form has never been submitted), not a tag fault. Labels match the site.
- Auto-apply recommendations are all off; automatically created assets, broad match
  setting and AI Max are off; networks are Google Search only.

## Not done, and why

- **Advertiser identity verification is due 2026-12-21** (account banner: some ads
  may be paused or limited). Only the owner can complete it.
- No change to conversion goals: all campaigns bid on clicks, so goal settings do not
  steer delivery, and changing them would break comparison with the baseline.
  WhatsApp clicks are 19 of 23 conversions; demote them to secondary before any
  switch to conversion-based bidding.
- No offline "paid installation" import exists, and no enhanced conversions. Orders
  stored since 19 Nov carry the `gclid`, so an import is possible once paid PPF jobs
  are recorded.
- Campaign #1's landing page stays `/en`: it converts at 5.1% (mostly WhatsApp clicks).

## Review schedule

- **2026-12-14** — guardrails: spend pacing against $6.18/day, PPF average CPC,
  impression share, Campaign #1 search terms, sitelink approval.
- **2027-01-11** — decision review: 30 Nov – 10 Jan against the baseline above.
  Keep, adjust or revert each change by the criteria in the table.
