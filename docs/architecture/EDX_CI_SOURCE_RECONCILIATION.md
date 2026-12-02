# CI/CD batch 10B — explicit Academy source reconciliation

PR #231, 2026-12-03 IST. Candidate verification only; no publication, merge or deployment authorization.

## Finding
Both exact-head f28de09 Academy rehearsal jobs stopped at the R06 successor main assertion (runs 46955870594 and 46955869778). Historical baseline add8b36 differs from integrated main e868b1a. Main has 100 additional commits; API comparison reports 186 changed paths (interactive learning, GA01, tests and engineering standards). The optimisation candidate changes 45 paths relative to e868b1a, including one documentation whitespace correction. The original successor cannot be refreshed by replacing a SHA alone.

## Implementation
Keep the consolidated manifest, R06 successor, historical freeze, original programme ancestry, baseline tree and historical accepted-path checks intact. When an explicit CI reconciliation exists, replace the obsolete final successor-delta check with three exact Git deltas: historical baseline to current main, current main to immutable reviewed candidate, reviewed candidate to new rehearsal HEAD. Verify both new pinned trees and ancestry, reject duplicate/malformed inventories, and preserve the no-publication/no-deployment contract. Without the reconciliation the original strict main and candidate checks apply. Existing builds, regressions, search acceptance and browser rehearsals remain mandatory.

The manifest records exact commit/tree identities and the two API path inventories; Git verifies their completeness on the actual runner. The five followup paths comprise this manifest, guard, integration, test and this note. This is source identity evidence, not academic, security or production approval of all upstream changes. The integrated rehearsal must pass before acceptance.

## Maintenance and validation
A changed main or additional candidate path stops the rehearsal. Do not automatically regenerate approval from live diff or disable guards. Review the new main and candidate, then explicitly update or supersede the reconciliation using exact Git tree and path evidence; a durable general release lifecycle redesign remains a separate review. This is a narrow chained reconciliation, not a permission to merge arbitrary concurrent changes.

Five real-Git fixture tests passed locally under Node 22.16.0 before commit. Remote exact-head application integration, full suite, browser and recovery acceptance remain outstanding. No new routes, application or security policy changes, production resources or workflow YAML changes in this increment.

## Batch 10C — concurrent R01 main integration

At exact head 0f7ffe6, 19 of 20 workflows succeeded; EDX core verification passed and its gate blocked while Academy Hosting and TG visuals were running. Both later succeeded. Before retry, remote main advanced to 14d0490 (five commits, seven paths). Preserve the six upstream-only files byte-for-byte and incorporate the single upstream workflow command extension for programme-question-priorities tests into the existing optimisation workflow. The merge commit 33206205418df29da2063a799a5bdbeae5894743 is pinned by the refreshed reconciliation with exact tree and inventories. Fresh exact-head CI is mandatory; no previous success is transferred as new approval. No release permission, workflow gate removal or deployment. Actionlint and remote verification of the reconciled workflow remain pending.

## Batch 10D — bounded dependency observation in the EDX gate

On exact head 9dfdf63, EDX core passed and the gate failed solely because the independent Academy Hosting run was in progress (run 46962841099, gate job 143760702427). The previous implementation polled three times with 20-second sleeps, a 40-second observation window. Replace it with 30-second polls for at most 35 minutes and a 45-minute job timeout. Only missing registration and known unfinished states with null conclusions are waitable. Terminal failure, cancellation, malformed/ambiguous identity, unsuccessful EDX core, stale attempts or main/head drift remain blocking; timeout remains failure. Recheck PR and remote main before every observation and before acceptance. Keep original workflow applicability, exact-head/tree checks and no-deployment contract. Six isolated observer tests passed locally under Node 22.16.0; an additional integrated classification test and existing gate tests are required in fresh CI. No existing test or permission removed. Expand the reviewed reconciliation followup inventory only to the seven explicitly changed paths; historical and candidate pins remain unchanged. This is a bounded polling correction, not an event-driven coordinator; GitHub runner time can increase while waiting for specialists. Remote Actionlint and integrated CI acceptance remain pending.

## Stable-core acceptance scope

Disable unvalidated automatic cancellation in the six advisory/preview workflows, retain their original tests and event coverage, and require recovery and conservative concurrency contract tests in the unconditional EDX PR merge gate. Preserve historical source and reviewed candidate tree pins, with only these explicitly reviewed followup paths added. Manual dispatch, parallel acceleration and optional future cancellation experiments are not routine merge prerequisites. The existing exact-head, all-applicable-workflow, source-tree and no-deployment requirements remain unchanged. Fresh exact-head CI required; no merge or deployment authorized.
