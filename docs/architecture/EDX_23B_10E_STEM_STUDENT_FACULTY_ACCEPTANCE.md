# EDX 23B.10E — Student experience and controlled academic acceptance preparation

## Verified baseline and isolation
Phase 23B.10D exact head e176e8d47c297e76fef5120e3ec8a1426ed7c1ca, run 46252752661, job 141314477916 completed successfully. Continue on dev/edx-23b6-stem-completion, draft PR #82. No public route promotion, merge, deployment, new persistence or dependencies.

## Student experience
Scoped responsive student workspace with class-specific inventory summary, concept-first ordering, five keyboard-operable focus/scroll navigation controls, combined grade/strand/chapter/text search, live result count, empty-state recovery, optional individual lesson view and next/previous navigation. Retain the default all-matching view for compatibility with existing workflows. Technical quality evidence is moved after learning/practice/revision/checkpoints. Worked examples and investigations receive separate visual treatments; practice has a labelled native progress indicator and existing feedback. Focus visibility, minimum control sizing and reduced-motion CSS are added. Existing scoring, question IDs and counts, free untimed practice, session-only revision and absence of persistent student data are preserved. Filter changes can unmount lessons and reset their local answers; this limitation is stated in the interface. Full manual keyboard, screen-reader, contrast and visual acceptance is not established by code changes.

## Academic quality screening
Added bounded exact rational arithmetic for simple number, decimal, fraction, multiplication and division options with identical units; no arbitrary code evaluation. Same-chapter MCQs with matching keyed answer strings and token-set Jaccard similarity >=0.70 (minimum six tokens) are flagged for triage. This is not general mathematical equivalence, semantic duplicate detection or empirical distractor calibration. Source-literal extraction screened 809 MCQ tuples and identified three redundant numerical distractor groups: equivalent divisions in the decimal scaling question, equivalent fractions in the fraction-product question, and equivalent wrong cake-sharing fractions. Replaced redundant distractors and improved explanations without changing keyed answers or IDs. Prime-factorisation expressions intentionally share products while differing in factorisation form; do not automatically delete them. The runtime screen covers all 986 authored items, with numeric/lexical checks applied to 858 MCQs; its complete output requires exact-head runtime verification.

## Faculty acceptance handoff
49 chapter review packages contain chapter identity, source tier, supplementary evidence where present, 150 lesson IDs, 986 assessment IDs and relevant screening candidates. All faculty statuses are pending. Reviewers must verify original textbook edition and section correspondence, selected-versus-enrichment boundaries, age appropriateness, examples, investigation safety, scientific visuals, answer keys, worked reasoning, distractor plausibility, and written rubrics. Each disposition should include reviewer name/subject, candidate commit, chapter and specific item/lesson IDs, date, finding, remediation or accepted rationale, and explicit approval. Record actual decisions externally; no unsigned status or UI control may imply authorization. Separate assessment-quality gate added.

## Outstanding sources and permissions
Reattempted primary NCERT gegp2ps.pdf and fegp109.pdf on 29 November 2026: both returned HTTP 502. No primary status upgraded. 35 topic-level checked and 14 supplementary-correlated primary provisional slots remain. NCERT publication permissions and source-link/content rights require a separate documented review; original Academy resources are not a claim of permission to reproduce NCERT books.

## Controlled release protocol
1. Verify exact candidate CI, including the public-only build and isolation.
2. Reconcile textbook edition/section and competency coverage; dispose of all primary provisional references, including enrichment caveats.
3. Obtain documented subject-faculty approval and resolve or accept all flagged distractors/overlaps. Record authorisation against exact reviewed content.
4. Conduct independent desktop/mobile review (including 390px and 1440px), keyboard-only navigation, screen reader, zoom/reflow, contrast and reduced motion. Inspect 21 visuals and representative assessment/revision paths. Record actual results, not inferred WCAG conformance.
5. Confirm content rights, review the search/indexing and public-route plan separately, obtain owner approval; only then authorize public release in a separate change. No implicit merge or deployment.
6. Preserve rollback candidate and verify production after explicitly authorised deployment.

Tests added for grade isolation, filter composition, rational equivalence, repaired choices, full review manifest and release isolation. Browser checks exercise keyboard navigation, focus, search, empty state, single lesson progress, next lesson and faculty package counts. Fresh exact-head CI required.
