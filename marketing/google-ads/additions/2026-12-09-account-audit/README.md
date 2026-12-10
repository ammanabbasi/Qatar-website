# ABK Google Ads: full audit, 9–10 Dec 2026

Account **502-538-6770 "ABK Trading and Service"** (ocid 8278673443), USD, account time GMT+3, signed in as ceo.abktrading@gmail.com. Confirmed from the page title and campaign list before any change. Work done 9 Dec local / 10 Dec account time.

Budget cap used: the current total of **$6.18/day (≈ $188/month)**. The owner gave no budget figure, and no change here raises it.

A **result** means a qualified lead: a PPF booking, a cart order or a dealer application. WhatsApp and phone taps are counted but are not leads on their own.

Labels: **VERIFIED** means read from the source (Ads export, database, production code or bundle). **LIKELY** means inferred from verified data. **UNKNOWN** means it could not be checked.

All raw exports are in [`raw/`](raw/). Nothing below was transcribed from screenshots.

This audit follows the 30 Nov optimisation in [`../2026-11-30-account-optimisation/README.md`](../2026-11-30-account-optimisation/README.md). Its reviews on 14 Dec and 11 Jan are still pending. This pass was kept to changes that do not disturb those comparisons.

**Update, 10 Dec, after the owner's reply.** The owner wrote "just worry about getting us more qualified leads" and "yes do whatever will get us the most customers". Three changes followed (section 4, changes 3–5): enhanced conversions turned on, every PPF booking attempt recorded, and $1/day moved from Campaign #1 to the two PPF campaigns. The budget move overrides this audit's first decision to leave budgets alone until 11 Jan (finding 1).

## 1. Where things stood

### Spend history (VERIFIED, `raw/campaigns_by-month_all-time.csv`)

| Month | Spend | Conversions (all actions) |
|---|---|---|
| Sep 2026 | $53.63 | 0 |
| Oct 2026 | $205.00 | 13 |
| Nov 2026 | $179.20 | 22 |
| 1–10 Dec 2026 | $59.13 | 7 |

Spend started in August 2026, so there is **no same-period-last-year comparison**.

### 1 Sep – 9 Dec 2026, by campaign (VERIFIED, `raw/campaigns_by-conv-action_2026-09-01_2026-12-09.csv`)

| Campaign | Budget/day | Spend | Clicks | WhatsApp | Phone | PPF booking | Cart order | Qualified | Spend per qualified |
|---|---|---|---|---|---|---|---|---|---|
| Campaign #1 (broad, homepage) | $3.18 | $324.24 | 923 | 24 | 0 | 1 | 1 | 2 | ≈ $162 |
| ABK \| Search \| EN \| PPF Installation | $2.00 | ≈ $127.0 | 120 | 8 | 0 | 2 | 0 | 2 | ≈ $64 |
| ABK \| Search \| AR \| PPF Installation | $1.00 | $44.57 | 42 | 4 | 1 | 1 | 0 | 1 | ≈ $45 |
| **Account** | **$6.18** | **$495.82** | **1,085** | **36** | **1** | **4** | **1** | **5** | **≈ $99** |

Dealer applications were 0 in this period, and that action has never recorded data.

The "qualified" figures are what Ads reports. Whether any of them became a paid job is **UNKNOWN**; see section 2.

### Before and after the 30 Nov changes (VERIFIED, `raw/campaigns_by-week_2026-09-01_2026-12-09.csv`)

The "before" window is the weeks of 26 Oct – 23 Nov, which covers 26 Oct – 29 Nov (35 days). The "after" window is the weeks of 30 Nov and 7 Dec, which covers 30 Nov – 9 Dec (10 days).

| Campaign | Before: spend/day | After: spend/day | Before: CPC | After: CPC | Before: conv/click | After: conv/click |
|---|---|---|---|---|---|---|
| Campaign #1 | $4.34 | $3.26 | $0.47 | $0.42 | 4.9% (16/326) | 3.8% (3/78) |
| EN PPF | $1.05 | $2.05 | $0.86 | $0.82 | 7.0% (3/43) | 4.0% (1/25) |
| AR PPF | $0.72 | $1.09 | $1.05 | $1.21 | 12.5% (3/24) | 33% (3/9) |

