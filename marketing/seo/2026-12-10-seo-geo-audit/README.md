# SEO / GEO pass, 10 Dec 2026

abktradingservice.com (ABK Trading & Service, Mesaimeer, Doha). Conversions: PPF booking request, cart order,
dealer application, WhatsApp and phone taps. Raw exports and readings are in `raw/`; earlier passes:
`../2026-10-23-seo-geo-audit.md`, `../2026-11-30-seo-geo-audit.md`.

Labels: **VERIFIED** (read from the source today), **LIKELY** (strong evidence, not proven), **UNKNOWN**.
GEO tactics: **ESTABLISHED** (search-engine guidance) or **EXPERIMENTAL**. No projected gains anywhere below:
a change counts as working only when the review data shows it.

## 1. Where things stood (baseline, read 10 Dec)

| Area | Reading | Source |
|---|---|---|
| Google Search, 3 months (8 Sep – 7 Dec) | 674 clicks, 15.6k impressions, CTR 4.3%, position 6.5; Qatar 562 clicks; mobile 494 | `raw/gsc_3m/` |
| Google Search, last 14 days vs previous 14 | clicks 130 vs 162, impressions 4.26k vs 4.24k, position 6.7 vs 5.7. Mostly the EN tint guide (16 vs 29 clicks) plus two pages changed on purpose. Small numbers: LIKELY noise plus AI Mode taking the clicks | `raw/gsc-bing-readings_2026-12-10.txt` |
| Top pages (3 months) | `/en` 193 clicks; EN tint guide 97 / 3,873 impr; AR tint guide 70; PPF cost guide 32; `/en/b2b` 23; ceramic cost guide 16; PPF brands guide 15; PPF installation page 9 | `raw/gsc_3m/` |
| Google AI features report (90 days) | 179 clicks / 4.96k impressions; tint guides lead (EN 37 / 1,445, AR 30 / 588) | readings file |
| Indexing (6 Dec) | 129 indexed, 93 not; 63 "Discovered – currently not indexed" | readings file |
| Bing | 17 clicks / 263 impressions since 24 Sep; Copilot citations 63 over 3 months, none since 28 Nov | readings file |
| GA4, 12 Nov – 9 Dec vs previous 28 days | 1,274 vs 1,022 sessions, 104 vs 68 key events. Organic 359 sessions, 6.13% key-event rate; **AI Assistant 121 sessions, 14.05%: the best-converting channel**; Paid 324, 5.86%; Direct 426, 3.52% | `raw/ga4-channels_*.txt` |
| Visits from AI tools (90 days) | chatgpt.com 272 sessions, 30 key events (9.19%); copilot.com 1; none from Perplexity or Gemini | `raw/ga4-session-source_*.txt` |
| Real-user speed, mobile (CrUX 28 days) | Core Web Vitals passed on `/en` (LCP 2.4 s, CLS 0) and the PPF page (LCP 2.0 s, INP 96 ms, CLS 0). TTFB 1.0–1.1 s, above the 0.8 s line | `raw/pagespeed-crux-mobile_2026-12-10.txt` |
| Live crawl | 234 URLs, all 200; 0 broken links, chains, orphans, sitemap or hreflang problems; 1 title over 65 characters | `raw/crawl-summary_2026-12-10.txt` |
| AI crawlers | Googlebot, GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot and bingbot all fetch 200s in the Railway logs; Search Console "Search generative AI: Include" | `raw/railway-http-crawlers_2026-12-10.txt` |
| AI answer test (26 questions × 5 engines) | see §1a | `raw/ai-answer-test_2026-12-10.*` |

### 1a. AI answer test

26 customer questions (EN and AR: PPF, tint law, products, wholesale, ABK itself), one run each on 10 Dec,
01:08–02:53. Full answers, sources and accuracy notes: `raw/ai-answer-test_2026-12-10.csv` and `.md`. All counts
VERIFIED (read from the pages).

| Engine | Answers | Names ABK | Cites abktradingservice.com | Partly wrong about ABK |
|---|---|---|---|---|
| Google AI Mode (signed in, gl=qa) | 26 | 14 | 25 | 4 |
| ChatGPT (logged out) | 26 | 14 | 16 | 3 |
| Copilot (Bing Copilot Search, logged out; the Copilot app needs sign-in) | 26 | 19 | 24 | 4 |
| Gemini (signed in) | 26 | 11 | 10 | 1 |
| Perplexity | blocked: "Sign up and repeat your request" | – | – | – |

