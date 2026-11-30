# Admissions local discovery — P0–P2
Baseline: main ce033971007428f4c2a417cb1bc841ee1b941fde (30 Nov 2026). This is a staged local SEO improvement, not evidence of live ranking or verified Google Business Profile (GBP) ownership.

## P0 — technical and factual foundations
- Existing production pipeline uses admissions-search-readiness.mjs, not the dormant A03 SEO plan. Existing 29 preview routes, 23 index-eligible routes, five disputed campus profiles and one fees route held. No eligibility change in this increment.
- Four currently index-eligible campus pages (Kukatpally, Nizampet, Mehdipatnam, Gudimalkapur): neighbourhood-specific junior college intent and accurate published NAP; current programme availability remains a question for admissions.
- Existing institution identity, educational organization graph, map references, canonical URLs, robots, sitemap and owner-portal protection preserved. No unverified reviews, ratings, geo coordinates, fees, offers or rank claims.
- Campus evidence is institution-published, not independently confirmed. Before adding or editing GBP, inventory existing listing URLs/IDs, ownership/verification status, exact trading name, current address, phone, map pin, public opening hours, eligible business category, campus landing URL, photos and verified offering matrix. Institution authorizes changes; avoid duplicate listings. Keep all unknowns marked unknown.
- Gokul AC/semi-AC/non-AC share a published address; Miyapur A/C and girls profiles have conflicting map/identity evidence. Do not create independent GBP listings or remove indexing holds without distinct-location and identity evidence.

## P1 — search intent and local acquisition
- Strengthen IIT-JEE and EAMCET/TG EAPCET terminology on existing programme pages. Connect the seven programme pages to the four eligible campus profiles and link campus pages to JEE, NEET and EAPCET programme guidance; explicitly confirm offerings with admissions. No automatic combinations: all 63 campus-programme candidates remain blocked pending evidence and distinct helpful content.
- Coordinate official site cross-links with Sri Raama and its existing vendor; avoid duplicate or doorway pages. Academy retains online preparation intent; Admissions targets Hyderabad college discovery. No cross-domain migration.
- For genuine reviews: invite feedback from real families without incentives, filtering or fabricated reviews; collect approved photos and institutional contact details.

## P2 — measurement and CRM
- Baseline: Google Search Console performance export for admissions property, filtered by page and query; date range, device and country documented. Track impressions, clicks, CTR and average position separately for branded, non-branded, programme and locality queries. GSC average position is not a fixed local rank.
- GBP performance per verified listing: search terms where available, website clicks, calls and direction requests. Use authorized listing data only. Record missing values as unavailable, not zero. Local rank checks require repeatable fixed geography, device, query and date.
- Proposed campaign tags for approved GBP website links: utm_source=google&utm_medium=organic&utm_campaign=gbp&utm_content=<campus-slug>. Confirm attribution design before CRM integration; no student identifiers in tracking URLs.
- Admissions funnel: landing sessions → enquiry/contact actions → CRM-qualified leads → campus visits → attributable enrolments, with explicit event definitions, consent and deduplication. Existing public site remains contact-handoff only; no live CRM attribution or analytics dashboard introduced here.
- Dashboard and ranking monitoring require authorized GSC/GBP and CRM sources, verified account access and privacy review.

## Release
Run existing multi-brand preview and Hosting candidate CI, plus local-discovery unit tests. Review diff, test output and browser results before merging. No Firebase deployment, listing mutation or production data change is authorized by this increment. Actual indexing and ranking remain external outcomes.

## Owner-directed campus retirement (30 November 2026)
Remove all three Gokul accommodation profiles from public website routes, campus/contact directories, enquiry choices, geographic keyword research and release manifests. Retain historical review evidence; this does not assert physical closure or authorize deleting CRM records. The active candidate has six campuses, four index-eligible campus profiles and two Miyapur holds; the 23 previously eligible URLs remain eligible. The three retired routes are absent from the candidate and should return 404 after approved release. No GBP mutations, cloud changes or live deletion are implied. Existing historical counts above describe the pre-retirement baseline.

