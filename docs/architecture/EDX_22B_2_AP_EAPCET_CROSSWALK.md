# EDX 22B.2 — Historical AP EAPCET syllabus crosswalk

Predecessor 22B.1 d07aadcca8a855aef29acaf8bba491e9e14888da; GitHub CI 46233480116 succeeded. Same independent branch and draft PR 46. No merge or deploy.

## Source scope

APSCHE official portal inspected 2026-11-29, still listing 2026. Engineering syllabus PDF 14 pages; Agriculture/Pharmacy syllabus PDF 19 pages. Both direct official URLs in packages/academy/knowledge/ap-eapcet-2026-crosswalk.json. Extracted headings and topic text inspected, sample pages visually checked; no binary hash or exhaustive per-clause screenshot audit. Page references are broad subject sections (one-based), not exact clause-level citations. Historical unit/heading inventory: 38 mathematics chapters across six sections, 30 physics units, 26 chemistry units, 13 botany units, 16 zoology units; 123 distinct headings, 329 authored draft topic clusters. Physics and chemistry are counted once with both stream source ranges; full clause-by-clause parity remains pending. 2027 syllabus unverified.

## Reuse and authoring evidence

183 JEE concept link occurrences, 51 NEET physical-science unit candidate link occurrences, 46 NEET biology chapter link occurrences (239 concept link occurrences), five TG chapter candidate links. These counts are references, not distinct content assets or verified equivalences. Existing JEE IDs resolve locally; NEET and TG sources were inspected via their isolated branches and pinned by Git blob SHA. Neither branch is merged or a runtime dependency. All candidates require clause and resource review. 17 units have no JEE, NEET biology or TG candidate; additional gaps also exist within mapped units. Existing 8 starter mappings and 13 MCQs are linked by ID without changes; no duplicated lessons or additional question claims. TG starter questions overlap conceptually with AP starter items; consolidate near-duplicates before cross-programme use.

## Gates

Heading inventory complete for historical cycle; clause coverage, current cycle, faculty approval and publication explicitly false. New five regression tests validate inventory, candidate IDs, stream sections and starter references. External-branch ID existence was checked at authoring; regression tests check shape and pinned provenance, not live branch contents. No full-syllabus test readiness, public UI, sitemap, shared code or production changes. Next increment: clause-level gap audit and explicit shared-resource eligibility after branch integration decisions; prioritise unmapped topics and partial matches.