- **Strong:** product and wholesale questions. ABK is named in 30 of 36 such answers and usually listed first.
  Prices taken from the site's price lists (Autotriz kits, 20 L shampoos, VTEK PPF packages) were right every
  time. The one exception is Copilot's ceramic answer (below).
- **Stale wording still in circulation:** Copilot (Q2, Q9) gives "5–15 yr" for an ABK installation and Gemini
  "10–15". That is the guide wording corrected today (C3), so watch whether it changes on 22 Dec.
- **Weak:**
  - Tint-law questions: the tint guide is cited 7 times, but ABK is never named.
  - "Where to get PPF installed" (Q2 in English, Q9 in Arabic): only Copilot names ABK. Google AI Mode cites ABK
    pages but leaves ABK out of its installer list.
  - Gemini answered two installer questions from Google Maps cards that did not include ABK.
- **Wrong about ABK** (12 answers partly wrong, none fully wrong):
  - **8 answers say ABK installs tint or ceramic, or is a detailing shop.** Copilot also presented the ceramic
    guide's studio estimate as ABK's own packages. Fixed at the source (C9).
  - **5 answers say "exclusive distributor".** The site has said "authorised" since 16 Nov, so the wording comes
    from somewhere else (§6).
  - **ChatGPT gives PRO PLUS 12 years.** The site says 10, but the product photo shows a "12 YEARS e-WARRANTY"
    badge (§6).
  - **Invented details:** Google AI Mode added free delivery for studios and a mobile app. Copilot found no
    Google reviews; the other engines read 4.9 from 12.
- **Competitors cited most:** tcc.com.qa (36 answers), whitecrowncare.com (20), qarservice.com (8). Named most:
  XPEL (21), Trust Car Care (14), White Crown Care and Concours Automotive (11 each).
- **Side effects of the test:**
  - The 26 Gemini questions (27 chats, one retried) are now in the owner's Gemini history.
  - One Gemini source chip opened worldwidecarcare.com by accident; the tab was closed.
  - Nothing was connected to the Google account.

## 2. Findings, ranked by value

1. **The daily Search Console indexing routine had stopped on 5 Nov.** VERIFIED: the queue file's last tick is
   5 Nov, with 69 lines still open. The routine is registered only on the Claude account the owner used before,
   and this account's task list does not have it. 63 pages are still "Discovered – currently not indexed",
   including the Solar Armor APEX product page. Fixed: the routine is registered again (change C1).
2. **Wrong facts on the pages that rank and that AI answers cite.** VERIFIED against the site's own terms and
   vtekfilms.com.
   - The PPF cost guide and the matte guide said you pay "in full by bank transfer or cash once the slot is
     confirmed". The terms and the booking page allow online payment with 5% off, or payment at handover. The
     cost guide is the page Google shows most for "ppf qatar", and Google AI Mode cites it for PPF prices.
   - Two guides promised a "5–15 year" film warranty on an ABK installation. The films ABK installs carry
     5–10 years; ULTIMATE (15 years) is a special roll order only.
   - Solar Armor was sold with "up to 95%" and "98%" infrared rejection and "99.9% UV" in 7 places, including
     the tint guide (the most-cited page) and `llms-full.txt`. VTEK's own Solar Armor page lists APEX, VUE and
     CORE and publishes no heat-rejection figure; its only UV figure is 99%, for CORE.
   - Fixed in C2–C4.
3. **AI answers misdescribe what ABK does.** VERIFIED (§1a): 8 of 104 answers say ABK installs tint or ceramic,
   or is a detailing shop. Only `llms.txt` stated the real scope. The About page and the structured-data
   descriptions did not. Fixed in C9.
4. **ChatGPT is the AI tool that sends customers, and it converts best.** VERIFIED (GA4): 272 sessions in 90
   days at 9.19%, and AI Assistant converts at 14.05% in the last 28 days. Nothing was changed for it: it
   depends on Bing's index (IndexNow is already wired) and on the facts being right (C2–C4).
5. **No local listings beyond Google, and Google's is out of reach.** The Google Business Profile is owned by
   another account (UNKNOWN status). Bing Maps and Apple Maps show no ABK listing (LIKELY none exists).
   Google's May 2026 guide on AI features points local businesses to Business Profiles (ESTABLISHED). Copilot
   takes local facts from Bing Places. In the AI test, Gemini answered two installer questions from Maps
   cards without ABK, and Copilot found no reviews for ABK. This is an access blocker (§6).
