# EDX 19.5 — NEET assessment engine and review test centre

Baseline Phase 19.4 PR #66, commit 2c848acba39e8d265223abf62ea535d9c91ff273, passing workflow 46236925719. Dedicated stacked branch. No production deployment, merge or external service access.

## Historical examination evidence
NTA NEET UG 2026 Information Bulletin, Chapter 4, printed pages 21–22 (PDF viewer zero-based 25–26), visually inspected on 2026-11-29. URL in exam-blueprint.json. 180 questions in 180 standard minutes, Physics 45, Chemistry 45, Biology 90, 720 marks, four options/single best answer, +4/-1/0, pen-and-paper. Eligible candidates with physical writing limitations have compensatory time under the bulletin. No 2027 bulletin located; currentCycleVerified=false. Corrected official answer keys and dropped-question exceptional awards are not implemented in draft practice. Academy's 90-minute Biology practice and per-question durations are not official separate section time limits. English only; online simulation, not OMR.

## Functional review application
- Chapter, multi-chapter/unit, track and full-Biology practice, difficulty filters, capacity limits and chapter-diverse selection with preference for unused concepts. Tracks include shared chapters; no claim of official Botany/Zoology weighting.
- Unique questions within each test and exclusion of all questions generated during the current test-centre page session. Explicit reset allows repeats. Selection never silently fills with unrelated items.
- 1–90 questions, standard, extra-time and untimed modes; monotonic browser timer and expiry enforcement on interaction; answer changes, clearing, flags and navigation.
- Ordinary marking and accuracy, per-question elapsed viewing time, weak/missed concept list and next practice preselected by missed chapters (not an adaptive concept-ranking algorithm). Post-submit answer/solution reveal. Prior attempt result retained only for the page session until replaced. No persistence, login, server security, rank predictions or payment. Browser includes keys; not secure exam delivery.
- Full NEET mock is locked: approved Physics 0, Chemistry 0, Biology 0. The 215 Biology questions are explicitly draft-review material, not independently approved.
- Shared-resource audit reads the existing JEE draft inventory's imports; screens known mapped concept IDs, subject consistency, source provenance, four distinct choices, answer and rationale structure. Numeric, unmapped, invalid and duplicate IDs excluded; all structural candidates remain pending scope and faculty review. Run node scripts/neet-shared-candidate-audit.mjs for candidate IDs and totals. This is not full syllabus clause reconciliation, item correctness certification or admission to a test pool.
- Actual committed Biology read-back: 215 unique MCQs (74 foundation, 106 application, 35 challenge); exclusive track counts shared 93, Botany 51, Zoology 71; inclusive Botany 144 and Zoology 164; chapter capacity 4–14. Difficulty labels uncalibrated.

## Verification
Six new regression cases for blueprint and lock, scope capacity, diverse exclusion selection, scoring/time/flags, expiry, and screening actual shared imports. Existing noindex build regression remains. Integrated CI and real browser review pending; no claim of passed tests before CI confirmation. No new academic questions in this increment; option-specific Biology distractor rationales and expanded bank remain outstanding.

## Preview
From clean checkout: npm ci --ignore-scripts; npm exec -- vite --host 127.0.0.1 --port 4177 --strictPort; open http://127.0.0.1:4177/apps/neet-lab/#neet-test-centre. Run npm test for regression suite.

## Next
Phase 19.6: shared Physics/Chemistry clause-level reconciliation and item review, deeper Biology question bank/distractor rationales, public experience and SEO architecture behind fail-closed publication gates. Do not publish or index unreviewed routes; obtain faculty and owner approval, verify current cycle, adequate eligible quotas, full mock scoring/exception policy and browser/accessibility/performance before release.
