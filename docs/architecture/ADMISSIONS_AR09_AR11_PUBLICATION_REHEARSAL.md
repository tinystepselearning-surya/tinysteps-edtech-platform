# AR09–AR11 — aggregate-first publication rehearsal

Stacked on AR08 (exact-head verification pending at start of this increment). Keep /sri-rama/achievements/ as the sole canonical main results page. Versioned Git JSON only, Firestore archive unchanged. Named catalogue remains empty; do not add unapproved personal data to public Git.

AR09: contextual cards derived from existing public historical brochure facts. Marks retain the actual IPE year and denominators; institution destinations are examples, not ranks, totals, or results of Academy courses. No inferred campus/state-specific EAPCET outcomes.

AR10: explicit historical institutional link on existing Academy homepage and JEE programme, rendered in React SSR and client UI; no duplicate results page or copied named outcomes. Other Academy programmes are controlled by Phase 24 integration, not independently released by this change.

AR11: `node scripts/rehearse-admissions-academic-publication.mjs` builds/verifies the existing public Admissions site, copies to a disposable temporary directory, adds the approved non-identifying brochure JSON endpoint candidate, linked visible source and Dataset JSON-LD on the existing achievements page, and relevant static cards. Verifies exact baseline sitemap, existing route count, allowed file inventory, unchanged unrelated pages, provenance and absence of named fields. Deletes temporary site after audit. Only hashes and summary stored in release-evidence. No Firebase config changes, deploy, active public endpoint or production approval. Dataset markup is descriptive, not a guarantee of Google Dataset Search or AI citations. No new indexable pages required.

Dedicated no-deploy CI runs 26 academic tests and the real static build rehearsal. Browser/hosting checks, existing multibrand and Phase 24 release alignment, named consent and approved dataset, and live crawler/Search Console validation remain separate gates. Production release must be coordinated through existing integration stream.
