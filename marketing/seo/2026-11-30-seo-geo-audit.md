# SEO / GEO audit — 30 November 2026

Follow-up to `2026-11-16-seo-geo-audit.md`, and the first pass since production moved from Vercel to
Railway (19–20 Nov). Sources: Search Console (Domain property `sc-domain:abktradingservice.com`),
Bing Webmaster Tools, a live crawl of all 190 sitemap URLs on Railway, and Google AI Mode answers
checked from Qatar settings. The repository is public: no costs or margins here.

## 1. Where search stands (data, not changes)

**Google, 90 days to 28 Nov:** 633 clicks, 13.4k impressions, CTR 4.7%, average position 6.5.
Qatar is 530 clicks (84%) and 9,886 impressions. Weekly impressions rose from 1,006 (week to
31 Oct) to 1,290, 1,802, 1,988 and 2,325 (week to 28 Nov); clicks from 54 to 93. Nothing dropped
after the move to Railway.

- Named queries account for 152 of the 633 clicks: brand 113, non-brand 39 across 657 queries.
  The rest is long-tail Google does not show.
- Biggest pages: `/en` 209 clicks / 2,759 impressions; tint guide EN 91 / 3,515 (position 6.1);
  tint guide AR 52 / 1,067; PPF cost guide 28 / 784; ceramic cost guide 15 / 689; PPF installation
  page 7 / 332. `http://abktradingservice.com/` (49 / 808) is history: URL Inspection shows it as a
  redirect with Google's canonical on `/en` since 16 Nov.
- Non-brand openings: "car window tinting rules in qatar" (127 impressions, position 16),
  "ppf qatar" (90, 7.0; Google shows the guides, rarely the PPF page), "ceramic coating qatar"
  (60, 9.5), "xpel qatar" (40, 7.2). Wholesale/supplier queries total only 96 impressions in 90 days.

**Generative AI features (Search Console beta report):** 4,060 impressions in 90 days, rising
from 210 a week in early October to 1,002 in the week to 28 Nov (43% of web impressions that week).
Top pages: tint guide EN 1,189, `/en` 541, tint guide AR 407, PPF cost 372, ceramic cost 316.

**Bing:** 16 clicks / 228 impressions since 24 Sep (Bing is small in Qatar). 225 URLs indexed,
0 errors; sitemap read 27 Nov (190 URLs); IndexNow 872 URLs submitted. **Copilot cited the site 63
times in 3 months:** ceramic cost 20, tint guide 17, PPF cost 9, ABK brand page 3, About 3, matte
PPF 3, PPF vs ceramic 2.

**Indexing (Google, 26 Nov):** 123 indexed. Not indexed: 70 "Discovered – currently not indexed"
(61 product pages, 38 of them Arabic, plus 6 Arabic hubs/guides, About/Contact AR and both Terms),
16 redirects and 6 alternate canonicals (expected), 3 not found (the retired Sitrett MX5 page and
two legacy `opengraph-image` URLs), 2 old `www` privacy URLs from August, 1 old filter URL.
Product snippets 10 valid / 0 invalid; merchant listings 7 valid (warnings only).
Core Web Vitals: not enough Chrome field data on either device.

**Crawl (Google, 90 days):** 5.92k requests, 228 ms average response, host status "no problems".
The `?_rsc=` crawl waste found on 3 Nov is gone: recent "other file type" requests are fonts.

**Authority:** Search Console lists 176 external links from **three domains, all sponsored footer
links on the owner's own sites**. Bing's only recommendation is the same: too few inbound links
from quality domains. This, not code, is the ceiling.

**GA4 (`abk`, 554936266), 1 Sep – 29 Nov, by session primary channel group:**

| Channel | Sessions | Engagement rate | Key events | Key event rate |
|---|---|---|---|---|
| Direct | 870 | 30.8% | 28 | 2.07% |
| Organic Search | 764 | 68.9% | 51 | 4.71% |
| Paid Search | 710 | 51.7% | 30 | 3.66% |
| **AI Assistant** | **222** | 66.2% | **24** | **8.56%** |
| Organic Social | 71 | 73.2% | 1 | 1.41% |
| Other (unassigned, referral, cross-network) | 86 | — | 5 | — |
| **Total** | **2,719** | 50.9% | **139** | 3.75% |

