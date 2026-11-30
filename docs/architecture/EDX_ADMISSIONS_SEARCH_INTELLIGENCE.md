# Search intelligence — staged owner workspace
The existing owner portal gains an aggregate-only, local-session view for Academy and Admissions. All static Hosting assets are publicly retrievable; no private metrics, tokens, raw search terms, credentials or lead records are committed, generated into Hosting, or saved by the browser. The existing authentication path and permissions remain unchanged. The import is manually supplied, not a trusted connector attestation. Clear and sign out discard rendered values and invalidate pending file reads.

## Measurement contract
Google Search Console web search, one complete date window, one reported host aggregate per subdomain. Prefer a single domain property with host filtering, not overlapping properties summed together. Export only clicks, impressions and reported average position; compute CTR from counts. Do not infer index coverage, city rankings, AI citations or leads from these values. Missing host data remains null. Preserve source extraction date and method privately. GSC data commonly lags; compare like-for-like complete periods. Never save the private snapshot in the public repository.

## External measurement and authority (pending access)
- Google Business Profile: inventory real listings; owner verification, distinct campus eligibility, consistent NAP and actual programme matrix before any listing changes. Two Miyapur profiles remain held.
- Bing Webmaster: separate page/query observations and sitemap processing, never treat submissions as indexing.
- AI visibility: fixed prompt set, platform, date, geography, cited URL, brand mention, cited/not cited, retrieval unavailable separately; repeat with comparable settings. No guaranteed recommendation or rank.
- Competitors: use fixed location/device/query observations, compare only actual organic positions; map pack recorded separately. No paid-volume or rank claims without evidence.
- Institutional authority: request official partner cross-links to the existing campus and programme routes, accurate leadership credentials and historical evidence; no paid link schemes, fake reviews or external account mutation.
- Admissions attribution: define adult-consented enquiry source and campus preference, separately track visit and enrolment with deduplication. District of origin is self-reported, not inferred from search terms or device location. No public lead collection or analytics tracking introduced here.
- Automated integration: separate authorized read-only service, scoped credentials held server-side, authenticated and audited responses, defined refresh/freshness policy, privacy and owner approval. Current owner workspace provides only manual local aggregate import, no live API.

## LS29 — comparable visibility rounds and competitor baseline (30 November 2026)
Use `observationPlan()` for the 28 versioned prompts across four markets and seven surfaces. Use `summariseVisibilityRound(round)` in `scripts/search-visibility-observation.mjs` to validate and summarise manually supplied observations. A round has one surface, market, device, session mode and inclusive UTC date window. Each row contains an existing validated observation and a competitor array of {name,rank}, or null when competitors were not recorded. AI rank is always null. Search ranks refer only to inspected results; do not treat Maps as organic. Empty competitor arrays mean none of the tracked candidates appeared in the systematically inspected results; null is unknown. Missing or unavailable prompts do not become observed absence. Coverage is observed/planned; presence and citation rates use observed prompts; competitor rates use only observations with recorded competitor coverage. Compare rounds only when the prompt set, surface, market, device, session mode, inspection depth and collection method are comparable. Do not combine rates across markets or surfaces without an explicitly defined weighting scheme.

### Preliminary external web retrieval sample
Queries: residential junior colleges Hyderabad Telangana MPC IIT JEE NEET hostel Sri Raama; junior colleges in Kukatpally Hyderabad integrated IIT JEE NEET Sri Raama; intermediate junior college Nizampet Hyderabad MPC BiPC JEE NEET; site:admissions.tinystepslearning.com Sri Raama. Returned results included the legacy Sri Raama domain (https://sriraama.in/) and the following competitor pages. The new Admissions host was not present in the returned sample. This is pooled search-provider discovery evidence, NOT a fixed-depth Google/Bing ranking measurement, Maps observation, AI answer or full index audit; no ranked or absent observation rows are generated from this sample.

- Resonance: https://resonancecolleges.com/resonance-kukatpally-campus — campus-specific content.
- Vignan: https://vignanjuniorcolleges.org/vignan-junior-college-nizampet — locality and study format.
- VR Junior College: https://vrjuniorcollege.com/ — residential and entrance preparation.
- Ignite: https://admissions.ignite.academy/ — integrated JEE and NEET.
- Akshara MediIT: https://aksharamediit.com/ — Nizampet/Miyapur programme discovery.
- Vinjee: https://vinjeejrcollege.com/ — Kukatpally programme relevance.
- Nine Education: https://nineeducation.in/junior-colleges-in-hyderabad-complete-guide/ — parent comparison guide.
- Kaizen: https://kaizenjuniorcollege.com/ — integrated academic programmes.
- Sri Amogha: https://sajc.edu.in/ — programme-specific information.
- Pragathi Academy: https://pragathiacademy.com/ — local hostel and intermediate content.
- Trividyaa: https://trividyaa.com/ — study formats and entrance preparation.

Priorities: strengthen distinctive campus and residential guidance; request institution-authorized cross-links from the legacy website; reconcile Google Business Profile addresses; validate post-release discoverability and citations using controlled observations. Do not claim competitor performance, copy competitor text, generate doorway pages, or add unverified facts. Actual Gemini, Claude, Perplexity, Google, Bing and Maps controlled rounds remain unmeasured. No collection service, production dashboard, CRM integration or external account changes introduced. Store actual owner-local observation files outside public GitHub and Hosting.