## Expanded search content increment
Parent-facing contextual questions are attached to the existing static campus, programme, residential, and admission guidance pages; no extra indexable route or FAQ-rich-result claims. Regional language candidates remain internal pending native editorial and demand validation. Andhra Pradesh is a secondary origin-market research hypothesis (16 cities/towns, not a district census); cross-state eligibility and accommodation remain subject to confirmation. Local coaching and commercial query candidates are assigned to existing campus pages for research only; no current campus-specific offering claims. Google guidance: https://developers.google.com/search/docs/appearance/ai-features and https://developers.google.com/search/docs/fundamentals/ai-optimization-guide. Production rankings, external listing authority and attribution require independent evidence.

## LS28 — owner-supplied GBP dashboard evidence (30 November 2026)
Five profiles are visible in the supplied dashboard screenshots. Four display Verified (0 updates); Kukatpally displays Verification required. This is dated dashboard evidence, not independent verification of physical location, listing ownership, map coordinates, or operating hours. No account identifiers or screenshots are retained in source control.

| Active campus slug | Dashboard address as supplied | Dashboard verification | Reconciliation |
| --- | --- | --- | --- |
| kukatpally | H.No. 12-6-2/272, 1F, 2F, 3F, Vivek Nagar, Kukatpally, Hyderabad, Telangana 500072 | Verification required | Broadly consistent with institution contact source; confirm exact house/floor notation and PIN. Owner plans in-person reverification. |
| miyapur-ac | Plot No. 130,131, Gate No.3, beside Bajaj Electronics, opposite APR Logistics, Mathrusree Nagar, Miyapur, Hyderabad, Telangana 500049 | Verified; Boys Campus | Broadly consistent address; existing shared/conflicting source map link still requires a distinct confirmed Maps destination. |
| miyapur-girls | Plot No. 568, Mathrusree Nagar, Miyapur, Hyderabad, Telangana 500072 | Verified; Girls Campus | Conflicts with legacy Plots 966–967, Calvary Road, 500049. Confirm physical address and entrance before replacing public NAP or lifting existing hold. |
| mehdipatnam | H.no. 3-2, Alkapoor Town Ship, Neknampura, Rajendra Nagar, Ranga Reddy, Telangana 500075 | Verified | Conflicts with legacy opposite Mehdipatnam Bus Depot, 500028. Reconcile campus identity, physical address and map before treating either source as authoritative. |
| nizampet | Plot No. 197, Mitra Hills, Hightension Line Road, Nizampet, Hyderabad, Telangana 500090 | Verified | Address broadly consistent with institutional contact source. Confirm direct listing URL and remaining NAP details. |
| gudimalkapur | Not shown | Unknown | Do not infer absence of a profile outside the supplied dashboard; search existing listings before creating anything. |

Owner also confirmed all seven listed academic pathways are offered at every active campus (42 campus–programme relationships). This supersedes prior programme-availability uncertainty for those seven pathways, but not the uncertainty about current batches, individual eligibility, accommodation, addresses or map pins. Keep separate campus–programme landing pages blocked unless they have distinct helpful content and appropriate location evidence. No admission conversion changes authorized.

Do not change external GBP listings or canonical website addresses solely from this dashboard snapshot. No profile IDs, owner accounts, ranking, coordinates or new schema assertions are inferred. Retain the existing two Miyapur publication holds pending location reconciliation; flag the Mehdipatnam discrepancy for review before release. Verify Kukatpally's real-world signage/name as part of reverification; avoid promotional keyword additions to GBP names.

## LS30A/B — independent content enhancement and acceptance
Owner decision: defer the external P0 tasks (legacy Sri Raama website cross-links and GBP/location reconciliation) while continuing independent development. Existing publication eligibility and location holds remain unchanged; deferral is not confirmation of disputed addresses, map accuracy or release approval.

The existing campus, programme, residential and institutional pages gain practical decision support rather than new keyword landing pages. Coverage includes day-scholar routines, semi-residential comparisons, safe residential transition questions, subject-stream comparisons, subject-specific independent study methods and responsible interpretation of historical examination results. Suggestions are not claims of actual campus timetables, amenities or teaching practices. New academic results require verified source evidence before publication.

Acceptance: source guidance must retain all six campus profiles and seven programme pages, and all 42 confirmed coverage relationships without publishing 42 separate combinations. Build verification checks the 26 candidate routes, uniqueness evidence, question and answer counts, and the actual served HTML for each contextual question, answer and internal link. Existing contact handoff, no published fees, privacy controls, schema restrictions and index eligibility remain in force. No merge, deployment, external listing mutation or automated collection authorized by this increment. Controlled AI visibility rounds and human review are still required for external performance conclusions.