- AI Assistant traffic is almost entirely ChatGPT (`chatgpt.com`: 221 sessions, 24 key events);
  Perplexity, Gemini and Copilot are not in the top ten sources.
- Key events by channel: WhatsApp enquiries organic 28, paid 22, AI 15, direct 10; checkouts
  organic 9, direct 6, AI 3; PPF booking requests paid 4, organic 2, AI 1.
- Last 28 days vs the 28 before: AI Assistant sessions +29% (110 vs 85, key event rate 10%);
  organic sessions flat in GA4 (351 vs 354) while Search Console clicks rose, so GA4 under-counts
  search (consent, blockers, the tag loading after the page settles); paid +16%; direct sessions
  flat but engaged direct sessions −56%.
- Already in place, no change needed: the four event-scoped custom dimensions (`traffic_channel`,
  `ai_platform`, `search_engine`, `landing_page`, registered 16 Nov) and GA4's default channel group,
  which now has its own **AI Assistant** channel, so no custom channel group is needed.
- Reporting currency is GBP (revenue shows as £) while the site sends QAR; setting the property
  currency to QAR would make value reports readable. Not changed (account setting).

## 2. Live technical check (Railway, 30 Nov)

All 190 sitemap URLs: 200, self-canonical, one H1, valid JSON-LD (0 parse errors), five hreflang
links matching the sitemap alternates (en, en-QA, ar, ar-QA, x-default), correct `lang`/`dir`,
no image without `alt`, no duplicate titles or descriptions. TTFB p50 113 ms (from a US edge).
Redirects: http → https 301, www → apex 308, `/` → `/en` 308 (Arabic browsers 307 → `/ar`),
trailing slash 308; unknown URLs 404 with `noindex`. robots.txt admits every named search and AI
crawler, and each of them gets a 200. `llms.txt` is served as text/plain.

Found and fixed (section 3): `/favicon.ico` returned 404; 20 meta descriptions were longer than
158 characters and were cut with "…". Noted, not changed: public images are sent with
`max-age=0`; the product listing HTML is about 0.9–1.0 MB raw (76–89 KB compressed); Railway
serves gzip, not Brotli.

## 3. Changes in this pass

1. **Tint guide (EN + AR), the site's biggest page in Google, AI Mode and Copilot.** Qatar's new
   Traffic Law, **Law No. 19 of 2026**, was published in the Official Gazette (Issue 22) on
   18 Nov and takes effect on **19 Dec 2026** (Ministry of Interior), repealing Decree-Law 19 of
   2007. The guide still cited only the 2007 law, while Google AI Mode was already quoting the new
   Article 76 and the QR 2,000 settlement from an MOI post. Read in the Gazette text:
   - Article 76(2): no means may be used to conceal vehicle glass without a written permit from the
     licensing authority, under the Executive Regulation's conditions and fee.
   - Article 99(16): the Director General of Traffic may hold the vehicle for up to 90 days.
   - Article 111: up to one year in prison, a fine of up to QR 10,000, or either.
   - Issuing law Art. 2 (old permits valid until expiry), Art. 3 (current regulations stay in force
     until a new Executive Regulation, so the 2010 rear-side-doors rule still applies), Art. 4 (repeal).
   - Settlement amount QR 2,000: Ministry of Interior, reported by The Peninsula on 23 Nov.
   The guide now opens with the new law and an old-vs-new table; the regulation, permit and penalty
   sections and four FAQs were rewritten (one new); the Gazette, The Peninsula and Gulf Times were
   added as sources and the 2007 law is labelled as repealed from 19 Dec. The Arabic SEO title no
   longer promises "permitted percentages" (none is published). The site-wide tint FAQ mentions the
   new law too.
2. **20 meta descriptions rewritten to 158 characters or fewer** (14 guides EN/AR, 4 categories,
   2 brands) so they no longer end in "…". The PPF and matte guides still build their prices from
   the pricing data.