After the change the account spent **$64.02** for 112 clicks and 7 conversions. All 7 were WhatsApp taps, so there were **0 qualified leads**.

At the historical rate of about $99 per qualified lead, 10 days and $64 would be expected to produce about 0.65 of one. The zero therefore says nothing yet (LIKELY).

Account search impression share for 30 Nov – 8 Dec was 14.6%:
- 62.3% was lost to rank;
- 23.2% was lost to budget.

EN spent its full $2.00 budget. In the week of 7 Dec it lost 43% of impression share to budget, and its loss to rank fell to 11.7%.

Pacing over the after-window was about $43.50 a week, within the cap (VERIFIED).

### Splits (VERIFIED unless marked)

- **Brand vs non-brand:** "abk trading" queries in Campaign #1 had 28 clicks, $8.51 and 3 conversions over 100 days. The rest is non-brand. No brand campaign exists.
- **New vs remarketing:** there is no remarketing campaign. All 3 campaigns are Search prospecting. A user-level new/returning split was not read (UNKNOWN).
- **Country:** matched locations were 100% Qatar (`raw/auction-insights_and_placements_…txt`). The physical vs interest split is not available for this account.
- **Device:** phones were $459.75 of $495.82, or 93% (`raw/devices_2026-09-01_2026-12-09.txt`).
- **Network:** $35.56 went to Display placements earlier in the period (for example ikman.lk and a VPN app). There were none from 30 Nov. All 3 campaigns are now Google Search only.
- **Day × hour:** the data is too thin to act on.

## 2. Measurement: click → landing → result → sale

| Step | Status | Evidence |
|---|---|---|
| Google tag on production | VERIFIED | The production JS for `/en/b2c/ppf-installation` contains `AW-18200382552` and all 5 conversion labels (WhatsApp, phone, PPF booking, cart order, dealer). Checked 9 Dec against `src/lib/ads-conversions.ts`. |
| Landing pages | VERIFIED | All 36 ad and sitelink URLs return 200 from Railway in 1.8–3.9 s from this PC. PPF pages weigh 500–570 KB. Mobile speed is UNKNOWN because the PageSpeed API quota was spent. |
| PPF booking API | VERIFIED alive | A `POST /api/ppf-booking` with no form timing returned 200 in 0.88 s. That is the anti-bot branch (`route.ts:78-79`), so nothing was saved and no email was sent. The real save path was last verified end-to-end on 30 Nov (8/8 checks, 30 Nov record). |
| PPF booking conversion action | VERIFIED: no fault found | Ads shows "Misconfigured", which here means no tag ping in 7 days. The last ping was 20 Nov 03:00 and the last conversion 11 Nov 07:00. The label has been unchanged since 17 Oct and has recorded 4 conversions. The status reflects no bookings, not a broken tag. |
| Dealer application action | LIKELY fine, unproven | It has never received a ping. It fires only when `DealerApplicationForm` is submitted, GA4 shows no `dealer_enquiry` events, and no campaign targets dealers. Whether the label matches is UNKNOWN until a real submission happens. |
| Bookings stored | VERIFIED | The Railway Postgres table `abk_orders`, live since 19–20 Nov, holds 5 rows, all shop orders: 20 Nov paid QAR 15; 21 Nov failed QAR 55; 28 Nov three awaiting payment at QAR 75 from one paid click. There are **0 PPF bookings since 20 Nov from any channel.** Railway HTTP logs for 5–9 Dec show 0 requests to `/api/ppf-booking`. Older deployments' logs are not retained. |
| Ads "PPF booking" vs real bookings | VERIFIED code behaviour | The GA4 event and Ads conversion `ppf_booking_request` fire from two sources: (a) a saved booking, and (b) a tap on the WhatsApp link on the booking-confirmed screen or the booking-error fallback (`src/instrumentation-client.ts:250`). Some Ads "bookings" can therefore be WhatsApp hand-offs. |
| On-site funnel, all channels (GA4, `raw/ga4-events_…txt`) | VERIFIED | For 20 Nov – 9 Dec: quote started by 33 users → quote completed by 9 → booking request from 1 user (2 events) → 3 PPF WhatsApp hand-offs. The prior 20 days were almost the same (32 → 10 → 2 → 3). |
| Booking → paid job; WhatsApp → sale | **UNKNOWN** | No outcome data is recorded anywhere I can read: no offline conversion import, and the order table has no PPF rows. This is the biggest blind spot (section 6). |
| Enhanced conversions / customer data terms | Not configured, not accepted | Accepting needs the owner's consent and a Privacy page update. Not done. |
| Linked accounts | GA4 property a408629196p554936266 receives the same tag events | The Ads ↔ GA4 link screen and Merchant Center were not opened this pass (UNKNOWN). |