6. **"ppf qatar" lands on the guides, not the installation page.** VERIFIED: the cost, installers and brands
   guides take 93 of 107 impressions at position about 7. The installation page shows twice, at position 1.5.
   Left alone: the guides answer the query and send readers to the quote builder through two calls to action
   each, and rewriting ranking pages to chase this risks what works. Watch it on 22 Dec.
7. **Server distance.** TTFB is 1.0–1.1 s for Qatar users. The app and database run in Railway's Amsterdam
   region with no CDN in front. Core Web Vitals pass, so nothing was changed; a CDN is the lever if the
   field data slips.
8. **Structured data: three optional fields missing.** Rich Results Test, VERIFIED. Two were added (C5). Two
   are left out on purpose: `postalCode` (Qatar has no postcodes) and return fees/method (the terms do not say).
9. **Smaller items.**
   - One Arabic product title was over the length limit; fixed in C6.
   - Twelve 404s in the logs come from a tool requesting Google Ads export rows as URLs (for example
     `/en/b2c/ppf-installation,Sitelink,Ad`). The real URLs work: left alone.
   - The 176 external links in Search Console are ad-card links from the owner's own car sites, now gone from
     the pages sampled. LIKELY historical. There are no independent editorial links.
10. **Checked and fine.**
   - New tint Executive Regulation: not published (search 10 Dec), so the tint guide stays as written on 30 Nov.
   - `http://` and `www` redirect to `https://` apex.
   - Robots.txt is valid.
   - All AI crawlers are allowed.
   - Main content is in the server HTML.
   - Titles and descriptions on the key pages match their queries.

## 3. Coverage

| Area | Changed | Checked, left alone | Could not check |
|---|---|---|---|
| Technical | indexing routine (C1); JSON-LD fields (C5); one AR title (C6); sitemap resubmitted; IndexNow | status codes, redirects, canonicals, hreflang, robots, sitemap, H1, titles, descriptions, alt text, thin pages, page weight (38 listing pages over 600 KB raw, about 75 KB gzipped), CWV/TTFB, region, AI crawler access, http/www redirects | local production build (PC's job queue was full; Railway's build is the gate) |
| Content | payment terms (C2); warranty range (C3); Solar Armor figures (C4) | "ppf qatar" split, "ceramic coating qatar" (product pages vs a service query), tint guide wording (rewritten 30 Nov, under review) | whether the ICONIC film is a VTEK product (§6) |
| Authority / AI | `llms-full.txt` regenerated (C7); service scope on About and in structured data (C9) | Google AI features report, AI controls, Bing AI performance, links report, AI answer test Perplexity (asks to sign up; not run); the Copilot app (sign-in wall, so Bing Copilot Search was used) |
| Local / multilingual | AR copy fixed alongside EN | EN/AR parity of the changed pages; NAP on site matches structured data | Google Business Profile, Bing Places, Apple Business Connect |
| Measurement | review task (C8) | GA4 channels and sources; enhanced conversions and `ppf_booking_attempt` (shipped earlier today, see the Ads audit) | revenue figures (GBP currency, £3.13) are not real sales value |

## 4. Change log

Site changes are in commits `fc272bf` (C2–C7) and `e14faa5` (C9). Undo either one with `git revert <commit>`.