3. **`/favicon.ico`** now exists (16/32/48 px from the app icon).
4. **Sitrett MX5 product page** (retired 3 Sep, still searched and crawled, 404) now 308-redirects
   in one hop to the cleaners category, like the retired Sitrett brand page.
5. **Privacy policy**: the hosting provider for server logs and order records is Railway, not
   Vercel (three mentions, EN and AR).
6. `llms.txt` / `llms-full.txt` regenerated from the data.

## 4. Established practice vs experimental GEO

Established (Google Search Central, Bing guidelines): crawlable, canonical, hreflang'd pages;
accurate content that answers the query, with primary sources; freshness on time-sensitive topics
(a law that changes on a known date); consistent entity data and structured data; real links and
reviews. Experimental: `llms.txt` (no major engine says it uses it; Google says AI features need
nothing special), and any AI-only formatting. This pass spent its effort on the established side;
the tint update is also the clearest GEO lever, because AI answers already cite that page.

## 5. Access blockers

- **GA4:** resolved the same day. The first link supplied opened a different business's property;
  the owner then shared ABK's property link, and the GA4 figures in section 1 come from it.
- **Google Business Profile:** still owned by another Google account (unchanged since October).

## 6. Verification

- Gates before shipping: `tsc --noEmit` clean, ESLint clean, `next build` 346/346 static pages,
  `npm run seo:verify` PASS with 0 failures (190 pages, 848 JSON-LD blocks, llms files in sync).
- Live on Railway (commit 5c4bf98), checked from outside: both tint guides serve the new-law
  content, titles and descriptions; `/favicon.ico` 200 `image/x-icon` and linked from every page;
  all four Sitrett MX5 URL forms 308 to the cleaners category; privacy pages (EN/AR) name Railway;
  `llms.txt` carries the new descriptions.
- Re-crawl of all 190 sitemap URLs after deploy: 190 × 200, 0 canonical mismatches, 0 H1 issues,
  0 JSON-LD errors, five hreflang links each, **0 descriptions ending in "…" (was 20)**, longest
  158 characters, no duplicates. Sitemap `lastmod` for both tint guides is 2026-11-30.
- IndexNow: 27 changed URLs accepted (HTTP 200).
- Search Console: indexing requested and accepted ("added to a priority crawl queue") for both tint
  guides and four Arabic pages stuck in "Discovered": `/ar/about`, `/ar/contact`,
  `/ar/b2c/blog/ppf-vs-ceramic-coating-qatar`, `/ar/b2c/blog/how-to-protect-car-from-qatar-heat`.
- Not yet verifiable: Google's re-crawl and any change in rankings, CTR or AI answers. A one-time
  read-only check (`abk-seo-recheck-2026-12-22`, 22 Dec, after the law takes effect) will compare
  against section 1 and write `2026-12-22-recheck.md` here.

## 7. Next actions, by impact

1. **Owner: Google Business Profile access and reviews.** Local-pack results decide "PPF near me"
   and "best PPF in Qatar"; ABK's profile (4.9★, 11 reviews) is outside the owner's account.
2. **Authority:** links or listings from VTEK and the other brands ABK distributes, Qatar
   directories and press. Today every external link comes from the owner's own sites.
3. **When the Executive Regulation for Law 19 of 2026 is published:** update the tint guide's
   "which windows" table the same day. Re-read Search Console and AI answers for the guide after
   19 Dec, when searches about the new law should peak.

## 8. Same-day follow-up: full checklist, competitors, AI citations, funnel

Run against a 6-phase SEO/GEO/CRO checklist. Commit d0fd3fe; live checks after deploy.

