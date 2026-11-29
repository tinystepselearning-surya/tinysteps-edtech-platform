# EDX 19.1 — NEET UG foundation

## Baseline and isolation
Pinned to Phase 17.3 commit 34eecaabff5d43dcf1118a879376aef837c1883d, PR #39, successful workflow 46231184671. Phase 17.4 PR #41 (2d3344c78b19998364ec8b9a61f636d5629fa7b0) failed at Verify public-only Academy hosting (workflow 46231466516); not inherited. Main and the parallel JEE and Admissions branches are unchanged. This is a draft stacked candidate, not an authorization to merge.

## Syllabus evidence
Official NMC notice 22 December 2025, as linked by NTA:
https://neet.nta.nic.in/document/syllabus-for-neet-ug-2026-examination/
https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/01/202601081066816297.pdf

2026 reference only. Official 2027 syllabus not located during 29 November 2026 check. All 50 unit headings indexed; 32 Academy Biology chapter records and 171 draft concept groups. Biology page images checked (viewer indices 14–17), selected Chemistry pages checked; not a clause-completeness certification or a byte-hash attestation. The inconsistent insect/Frog wording in Biology unit 2 requires resolution. The five listed plant families and practical identification need granular mapping; similarly split named disease examples and practical tasks before claiming complete coverage. NCERT edition and precise chapter/section alignment remain pending.

## Reuse
Existing historical JEE registry has 20 Physics and 20 Chemistry units, 78 Physics and 71 Chemistry concepts. The NEET registry holds candidate links to those units and concept IDs, not duplicate lessons or questions. No automatic acceptance: compare clauses, especially practical topics, chemical biomolecules/hormones, and exam difficulty. Exclude numeric-entry JEE questions from NEET assessments; any MCQ reuse requires syllabus and solution review. No changes to existing JEE registry, question bank, route generator, scoring or public app.

## First original draft batch
Three lessons with worked examples, independent practice and answers, retrieval prompts, revision notes and misconceptions: cells, photosynthesis, human circulation. Twelve four-option original MCQs, one keyed answer, explanatory solutions and balanced answer positions; difficulty is author-labelled, not empirically calibrated. Two bounded educational calculation functions and a circulation sequence are model logic only, not rendered diagrams or interactive widgets. New tests run under existing npm test glob. No faculty validation, exam readiness or publication claims.

## Next gates
- 19.2: build NEET-specific content validation and shared reference adapter; clause-level PCM crosswalk including missing concepts; verify NCERT editions and chapter anchors; original SVG plant/animal cell, chloroplast and heart diagrams with text alternatives; integrate accessible interactive models.
- 19.3: Biology batches, starting with cellular biology, plant physiology and human physiology; original MCQs, distractor explanations, revision and tests with measurable coverage.
- 19.4: reproduction, genetics, diversity, organism structure, ecology, biotechnology and welfare; complete the granular syllabus evidence matrix.
- 19.5: validate official current exam pattern before assessment blueprints; separate chapter, part-syllabus and full-syllabus pools, enforce single-choice and availability, avoid repeated stems, fail closed if insufficient inventory.
- 19.6: integrate NEET student-facing routes using Phase 17.3 premium design tokens and mobile interaction conventions; unique metadata, SSR, breadcrumbs, canonical pages, sitemap allowlist only for substantive reviewed pages; noindex incomplete resources, no thin programmatic pages. Test accessibility, reduced motion, performance and regression.
- 19.7: independent academic review, current-cycle reconciliation, complete CI and browser evidence, owner approval before merge or deployment.

No new dependencies, Firebase access, hosting config, deployment, public URL or production mutation.