## 3. Findings, ranked by money at stake

1. **Campaign #1 takes 51% of the budget at about 2.5–3.5× the cost per qualified lead of the PPF campaigns.**
   - Spend per qualified lead over 100 days: about $162 for C1, $64 for EN and $45 for AR (VERIFIED, Ads-reported).
   - 24 of C1's 26 conversions are WhatsApp taps.
   - The 30 Nov change already moved $1/day from C1 to EN.
   - Moving more now would stack a second budget change on the same campaigns before the 14 Dec guardrail and 11 Jan decision have read the first. That breaks "one major change per campaign at a time", so **no budget change was made**.
   - The 14 Dec review moves EN's unspent budget back to C1 only if EN under-spends. EN now spends in full and is budget-limited. That is the evidence the 11 Jan decision will weigh.
   - **Update 10 Dec: budget moved** after the owner's instruction (change 5): C1 $3.18 → $2.18, EN $2.00 → $2.60, AR $1.00 → $1.40. The cost: the 11 Jan read of the 30 Nov split now covers two splits, and C1 also had changes 1–2 the same day.
2. **No qualified lead in the 10 days since 30 Nov, and no PPF booking saved since 20 Nov from any channel.**
   - The tag and API work (section 2).
   - The on-site step from completed quote to booking was 9 users → 1 in both 20-day windows.
   - This is a site and offer question, not an Ads setting. The owner decided on 29 Nov to keep pay-online preselected; it is not re-proposed here because nothing ties the drop to it.
   - **Update 10 Dec:** every press of the booking button is now recorded with its outcome and the field that stopped it (change 4), so the next failed booking can be traced.
3. **62% of impression share is lost to rank.** Contributing causes:
   - Quality Score 1 on EN `ppf price qatar` ($19.09, 1 conversion) and `car ppf qatar` ($7.56, 0), with all three components below average;
   - QS 2 on C1 `ceramic coating` ($19.12, "rarely shown");
   - the $1.60 max-CPC cap on the PPF campaigns.

   Rewriting EN ads or landing pages now would confound the review windows. This goes on the list for after 11 Jan (section 5).
4. **Unrelated search terms in C1 after 30 Nov: about $3–4 visible.**
   - Terms: car-model accessories, parts, car mats, car covers, a car-make query and two other shops' names.
   - Only about 31% of spend shows as search terms; the rest is in Google's hidden "other" bucket.
   - **Fixed: 8 negatives** (change 1).