| # | Problem → evidence | Before | After | Measure / review / rule |
|---|---|---|---|---|
| C1 | Indexing routine stalled → queue last ticked 5 Nov, task absent from this account | 23 done, 69 open | `abk-gsc-indexing-queue-b`, daily 15:14, same instructions; 10 Dec pages added (6 EN requested today, 6 AR queued) | Queue count and "Discovered – not indexed" on 22 Dec. Keep while it advances; turn off when the queue is empty |
| C2 | Stale payment terms → terms §4, `PpfInstall.payBody` | "Payment is in full by bank transfer or cash" (cost and matte guides, EN+AR) | Online with 5% off or at handover by transfer, Fawran or cash; text built from `PPF_ONLINE_DISCOUNT_PERCENT` | Accuracy fix: kept unless the terms change. AI answers re-read on 22 Dec |
| C3 | Overstated warranty → `FILMS` warranty years | "5–15 year" for installed jobs (3 places) | 5–10, computed from the quote builder's films | Accuracy fix: kept |
| C4 | Unpublished figures → vtekfilms.com/solar-armor, read 10 Dec | 95% / 98% IR, 99.9% UV (tint guide, heat guide, film category, VTEK brand page, APEX product, `llms-full.txt`) | VTEK's own description; the tint guide tells readers what VTEK does and does not publish | Accuracy fix: kept unless VTEK publishes figures. If the owner gets a VTEK spec sheet, put its numbers back with the source |
| C5 | Rich Results optional fields | Organization without `image`; return policy without `refundType` | Both added; local-business warning gone in the retest | Keep |
| C6 | Title over limit | AR GrünesAuto pad name, 75 characters | 61 characters | Keep |
| C7 | AI-facing files out of date | `llms-full.txt` with the old figures | Regenerated (`npm run llms:sync`) | Keep |
| C9 | AI answers call ABK a tint, ceramic or detailing installer (8 of 104, §1a) | Scope stated only in `llms.txt` | About page (EN+AR): one paragraph saying the one installed service is VTEK PPF at a partner centre, and that tint and ceramic are sold as products. Same sentence in the Organization and store descriptions | Count these errors in the 22 Dec and 11 Jan AI test re-runs. Keep it either way, since it is accurate. Making facts plain on the page is ESTABLISHED; whether AI answers pick it up is EXPERIMENTAL |
| C8 | Review needed | 22 Dec re-check registered only on the old account | `abk-seo-recheck-2026-12-22-b`: the original re-check plus the changed pages, the "ppf qatar" split, the queue and a re-run of the AI answer test | Runs 22 Dec, 09:30 |

The changed guides carry `updated: 2026-12-10`. Live check after the deploy: no old figure or payment line left
on the 9 changed pages; a full re-crawl is clean, with 0 titles over 65 characters
(`raw/crawl-after-deploy-summary_2026-12-10.txt`). Google indexing requested for the 6 EN pages, IndexNow sent
17 URLs (EN+AR), sitemap resubmitted. C9 was checked the same way after its deploy: the new paragraph is live on /en/about and /ar/about,
and every JSON-LD block parses on 4 sampled pages with the new description. IndexNow was sent for both About
pages, and both are queued for the daily indexing routine.

## 5. Waiting on data

| Review | What | Decision rule |
|---|---|---|
| 14 Dec | Google Ads guardrail (already scheduled, `abk-ads-review-2026-12-14-b`) | as registered |
| 22 Dec | `abk-seo-recheck-2026-12-22-b`: tint guide after the law took effect (19 Dec), changed pages, indexing queue, Copilot citations, **AI answer test re-run** | Report only; no claim of improvement unless the numbers show it |
| 11 Jan | Google Ads decision (`abk-ads-decision-2027-01-11-b`) | as registered; re-run the AI answer test there too |

## 6. Access blockers (all other work is done)

1. **Google Business Profile.** It is owned by another Google account. Add the Google account that runs Search Console and Google Ads as an
   owner or manager (Business Profile → ⋮ → Business Profile settings → Managers), or tell me which account
   owns it.
2. **Bing Places and Apple Business Connect.** Neither has an ABK listing. Each needs the owner to sign in
   (Microsoft account at bingplaces.com; Apple ID at businessconnect.apple.com) and verify the business. Bing
   can import from Google once item 1 is done.
3. **Owner facts.**
   - Where does "exclusive distributor" still come from? Five AI answers repeat it, and the site has not said it
     since 16 Nov. Check the Business Profile description, the Instagram, Facebook and TikTok bios, and any
     directory listings, and change them to "authorised distributor" unless an exclusivity agreement exists.
   - PRO PLUS warranty: 10 or 12 years? The site says 10, but the product photo shows a "12 YEARS e-WARRANTY"
     badge, and ChatGPT now answers 12. Send VTEK's warranty document for PRO PLUS. Until then, the photo and
     the text disagree.
   - Is Solar Armor ICONIC a real VTEK film? It is not on vtekfilms.com and not in VTEK's warranty chart,
     while its product page promises a 10-year e-warranty.
   - Send a VTEK spec sheet if you want heat-rejection numbers back on the site.
   - The open questions from 30 Nov still stand: PRO PLUS 10 vs 12 years, "exclusive" on the home page, and
     real job photos.

## 7. Next 3 actions

1. Give the Search Console and Ads account access to the Google Business Profile (§6.1). It is the biggest local and AI lever
   still untouched.
2. Let the indexing routine run, and read the queue on 22 Dec. If "Discovered – not indexed" does not fall,
   look at internal links to the stuck product pages next.
3. On 22 Dec, compare the new AI answer test with today's: ABK named in 58 of 104 answers, 12 partly wrong (8
   about services). Fix any new wrong ABK fact at the page it comes from.