**Already in place (verified live, no change needed):** robots.txt names every search and AI
agent on the list (Googlebot, Bingbot, Applebot, DuckDuckBot, GPTBot, OAI-SearchBot, ChatGPT-User,
Google-Extended, PerplexityBot, Perplexity-User, ClaudeBot, Claude-SearchBot, Claude-User,
Applebot-Extended, meta-externalagent and more) and declares the sitemap. `Host:` stays out on
purpose: it is not part of the robots standard, Google ignores it and Yandex retired it. Sitemap:
190 URLs, all 200 and self-canonical, `lastmod` from the data files, image entries, five hreflang
alternates each. Every page: absolute canonical, hreflang, `max-image-preview:large` robots, Open
Graph 1200×630 and `summary_large_image` cards, `geo.region`/`geo.placename`/`geo.position`/`ICBM`.
Filters (`?category=`, `?brand=`, `?film=`) canonicalise to static, prerendered hubs. Prices
appear in titles, descriptions and above the fold, all from `src/data/ppfInstall.ts`. All 10 guides
have visible FAQs with `FAQPage` JSON-LD and a mid-article call to action. Entity graph with shared
`@id`s: Organization, WebSite, `AutoPartsStore` (the closest schema type to the profile's *Car
accessories store*) with `geo`, `hasMap`, opening hours, `areaServed`, `knowsAbout` and a
multi-part `hasOfferCatalog`; Service, Product, CollectionPage, ItemList, BreadcrumbList.
Live HTML: **226 Offer prices on 102 pages, every one also visible on the page** (three Arabic
masking-tape prices only differ in numeral formatting), **264 FAQ questions**, 0 JSON-LD parse
errors. `llms.txt` / `llms-full.txt` are generated from the data. IndexNow key and
`npm run indexnow` exist and returned 200 for this pass's 27 URLs.

**Competitors and AI citations (30 Nov, Qatar settings):** ABK is the #1 web result for
"ppf price qatar", "best ppf in qatar", "ppf installation doha", "car care products qatar" and the
Arabic PPF-price and tinting searches, and #4 for "ceramic coating qatar"; it is absent for
"ppf near me". The map pack and Google AI Mode's "best place to get PPF installed in Doha" answer
list only installers with strong profiles: Concours Automotive (5.0★, 343 reviews), Marakkar Car
Care (4.9★, 574) and Titanium VIP (4.9★, 241). AI Mode names ABK first for "where to buy car care
products and ceramic coating kits in Doha", using its Maps card (4.9★, 12 reviews). Bing shows no
local card for ABK. Details and fixes: `PPF-LOCAL-AUTHORITY-AND-OUTREACH.md` section 2.
**Root cause:** not on-site. Pricing is visible, no pages are trapped behind parameters, the schema
is complete, claims are sourced and comparison tables exist. The gap is the local entity: a
profile ABK does not control, a store category that does not match installation searches, and 12
reviews against 240–570.

**Funnel (GA4, 90 days):** 124 `ppf_quote_start` → 36 `ppf_quote_complete` → 9
`ppf_booking_request` and 9 `ppf_whatsapp_handoff`; 29 `begin_checkout`, 8 `add_payment_info`,
1 `purchase`; 59 `ai_referral_visit` since 16 Nov. Quote starts could not be read by intent:
sheets auto-opened by `#quote` links (ad sitelinks, product pages), the car finder and the phone
sticky bar were all labelled `hero_launcher`. **Fixed** (d0fd3fe): each entry point now has its
own `entry_point` value. Live headless check: a `#quote` link reports `deep_link`, the hero button
`hero_primary_cta`. GA4 now also has **PPF Quote Entry Point, PPF Coverage, PPF Film and PPF
Vehicle Size** registered as event dimensions (eight custom dimensions in all).

**Open claim for the owner:** the Solar Armor ICONIC product page says "98% infrared heat
rejection" and "15-year e-warranty"; other pages say Solar Armor rejects "up to 95%". VTEK's Solar
Armor page lists only APEX and VUE and publishes no percentages or warranty years. Send the VTEK
spec sheet for ICONIC, or the figures should be softened to what VTEK publishes.

**Not done, and why:** programmatic car-model or per-package pages (Qatar search demand for them
is near zero, Oct 2026 research); IndexNow on every deploy (the script covers content releases);
Google Business Profile and Bing Places (owner access needed); GA4 reporting currency (account
setting, owner's call).