5. **C1 keyword `ppf installation` can never serve.** C1's own broad negatives `installation`, `install`, `installing` and `installer`, added on 30 Nov to route installation searches to the PPF campaigns, block it. It had 7 impressions and 0 clicks in 100 days. It also triggers a "Remove conflicting negative keywords" recommendation. **Fixed: paused** (change 2).
6. **The Arabic callout "فيلم VTEK أصلي" is disapproved** for copyrighted content (since 30 Nov). It serves nothing; the other assets are fine. Left for after the AR review window.
7. **Identity verification is due 21 Dec.** The account banner warns that ads may be paused. This is an owner action.
8. **Recommendations tab:** Performance Max, Merchant Center, Maximize conversions, budget increase, search partners, Display Expansion, "remove conflicting negatives", add RSAs, remove redundant keywords. Auto-apply is fully off (0 of 6 and 0 of 14 types). None was applied:
   - Maximize conversions needs about 15+ qualified leads a month and WhatsApp demoted to secondary first;
   - a budget increase exceeds the cap;
   - search partners and Display were the source of the earlier placement waste.

## 3a. Coverage

| Area | Outcome | Why |
|---|---|---|
| Account identity, campaigns, change history | Checked | Right account confirmed. No edits between 30 Nov 02:44 and this audit. |
| Conversion actions and tag | Checked, left alone | The tag and labels work. Changing windows or attribution would distort the review comparison. |
| Conversion outcome (sale) | Could not check | No offline data exists (owner item 2). |
| Budgets and pacing | Checked, left alone | Total is $6.18/day. A second budget move before 11 Jan would break the one-change-at-a-time rule. |
| Bidding (Maximize clicks, $1.60 cap) | Checked, left alone | Too few qualified leads for conversion bidding. The cap is under review on 14 Dec. |
| Keywords, match types, QS | Checked | 1 keyword paused (change 2). The QS-1 EN keywords are queued for after 11 Jan. |
| Search terms and negatives | Checked | 8 negatives added (change 1). |
| Ads (6 RSAs) | Checked, left alone | All eligible. Strength is Good on 4 and Average on 2. Edits would distort the review. |
| Assets | Checked, left alone | The 12 PPF sitelinks are eligible. 1 AR callout is disapproved (queued). |
| Landing pages | Checked | All 36 URLs return 200. Mobile PageSpeed could not be checked (API quota). |
| Locations | Checked | 100% Qatar. Presence is under review. |
| Devices | Checked, left alone | 93% phone. No device adjustment is justified on 5 qualified leads. |
| Ad schedule, day × hour | Checked, left alone | Too little data. |
| Networks and placements | Checked | Search only. No Display spend since 30 Nov. |
| Audiences | Not checked this pass | No remarketing campaign exists and no audience is targeted. Low priority at this budget. |
| Auction insights | Checked | whitecrowncare.com 19.4%, rabbitstudioqa.com 13.3%, ABK 11.1%. |
| Recommendations, auto-apply | Checked, left alone | Auto-apply is off. None applied (section 3, item 8). |
| Ads ↔ GA4 link, Merchant Center, billing | Not checked this pass | Not needed for any change made. Billing was checked on 30 Nov. |
| Same period last year | Not possible | Spend started in Aug 2026. |

## 4. Change log

