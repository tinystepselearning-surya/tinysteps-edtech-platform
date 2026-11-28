# Academy SEO retrofit programme — SEO-R01 baseline and permanent standard
Baseline: Phase 13.1 commit 6f265f9e5688b61c5d5b6b955381159b091bfd6f; CI 46196648597 passed. Academy only; existing English and Admissions platforms are outside scope. Session-only practice remains unchanged. This is a review build, not a public indexing release.
## Source findings
59 registered routes (33 chapters, three subjects, 23 other routes). Route generator writes page-specific title/description and an empty React root with noscript fallback. Three subject descriptions are identical. Full chapter notes, worked examples and formulas exist in React but not initial HTML. Chapter and subject links use anchors; lesson and practice controls use buttons and shared workspace URLs. No canonical, structured data or sitemap generated in current review route script. All review pages use meta noindex, nofollow; Firebase headers repeat it; robots.txt disallows crawling. Separate foundation app prerenders only its own homepage, not this academic library. Route counts and generated HTML now measured via npm run audit:academy-seo after build:academy-review. CI stores JSON evidence for all routes. These are source/build findings, not live crawl/indexing metrics.
## Permanent standards
- One stable descriptive canonical path per distinct useful search intent; maintain explicit route IDs and uniqueness. Use existing historical content mappings and deterministic build-time templates, not keyword permutation pages. Do not invent keyword volumes.
- Real visible main content, heading and crawlable anchors in initial HTML; same content for users and crawlers. Preserve interactive learning via progressive enhancement. Semantic headings and descriptive titles and descriptions (length guidance, not ranking guarantees). Canonical in initial HTML, consistent trailing slash, true 404 for unknown paths.
- Chapter and concept pages must provide useful explanations, relevant examples, formula assumptions, independent practice and contextual links. Consolidate overlapping intent; no orphan or thin pages. Solved-question pages only when sufficiently useful standalone; no automatic page-per-question mandate.
- AEO/GEO: clear direct definitions, step-by-step reasoning, readable equations, descriptive figure alternatives and source references. Only real author/reviewer attribution and actual revision dates; no fabricated expertise, exam claims, results or publication status. No special AI markup or guaranteed citation claim.
- Structured data only for visible truthful supported content; validate eligibility separately. Sitemap includes only approved canonical indexable URLs. Session tools, internal review, placeholder programmes and evidence-pending pages excluded by default. A public candidate classification is not approval.
- Keep noindex and robots protections throughout review; no production indexing changes, no public sitemap submission, no real student data. Robots restrictions are not privacy controls and can prevent crawlers from reading noindex. Before public launch explicitly reconcile crawl rules and meta/header directives with actual approved pages.
- Verify initial HTML, metadata uniqueness, canonical consistency, internal links, 404, responsive layout, accessible figures and actual performance. Add objective regression gates without weakening existing assessment and release checks. Measure real Search Console outcomes only after authorized indexable release.
## Roadmap
| Phase | Deliverable | Gate |
|---|---|---|
| R01 | Route-level baseline and standards | CI baseline JSON, classification coverage |
| R02 | Full static initial academic HTML | parity, real headings/links, no JS fallback-only |
| R03 | Programmatic concept and selective solved-question templates | unique value, mapped resources, no thin duplicates |
| R04 | Metadata/canonical and internal linking | exact URL checks, orphan/link audit |
| R05 | AEO/GEO content structure and attribution | truthful evidence and review |
| R06 | Structured data, sitemap and crawler policy | separate approved indexable release plan |
| R07 | Performance, duplicate and indexability audit | measured build/browser evidence |
| R08 | Integrated ongoing SEO regression gates | CI pass, owner publication approval |
## Reference standards
Google Search Central: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
https://developers.google.com/search/docs/essentials/spam-policies
https://developers.google.com/search/docs/appearance/ai-features
No external publication or ranking claims. Keyword demand validation and Search Console access are separate tasks; R01 is repository/build audit, not market research.
