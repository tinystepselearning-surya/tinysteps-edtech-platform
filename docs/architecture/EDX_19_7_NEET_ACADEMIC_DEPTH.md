# EDX 19.7 — Academic depth and mock-readiness increment

Baseline: Phase 19.6 PR #78, originally b200ab34267b127ad9ee1092d28e1257f1da26f1. Workflow 46239516701 failed because 498 route records had only 496 distinct metadata titles. Corrected concept titles with chapter context on Phase 19.6 commit 7a4c181418c59d90a75358ea64b824dcfefe7e88. Rerun 46239747426 passed the test stage but failed the existing public JEE browser journey at scripts/academy-public-smoke.mjs:68 (worked-solution heading remained present after Try independently). Phase 19.7 is stacked on the corrected commit; integrated CI is not fully green. Do not relax the unrelated browser gate or merge/deploy without resolution.

## Original academic batches
- Physics: 40 new original draft MCQs, two per registered unit.
- Chemistry: 40 new original draft MCQs, two per registered unit.
- Biology: 32 new original draft MCQs, one per registered chapter.
- 112 items, 448 option-specific rationales; 28 answers in each position across the new bank. All 50 units represented by new items. Includes numerical applications, statement-based reasoning, experimental skills, classification and physiology. No new actual diagram-based question assets in this increment.
- Existing 247 Biology draft MCQs preserved; cumulative Biology 279, of which 215 remain the established timed-practice pool and 64 are supplemental review items. No changes to shared JEE records. New Physics/Chemistry records are original NEET drafts, not approved reuse.
- Prior CI confirmed shared structural candidates: Physics 69, Chemistry 82; excluded mapped numeric 77 and 68 respectively; unmapped/other 139, duplicate IDs zero. Candidate counts do not imply academic eligibility.
- Read-back validation: 672 structural checks passed on new questions; compared all previous 247 Biology stems and IDs, zero exact overlap. Near-duplicate semantic screening and independent correctness validation still required.

## Mock readiness and local review
The new academic depth section offers subject, unit and Biology chapter selection plus immediate per-option reasoning. The capacity audit loads the shared draft inventory, deduplicates exact normalized stems/IDs across banks, reports target and five-paper gaps, and provides ID-only, non-overlapping offline 45/45/90 allocations subject to capacity. No student full mock, no new timed pool, no scoring changes. All approvals remain zero. Even structural allocations do not prove equivalent difficulty, official unit weighting or academic fitness.

Before cross-source deduplication, nominal candidate counts: Physics 109 (40 original + 69 shared), Chemistry 122 (40 + 82), Biology 279. Total 510. The 1,200+ target and five-paper capacity are not met. NCERT section-level reconciliation, source-specific coverage gaps, diagram interpretation items, revision library expansion, faculty review and current-cycle verification remain pending. 2026 historical source: https://neet.nta.nic.in/document/syllabus-for-neet-ug-2026-examination/ ; 2027 not located in official sources checked 2026-11-29. Existing 498 offline SEO routes remain unchanged except the metadata correction; no new solved pages automatically exposed.

## Local commands
npm ci --ignore-scripts
npm exec -- vite --host 127.0.0.1 --port 4177 --strictPort
Open http://127.0.0.1:4177/apps/neet-lab/#neet-depth
node scripts/neet-mock-readiness.mjs
node scripts/neet-mock-readiness.mjs 2
npm test

## Gates
Five new automated regression cases cover all new items, invalid content, actual shared audit, offline allocations and SEO title correction. CI and NEET browser review remain pending until confirmed. No production deploy, merge, indexing, payment, Firebase or unrelated public application edits. Next: targeted independent academic depth batches to close quotas; strengthen NCERT clause evidence, near-duplicate audit and item-level review before any timed integration. Resolve the shared JEE browser regression separately.
