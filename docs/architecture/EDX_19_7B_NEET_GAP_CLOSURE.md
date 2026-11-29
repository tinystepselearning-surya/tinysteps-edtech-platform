# EDX 19.7B — NEET academic expansion and gap closure

Baseline: Phase 19.7 PR #83 at c6f524c09312392cd5349a7bc5404a1fb4314022, integrated CI 46240608268 successful, including inherited public Academy checks. Baseline audit confirmed 510 unique structural candidates: Physics 109, Chemistry 122, Biology 279, zero exact exclusions, two offline paper allocations. Stacked isolated review branch; no merge or production deployment.

## Academic increment
- 74 Physics, 61 Chemistry and 89 Biology original draft MCQs, total 224. Five additive JSON batches; every item has four option-specific rationales (896 new rationales). No generated numerical variant families counted as independent items.
- 16 original visual/readout questions: 8 Physics, 4 Chemistry, 4 Biology. Native SVG primitives, descriptive text equivalents, illustrative rather than calibrated diagrams. Safety and relationship validation. 
- 50 unit-level revision cards, one per historical unit: key principle, worked example and misconception. These supplement rather than replace detailed chapter resources.
- Across 19.7 and 19.7B, original rationale-rich depth questions now represent all 78 Physics and 71 Chemistry registry concept IDs, and 109 of 171 Biology concept groups. This is resource representation, not exhaustive official clause coverage; the earlier Biology lessons/questions already provide introductory resources for all 171.
- All new content remains author-labelled application draft, not calibrated difficulty. Read-back: 1,344 structural checks passed; no exact normalized ID/stem collision versus prior 112 depth questions or prior 247 Biology questions. New correct-option position counts 58/56/55/55. Exact comparison does not detect semantic or numerical-pattern repetition. Numerical checks cover selected keys, not independent faculty certification. 
- Historical NEET 2026 reference retained; no new 2027 source search or detailed NCERT section reconciliation conducted in this increment. Scope-sensitive topics still require reconciliation and item-level review.

## Integrated local review
Existing depth workspace now exposes all 336 original depth-bank questions with subject/unit/chapter selection, option reasoning, 16 diagrams/readouts and revision cards. Earlier 32 supplemental rationale questions remain in programme reasoning panel, 215 Biology questions remain in timed practice unchanged. The 498 previous offline search routes remain gated and unchanged. No client persistence, secure test delivery, public indexing, live data or payment.

## Capacity
Nominal combined candidate counts before cross-source exact deduplication: Physics 183 (114 original + 69 shared), Chemistry 183 (101 original + 82 shared), Biology 368 (all original), total 734. Minimum remaining to 300/300/600 target: 117/117/232 (466 total). Minimum remaining to five 45/45/90 allocations: 42/42/82 (166 total). Four is the theoretical structural ceiling prior to final deduplication. The actual integrated audit recomputes exact overlaps, per-unit missing original depth concept IDs, and quota-based offline ID-only allocations; it cannot approve or expose a full student mock. Approved papers remain zero. No guarantee of comparable difficulty or official unit weights.

## Verification
Five new regression cases cover content, diagrams, revision, selected numerical keys and combined inventory/allocation. Preserve prior snapshot tests. Integrated CI and real NEET browser review pending until verified. A full cross-source read-back attempt exceeded the connector call cap; the committed audit and CI are authoritative for combined counts. Do not weaken any test or hosting gate.

## Preview
From a clean checkout:
npm ci --ignore-scripts
npm exec -- vite --host 127.0.0.1 --port 4177 --strictPort
Open http://127.0.0.1:4177/apps/neet-lab/#neet-depth
node scripts/neet-mock-readiness.mjs
node scripts/neet-mock-readiness.mjs 4
npm test

## Next
Close the remaining subject quotas with diverse original, independently reviewed items. Prioritise at least five non-overlapping structural allocations first, then 1,200-question target. Expand Biology rationale-rich coverage of the remaining 62 groups, NCERT section mapping, named practical activities, statement combinations and diagram depth; independently verify answer keys, distractors, semantic uniqueness and current official syllabus/exam pattern before any public release. No production deploy, merge, Firebase or indexing changes.
