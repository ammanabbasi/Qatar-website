# VORQN LABS on ABK, 10 Dec 2026

Owner decision (10 Dec): ABK's site names VORQN LABS and links to vorqnlabs.com. ABK is an
appointed Qatar distributor of VORQN; Google and the AI engines could not find vorqnlabs.com
(no site linked to it, and Google corrected "vorqn labs" to "brown labs"). The VORQN side of the
work is logged in the vorqn-labs repo, `docs/06-search-growth.md`.

Labels: **VERIFIED** (read from the source), **LIKELY**, **UNKNOWN**. No gains are claimed: a
change counts as working only when the review data shows it.

## What changed

| Change | Where |
|---|---|
| New brand hub `/en` and `/ar` `/b2c/brands/vorqn`: the range, warranty terms, 4 FAQs, "Official site: vorqnlabs.com" (a plain followed link), Brand `url` in the CollectionPage JSON-LD | `src/data/categoriesAndBrands.ts`, brand page template |
| Six quote-only products (ARMOR, ARMOR X, MATTE, COLOR, NANO, NANO X), each linking to its vorqnlabs.com page; images copied from vorqnlabs.com; share cards rendered | `src/data/products.ts`, `public/products/vorqn/`, `public/og/products/vorqn-*.jpg` |
| About: one sentence naming VORQN, linking to the hub and to vorqnlabs.com | `messages/*.json` `About.paragraph4` |
| Footer brand link, `knowsAbout` entry, llms.txt / llms-full.txt (hub, products, official URLs) | Footer, `src/lib/jsonld.ts`, `scripts/generate-llms.mjs` |
| Brand `origin` is now optional (VORQN publishes no manufacturing origin, so its hub prints no Origin line); products can carry `officialUrl` and a `packaging` line (the film default "1.52m × 15m" is wrong for NANO's 30 m rolls) | types and templates |
| Sitemap lastmod 2026-12-10 for the VORQN hub, the film category and About | `src/app/sitemap.ts` |

Wording rules carried over from vorqnlabs.com: every fact is one it publishes; "an appointed
distributor" / "موزّع معتمد", never exclusive and never "وكيل"; no origin, no "manufacturer";
COLOR has no published warranty term, so none is given. VORQN is not added to the "best PPF
brands" guide: a distributor ranking its own brand there would read as self-promotion.

## Checks

- Before release: tsc, eslint (changed files), `test:payments` 78/78, `next build` 372 pages,
  `seo:verify` PASS (204 pages, 908 JSON-LD blocks, 0 failures); hub and product pages viewed in
  EN and AR, desktop and mobile, no overflow.
- Live (commit aa93c43, Railway deployment a46d6af4; rollback target 30111aed): 16 new URLs
  return 200, links to vorqnlabs.com have no `nofollow`, sitemap lists the 14 VORQN URLs. Google
  Rich Results Test on the hub: crawled, 4 valid items. IndexNow: HTTP 200 for the 12 product
  URLs, both hubs, the film category, About and the llms files.
- Search Console, 11 Dec (after the coming-soon release, commit bba52c6): sitemap resubmitted,
  Google now lists 204 discovered pages (190 on 10 Dec). Indexing requested for
  `/en/b2c/brands/vorqn` (was "URL is unknown to Google"), `/ar/b2c/brands/vorqn` (was
  "Discovered – currently not indexed") and `/en/about` (indexed; recrawl for the new sentence).
  IndexNow: HTTP 200 for the 18 pages dated 11 Dec and both llms files.

## 11 Dec: coming soon, fitted at a partner centre

Owner, 11 Dec: ABK stocks and fits VORQN films; the fitting is done at a partner centre in Doha,
and for now everything VORQN on this site is shown as coming soon.
Owner, 11 Dec: ABK's VTEK distribution agreement allows a second film brand, so listing VORQN
next to VTEK conflicts with no agreement.

- Products gain a `comingSoon` flag. On a flagged product page the price header reads "Coming
  soon" ("Not in stock yet. Ask about it on WhatsApp."), the "In Stock at Mesaimeer Showroom" line
  and the quantity stepper are hidden, and the WhatsApp inquiry stays. Cards and tiles say
  "Coming soon" in place of "Price on request". llms files list the six as coming soon.
- The six VORQN descriptions, the hub (eyebrow, meta description, subtitle, guide, a new FAQ
  "When can I buy VORQN film or have it fitted at ABK?", the pricing FAQ) and the About sentence
  say coming soon, with fitting at a partner centre in Doha.
- Unchanged on purpose: About and the business markup still say ABK does not install window tint
  and that nothing is fitted at the Mesaimeer address. Both stay true while VORQN is coming soon;
  change them when VORQN fitting starts, and remove the `comingSoon` flags then.

## 31 Dec: ARMOR and ARMOR X on sale and fitted, recommended first

Owner, 31 Dec: both films are in stock and the partner centre in Doha is approved to fit them. They lose the
`comingSoon` flag and lead the installation page, the quote tool, the price table, the home page and the guides;
VTEK stays as the alternative. Regular prices follow VTEK's (ARMOR = PRO, ARMOR X = PRO PLUS), 20% off for bookings
made by 28 February 2027. MATTE, COLOR, NANO and NANO X stay "coming soon", and the UAE page is unchanged. The two
rows in the table above that no longer hold: "six quote-only products" (two now have installed prices) and "every
VORQN film is coming soon" (four still are). Evidence for each claim: `PPF-CLAIMS-EVIDENCE.md`.

## 2 Jan 2027: one price with no offer, and VTEK PPF out of stock in Qatar

Owner, 1 Jan 2027: the 20% launch discount is removed. The prices customers were paying stay, as VORQN's normal
prices, and nothing on the site, in the search data, the llms files, the emails or the WhatsApp messages calls them a
discount, a saving, a launch price or gives an end date. The sentence above about regular prices and 20% off no longer
holds. VTEK PPF is temporarily out of stock in Qatar: its films stay on the site marked as such, with no Qatar price
and no booking, and the booking route refuses them. `OUT_OF_STOCK_BRANDS` in `src/data/ppfInstall.ts` holds the
switch: empty it when the film is back. The UAE page keeps selling VTEK from its own supply. VTEK window tint and
tools are not affected.

## Note for anyone checking the live site from this PC

`C:\Windows\System32\drivers\etc\hosts` maps abktradingservice.com and www to `64.29.17.65`, an
old Vercel address, so this PC is shown a stale Vercel copy (3 weeks old on 10 Dec). Public DNS
points to Railway. Use `curl --resolve abktradingservice.com:443:153.52.255.97 …`, or remove the
line, and run `npm run indexnow -- --local …` so the script reads the built sitemap.

## Review

- **7 January 2027:** vorqnlabs.com Search Console → Links: does abktradingservice.com appear as a
  linking site? Both VORQN hubs indexed in ABK's Search Console? Re-run the brand searches
  ("vorqn labs", "vorqn ppf qatar") and the AI answer test for VORQN.
- **4 February 2027:** the same, plus whether any VORQN query sends clicks to either site.