| # | Date (account time) | Problem | Evidence | Old | New | Measure | Review | Keep / adjust / undo rule |
|---|---|---|---|---|---|---|---|---|
| 1 | 10 Dec 2026 | Clearly unrelated C1 search terms after 30 Nov | `raw/search-terms_2026-11-30_2026-12-09.csv`; none of these terms has ever converted (`raw/search-terms_2026-09-01_2026-12-09.csv`); ABK sells no car-model accessories, parts, mats or covers | 114 C1 campaign negatives (`raw/c1-negatives_before_2026-12-10.csv`) | 122 (`raw/c1-negatives_after_2026-12-10.csv`). Added: `"haval h9 accessories"`, `"mg 5 accessories"`, `"denza parts"`, `"car mat"`, `[volvo]`, `[getf1]`, `"ولف ستور"`, `"غطاء سيارة"`. Bare `accessories` and `parts` were deliberately not added: ABK has an accessories category, and "vehicle spare parts online" converted once. | C1 search terms: cost on unrelated terms | 14 Dec and 11 Jan reviews | Remove any negative that blocks a term with a conversion. Undo: Keywords → Negative keywords → select → Remove. |
| 2 | 10 Dec 2026 | C1 keyword blocked by C1's own negatives | Negatives `installation`/`install`/`installing`/`installer` (broad) in C1; keyword had 7 impressions and 0 clicks over 1 Sep – 9 Dec | `ppf installation` (broad), Enabled | Paused | None (it could not serve) | 11 Jan | Re-enable only if the installation routing negatives are removed. |
| 3 | 10 Dec 2026 | Ads cannot match a lead to its ad click when the customer switches device or blocks cookies, and Ads sees few results (5 qualified leads in 100 days) | Owner approved enhanced conversions on 10 Dec. Before: Conversion settings showed "Customer data terms: Not accepted" and "Enhanced conversions: Not configured yet" | Off; terms not accepted | Customer data terms accepted. Enhanced conversions on, method Google tag; read back as "Managed through Google Tag. Recording Enhanced Conversions." Site commit `14d2e71` (live in deployment `0fe920de`) hands the email and mobile to the tag with `gtag('set','user_data')` on the PPF booking form, the cart checkout and the wholesale form, and sets `allow_enhanced_conversions` on the Ads config. Privacy section 1(b) updated in English and Arabic. | Goals → Conversions → each action → Diagnostics (enhanced conversions coverage), from about 17 Dec | 14 Dec (status), 11 Jan | Keep unless Diagnostics shows an error. Ads may report a few more conversions from better matching without any more real leads, so judge leads by the database and WhatsApp, not by the Ads count alone. Undo: untick it in Conversion settings, then revert `14d2e71`. |
| 4 | 10 Dec 2026 | Form submits on the booking page since 20 Nov, but no booking saved and no request reached the booking API | GA4: 3 `form_submit` on `/en/b2c/ppf-installation` between 20 Nov and 4 Dec. Database: 0 PPF rows. Railway logs: 0 booking POSTs from 5 to 9 Dec. | No record of why a press of the booking button failed | GA4 event `ppf_booking_attempt` with `outcome` (invalid, saved, not_saved, price_changed, invalid_fields, network_error), `field` (the first bad field, or the server's reason) and `payment` (online or handover); no personal data (commit `14d2e71`). Custom dimensions PPF Booking Outcome, PPF Booking Blocker and PPF Payment Choice registered in GA4 on 10 Dec (not retroactive). | GA4 → Reports → Engagement → Events → `ppf_booking_attempt`, broken down by the three dimensions | When at least 10 attempts are recorded | If one field causes most `invalid` outcomes, fix that field's wording or rule. Revisit the pay-online preselect only if `email` dominates with payment = online. Measurement only; nothing to undo. |
| 5 | 10 Dec 2026 | C1 costs about 2.5–3.5× more per qualified lead than the PPF campaigns, and EN loses a growing share of impressions to budget | Spend per qualified lead, 1 Sep – 9 Dec (Ads-reported): C1 ≈ $162, EN ≈ $64, AR ≈ $45. Search lost IS (budget) for the weeks of 16 Nov, 23 Nov, 30 Nov and 7 Dec: EN 22.6%, 27.7%, 25.0%, 43.0%; AR 1.1%, 8.6%, 13.9%, 18.8%; C1 22.1%, 21.6%, 23.0%, 23.7% (`raw/campaigns_by-week_2026-09-01_2026-12-09.csv`). Owner: "do whatever will get us the most customers". | C1 $3.18, EN $2.00, AR $1.00 per day | C1 $2.18 (−31%), EN $2.60 (+30%), AR $1.40 (+40%); total $6.18 unchanged. C1 was lowered first so the total never went above $6.18. Read back after a reload (`raw/budgets_2026-12-10.txt`). | Qualified leads and spend per qualified lead per campaign; EN and AR lost IS (budget) | 11 Jan, with at least $100 of PPF spend | Every move is over 20%. The reason is the cost gap above; whether it holds at the higher spend is UNKNOWN until 11 Jan. Revert to C1 $3.18, EN $2.00, AR $1.00 if, over 10 Dec – 10 Jan, the PPF campaigns' spend per qualified lead is above C1's, or EN or AR spends under 80% of its new budget. |

Changes 1 and 2 were read back from the account:
- the after-CSV diff shows exactly the 8 additions;
- the keyword row shows Paused;
- budgets still total $6.18/day.

Change history had not listed them yet at 10 Dec (Google posts changes with a delay). The 14 Dec review reads it back.

**Deliberately not changed:**
- bids and the bid strategy (under review; budgets moved only in change 5, on the owner's instruction);
- ads and assets (review window);
- conversion windows and attribution. PPF booking uses last click with a 30-day window, while the others use data-driven with 90 days. Changing it now would shift reported counts mid-comparison and has no effect on Maximize clicks bidding;
- Presence targeting;
- Recommendations;
- the disapproved callout.

## 5. Waiting on data

- **14 Dec guardrail review** (30 Nov – 13 Dec): pacing, PPF CPC ≤ $1.30, C1 search terms, sitelink approval and change read-back.
- **11 Jan decision** (30 Nov – 10 Jan, against 24 Oct – 29 Nov): keep, adjust or revert each 30 Nov change. Read the 30 Nov budget split together with change 5: the split in force since 10 Dec is C1 $2.18, EN $2.60, AR $1.40. The 14 Dec rule R2 still applies as written.
- **Enhanced conversions diagnostics** from about 17 Dec (change 3).
- **Booking-attempt read** once at least 10 `ppf_booking_attempt` events are recorded (change 4).
- **After 11 Jan, in order:**
  1. Rewrite the EN price ad group, then let it run alone for 14 days.
  2. Replace the disapproved AR callout.
  3. Keep or revert change 5 by its rule. Move more from C1 only if the PPF campaigns still cost less per qualified lead and are still budget-limited.

## 6. What is needed from the owner

1. **Complete advertiser identity verification before 21 Dec.** Ads → banner → Get started. Ads may pause otherwise. The owner agreed to do this on 10 Dec.
2. **Outcome data.** Once a month, list how many PPF jobs and shop orders came from the website or WhatsApp after an ad. A count per week is enough, no customer details. Without it, cost per *sale* stays UNKNOWN and the account can only be judged on leads. **10 Dec: the owner declined** ("just worry about getting us more qualified leads"), so the account is judged on qualified leads.
3. ~~Decide on enhanced conversions.~~ **Approved and done on 10 Dec** (change 3), with the Privacy page updated in the same commit.

## 7. Monitoring

The task files `abk-ads-review-2026-12-14` and `abk-ads-decision-2027-01-11` exist on this PC but are **not registered for the Claude account signed in on 10 Dec**. Second registrations `abk-ads-review-2026-12-14-b` and `abk-ads-decision-2027-01-11-b` were created for this account. They do nothing if the first registration has already written its review file. They run only while the Claude app is open on this PC; if it is closed, they run at the next launch.

Both tasks read this README, so changes 3–5 reach them without any change to their prompts.

## Raw files

- `campaigns_by-month_all-time.csv`
- `campaigns_by-week_2026-09-01_2026-12-09.csv`
- `campaigns_by-conv-action_2026-09-01_2026-12-09.csv`
- `campaigns_by-conv-action_2026-11-30_2026-12-08.csv`
- `campaign-settings_2026-12-10.csv`
- `search-terms_2026-09-01_2026-12-09.csv`
- `search-terms_2026-11-30_2026-12-09.csv`
- `keywords-qs_2026-09-01_2026-12-09.csv`
- `assets_2026-11-30_2026-12-09.csv`
- `change-history_2026-11-30_2026-12-09.csv`
- `c1-negatives_before_2026-12-10.csv`
- `c1-negatives_after_2026-12-10.csv`
- `devices_2026-09-01_2026-12-09.txt`
- `auction-insights_and_placements_2026-09-01_2026-12-09.txt`
- `ga4-events_2026-11-20_2026-12-09_vs_2026-10-31_2026-11-19.txt`
- `budgets_2026-12-10.txt`
