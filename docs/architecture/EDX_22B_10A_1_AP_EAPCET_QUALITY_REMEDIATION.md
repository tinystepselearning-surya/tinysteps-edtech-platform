# EDX 22B.10A.1 — academic remediation and incremental release preparation

## Verified baseline
PR #46 dev/edx-22b-ap-eapcet, audited commit 485c90270326d3c72fb46b5da3be2b4586972f25; workflow 46239414934 passed, 239/239 repository tests. Current official search 2026-11-29 found the 2026 APSCHE cycle, not verified 2027 material. The official source URLs are those in the existing crosswalk. Reviewed specific source pages in both PDFs (one-based PDF page numbers), not all clauses.

## Implemented
Five existing items revised with stable IDs: math-019 repeated factor, mock-math-014 irreducible factor, bot-021 ecological carbon fixation in place of misplaced trophic flow, revision-q-065 calcium biological role replacing duplicate chlorophyll fact, phys-003 straight-line displacement in place of circular motion. No change in 495 operational review-bank count. Existing IDs identify revised content, not immutable versions; the new content fingerprint is mandatory for future evidence, and previous local sessions are not persistent.

Ten additional original candidate items (two per subject) are in a separate quality-gap draft file, not the existing interactive or mock bank. Specific historical subtopics: distinct factors and power series; banked road and restitution; weight-average molar mass and dispersity; plasmolysis and enzyme saturation; renin regulation and passive immunity. All have per-option explanations and exact historical page anchors. Six existing items also have exact historical page anchors. 16 mapped question records, not a complete clause registry or proof that all their clauses are fully assessed. 505 candidate inventory (162 Maths, 92 Physics, 87 Chemistry, 82 Botany, 82 Zoology).

19 existing items (13 starter, five replacements and number-average polymer mass) have explicit assistant re-derivation and all-option explanations; 11 of 13 starter items have proposed existing-cluster mappings, two determinant items need finer cluster reconciliation. The 13 source records remain untagged; proposed mappings do not alter historical source. New 10 author-checked drafts are separate from assistant re-derivations. 476 existing items still lack explicit answer review records. No independent faculty approval or exhaustive distractor or semantic duplicate audit has occurred. All 505 remain pending faculty and semantic review. One known cross-subject semantic repeat removed from the existing bank; additional cross-programme comparison and semantic review remain outstanding.

The committed JSON audit confirmed 505 distinct IDs and normalized stems, no malformed options/indices/empty solutions, no stale sample snapshots, no out-of-range new source anchors. Structural checks are not academic verification. Five regression tests cover register accounting, selected numerical re-computation, all-option explanations, stale review rejection and no publication bypass. Integrated CI pending.

## Review packets and progressive release
ap-eapcet-quality.mjs creates a per-item SHA-256 content fingerprint, assistant check status, faculty and semantic status, historical clause/page link where available and per-heading review queue. It creates per-subject or explicit item-ID work packets. No synthetic approval, no authorization, no modification to the live publication allowlist or current hard-held AP route plan.

Local commands (Node 22.22.1, npm ci):
```sh
node scripts/ap-eapcet-quality-audit.mjs
node scripts/ap-eapcet-quality-audit.mjs --subject mathematics > ap-mathematics-internal-review.json
```
Available subjects mathematics, physics, chemistry, botany, zoology. Output contains keys/solutions; keep private.

Proposed release sequence: faculty review an identified batch against exact fingerprints and source clauses; remediate and re-review revisions; verify original value and semantic distinctness against other programmes; mark specific assets and dependent page content approved through authenticated evidence; check the static page and technical gates; owner approves the individual release set. Historical 2026-labelled resources may be considered separately from current-year claims, but this requires a separately approved publication policy (existing 2027 hard hold remains intact). Do not require unrelated chapters to be complete before a substantively complete batch is considered. For public secure exams, further delivery/security gates apply. No merge, production deployment, public release, or indexing request made.

## Next
Continue 22B.10A.2 across the 476 unreviewed baseline questions with genuine independent faculty review, all-option rationales, exact clause inventory and semantic comparison. Build chapter depth in parallel as separate batches. No claim that 22B.10A is complete.
