# EDX 18.7B.4 — Concept depth and assessment blueprint readiness

Baseline: Phase 18.7B.3 commit 534a3b603eccd1b40f0a47069d40c1f4a0e17614. CI 46242622251 passed all gates. It verified 471 active questions, zero short solution/rationale flags, 34 single-question concepts and 119 concepts below three.

## Academic depth
Add 85 original scored questions: Mathematics 17 MCQ, Physics 21 MCQ + 15 exact integer, Chemistry 25 MCQ + 7 exact integer. Each of the 34 verified single-question concepts receives two questions at its missing author-assigned difficulty levels. All 17 Mathematics concepts with two questions receive one additional item. Expected active inventory: 556 questions, 180 lessons, 205 concepts, 54 mapped units; no single-question concepts, 68 concepts below three, no Mathematics concept below three. Readback verifies 85 distinct IDs and stems, valid answer/label screens and diagnostic MCQ rationales. Existing questions and lessons unmodified. Add explicit expected-answer tests for all 85 new items; older suites remain pinned to historical boundaries as appropriate.

## Assessment blueprint
Add chapter planner with available, balanced and single-difficulty mixes; greedy priority for new mapped concepts, response-type balance and difficulty variety. Available mode preserves maximum-count behavior; explicit difficulty quotas fail with visible shortfalls instead of padding. Export 54 internal six-question blueprints with two requested items per difficulty, actual IDs, coverage, missing concepts, response counts and shortfalls. These are authoring targets, not official exam weights.

## Full-paper readiness
Retain 2027 pattern: 20 MCQ and five exact integer numerical items per subject, 180/240 minute options and +4/-1/0 scoring. Add a mapped-unit coverage preference and explicit subject chapter coverage, uncovered chapters, selected concepts and difficulty distribution. Curate four related-question archetype groups (nine questions) and prevent multiple members per paper or across explicitly excluded prior timed tests. This is not exhaustive semantic equivalence certification. Count-only nonoverlapping paper capacity increases from three to four; actual deterministic construction of four disjoint 75-question papers is tested and reported in the academic inventory artifact. Greedy planning does not guarantee optimal packing or complete unit coverage. Memoize selection across timer and response updates.

## Verification
Added expected-answer, depth, 54 chapter blueprint, actual four-form construction and known-family exclusion tests; updated active inventory and browser regression expectations without changing historical batch tests; public mobile test covers chapter difficulty and mapped-paper coverage. CI pending on this candidate. See [machine-readable evidence](evidence/EDX_18_7B_4_JEE_DEPTH_BLUEPRINTS.json).

## Release gates
68 remaining two-question concepts still need expansion to reach the internal three-question minimum. No official 2027 subtopic completeness, faculty certification, independent formula/model/lesson review, comprehensive semantic-family audit or calibrated difficulty claim. No production deployment or merge.
