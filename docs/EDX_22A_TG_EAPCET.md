# Phase 22A.1 — TG EAPCET isolated foundation
Date: 2026-11-29. Baseline: 34eecaabff5d43dcf1118a879376aef837c1883d (Phase 17.3, successful verification run 46231184671). Phase 17.4 head 2d3344c78b19998364ec8b9a61f636d5629fa7b0 had a failing verification run and is not the base.
 
## Historical evidence
The 2026 JNTUH-issued booklets and syllabus documents were inspected via mirrors; the direct official portal and engineering syllabus URL timed out. The 2027 notification was not verified. No 2027 syllabus claim or publication approval is made. URLs are stored in programme.ts. Both streams use 160 single-choice questions, 180 minutes, +1 correct and zero penalty. Engineering: 80 maths, 40 physics, 40 chemistry. A&P: 40 each botany, zoology, physics, chemistry. Reconcile exact current official documents before release.
 
## Delivered scope
Independent TypeScript module with stream configuration, five sample chapter objectives and revision notes, ten original draft MCQs with worked solutions, validation, exact-subject mock blueprint and shortage reporting, chapter drills and scoring; five focused test cases. Existing JEE registry and assessment contracts are restricted to three subjects and JEE-specific quotas; no shared contract is widened in this phase. Reuse candidates are suggestions only, not verified content mappings. No UI routes, catalogue publication or deployment is changed.
 
## Follow-on gates
22A.2: build complete historical chapter registry with exact document anchors and clause-level comparison; audit JEE and NEET reuse by concept and version; bridge Telangana-only topics (e.g. hyperbolic functions, Poisson distribution, solid state, surface chemistry and communication systems) after source check. No assumed equivalence.
22A.3: author original speed-focused questions, distractor rationales, revision notes, diagrams and worked examples. Faculty verify all mappings and answers. Track subject and chapter gaps.
22A.4: integrate free chapter and part-syllabus practice, full CBT simulation (exact quotas, 180 min), time analytics and review; refuse incomplete mock delivery, no padded pools. English first for this pilot; Telugu/Urdu localisation only after language and faculty review.
22A.5: premium responsive Academy public UX using existing design system; canonical /tg-eapcet/ programme route with distinct engineering and agriculture-pharmacy pathways; topic, revision and mock routes only for substantive verified content. Include TS EAMCET as a historical search alias, no duplicate pages. Accurate cycle-specific headings, sources, crawlable HTML, canonical tags, sitemap eligibility and structured data. No official affiliation, rank promise, or invented chapter weightage.
22A.6: full regression, academic review, mobile/browser checks, SEO audit, explicit owner release approval. No merge/deploy without approval.
 
## Verification
Run node --test tests/academy-tg-eapcet.test.mjs, npm test, npm run build, npm run build:academy-public and the existing no-deployment CI. The isolated module remains dormant until explicitly integrated and approved.
