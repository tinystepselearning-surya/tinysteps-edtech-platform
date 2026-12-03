# DAL03 — Academic discovery and reading

Adds two local preview routes: /sri-raama/insights/library/ and /sri-raama/insights/research/. Thirteen total routes, three unattributed drafts. Category anchors work without client JavaScript. Cards show estimated reading time (200 words/minute), topic and source count, not popularity. Breadcrumbs, featured article, cross-topic reading and research-source-to-article links support internal discovery. No empty category or draft is approved for indexing.

New drafts: spaced revision calendar and active recall in biology. Both reuse the two previously registered general learning references, not new NEET/Intermediate intervention studies. No exam-year facts, score promises, invented quotations or named authors. Review these drafts before any publication.

Tests: node --test tests/admissions-dal01-preview.test.mjs tests/admissions-dal02-evidence.test.mjs tests/admissions-dal03-discovery.test.mjs; node scripts/build-admissions-dal01-preview.mjs. Browser and mobile visual checks still required. DAL04 will add official examination authority registry and year-scoped fact records. No production changes, sitemap or deployment.