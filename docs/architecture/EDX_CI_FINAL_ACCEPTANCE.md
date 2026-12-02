# CI optimisation — measured evidence and acceptance hold

Inspection: 3 December 2026 IST (GitHub run timestamps UTC). Repository: tinystepselearning-surya/tinysteps-edtech-platform. Baseline PR 229 head cdd19177d938e690d71ec16ec0ee9ba8ad9d3589. Observed optimised PR 231 head 3ab597a6db8e5e7224c4ca27b957ac7de2561258; current main at inspection e74400816f8635ca3c5db917fae40124e635e051. This report is not merge or deployment approval.

## Measured job durations (seconds, excluding queue)

| Workflow | Baseline run | Baseline seconds | Optimised run | Optimised seconds |
|---|---:|---:|---:|---:|
| Academy unified Hosting | 46918583323 | 1523 | 46941627853 | 723 |
| Admissions Auth/Firestore | 46918583346 | 656 | 46941627702 | 318 |
| Academy responsive | 46918582789 | 265 | 46941627776 | 126 |
| Admissions Hosting | 46918582700 | 235 | 46941627710 | 154 |
| Admissions integrated emulator | 46918583302 | 290 | 46941627686 | 175 |
| EDX | 46918582690 | 315 | 46941627979 | 301 |
| TG EAPCET search | 46918583062 | 23 | 46941628205 | 31 |
| Total | | 3307 | | 1828 |

Observed reduction: 1479s = 24.65 minutes = 44.7233%. Baseline 55.1167 minutes; optimised 30.4667 minutes for these seven corresponding workflows. All 15 optimised PR workflows (16 jobs) passed; 2673 seconds = 44.55 runner minutes including eight additional workflows (845s). The complete earlier cohort registered at 18:33:32Z and last completion updated at 18:46:02Z (12m30s elapsed from registration; not pure runner time). Different source revisions, scope, runner conditions and cache state; not causal or controlled same-SHA benchmarking. No selective execution or cross-run build elimination active. Actual costs depend on plan and billable rounding.

Key setup observations: Academy unified setup 1350s to 104s, Admissions Auth browser provisioning 378s to 40s, Admissions Hosting browser dependencies 133s to 26s. Log proves Firestore cache restore and verified-cache-hit (0.055s checksum validation, restore step 6s); root npm cache hits also recorded. Mirror step command text alone does not prove mirror replacement occurred; no causal credit assigned. Remaining Academy unified browser step 537s of 723s (~74%). Do not remove or shorten academic/layout/security tests. Prior serial Auth emulator run 301s (13 backend 161s, browser setup+5 sessions 98s); exact-head paired parallel timing not yet available.

## Audit layer A — functional, security and coverage

- Compared actual main against branch head e76aae6: 32 files, all CI helpers/workflows or CI-specific documentation, no application, curriculum, Firebase production configuration or security rules changes. All existing workflow test commands retained; original exact-head checkout expressions only extended for manual events; emulator evidence condition extended only for explicitly benchmarked backend mode. All 19 original workflows retained. Inspected AGENTS.md and latest EDX_ENGINEERING_SEARCH_PUBLICATION_STANDARD.md; existing shared final Hosting/search and Top 10 learner-question checks remain.
- Batch 6 all 15 PR runs passed, including original EDX, security/emulator, browser and full-learning verification. No evidence from this earlier commit establishes Batch 7–10 success. At initial inspection exact e76aae6 had zero check runs and no repository-wide exact-head workflow records. Earlier successful artifacts are not deployment approval.
- GitHub main reports protected=false, required checks off, no rulesets. Detailed protection API 403; no settings write action. Branch must remain draft. Independent review of workflow changes remains required.

## Audit layer B — performance, artifact integrity and release architecture

Downloaded actual GitHub ZIPs and independently recomputed their archive SHA-256, inventory and every file hash. Verified metadata digests, same repository/run/attempt/source, candidate mode, Hosting target and robots/sitemap digests; producer log descriptor digests matched independently computed hashes.

| Candidate | Artifact ID | Producer run | Files | Indexable routes |
|---|---:|---:|---:|---:|
| Academy | 15638544363 | 46941627853 | 844 | 786 |
| Academy full learning | 15638483375 | 46941627853 | 853 | 787 |
| Admissions | 15637877743 | 46941627710 | 69 | 33 |

1,766 files verified, zero missing, extra, duplicate, unsafe or mismatched entries. Archive digests respectively 6b26d86aa7c36d2186f9b2802210c92fef18ca7e12625e2b956ecc93249894ba, 09b920a0f2a341cfd94edba39315c989db6337e634cf0faa52b7540a847be131, ff4d1c256711c3ecf8ad510bdb0752821ab6ab5e7c2640d4474ff74e803c198a. Descriptor digests afdeb2fc60fd3dcbd956b6a0ed41c802bb3b392a23ef5e86a2ab5e68d3e6b96a, 9d931a257a60b0f3dac7cd601dad2c885e47059b1b504bee84d32586982b02d8, 7b87cdd9f8eebb0175bee5815a32f06eb26704e7052bbd60f874791ab9436013. All deployAuthorized false. Independent archive audit did not rerun the complete Node search validator or browser suite; original producer checks passed. Same-run consumer job unverified.

### Gate corrections
- Capture actual EDX checkout/tree and require same head tree, not just matching workflow metadata. Reject malformed/ambiguous exact-head PR records and mismatched run attempt, base and repository identity. Verify remote main ref at start/end. Eight local tests passed, exact tested blob hashes retained.
- Current gate is point-in-time. Later reruns require gate reevaluation. PR authors can change gate policy; require independent review. At 40s bounded polling the gate may need rerun after slower suites finish; avoid indefinite billed polling. No automation claims to enforce protection yet.
- GitHub manual dispatch requires default-branch workflow registration; current manual-only pilots are not on main. A reviewed opt-in PR or isolated staging entry point is needed for premerge end-to-end execution. No connector dispatch/branch administration action available. Do not merge simply to unlock testing.

## Remaining acceptance gates

- [ ] Latest corrected-head PR verification, including control-plane tests and merge evidence. Verify actual CI registration and fix any failure; do not rerun stale heads.
- [ ] Runtime proof of manual/reusable coordinator and same-run artifact consumer, with all three variants and unchanged coverage.
- [ ] Same-source, comparable cache-state serial/parallel benchmark: report critical path, queue and summed runner time separately; retain serial by default until net benefit is established.
- [ ] Test development-only cancellation on superseded draft commit; protected workflow and ready PR evidence unchanged.
- [ ] Independent approval of CI policy and activation of main required checks/strict ancestry protection by administrator; confirm rule is active.
- [ ] Only then assess selective execution / removing redundant builds. No broad path filters or original verification commands removed yet. Reconcile current main again before merge.

Status: measured improvements and partial acceptance evidence; release hold. No main merge or Firebase deployment.


## Current acceptance policy — stable core (supersedes earlier experimental holds)

Mandatory engineering acceptance for normal PRs: current main ancestry, exact-head successful applicable PR CI, successful EDX aggregate gate, unchanged security/publication requirements, and review of material architecture/security changes. Production deployment remains separately owner-authorized. GitHub branch protection is recommended and requires an administrator; a green workflow is not native enforcement. Until native protection exists, the operator must verify current main, exact PR head, latest successful applicable workflows and the EDX gate immediately before merge, including after any rerun. Do not bypass failed checks. Do not activate selective workflow skipping or automated merging without independent policy review and appropriate native protection.

Manual recovery is an emergency operator tool, not a routine PR prerequisite. Read-only recovery and 11 fixture tests passed on the isolated pilot; actual workflow_dispatch remains unverified until default-branch registration and an eligible recovery need. Do not dispatch successful/active runs to demonstrate recovery. Reusable scoped release and three same-run artifact consumers passed the isolated push-only pilot; actual manual dispatch is not claimed tested. Serial remains default; parallel benchmark is opt-in (323s serial, 195s critical path, 352s combined emulator time). Automatic cancellation/concurrency replacement is deferred and disabled in all normal workflows; six preview workflows retain ready-for-review triggering and existing checks. A future cancellation experiment is separate work, not a condition of this stable-core release. Earlier experimental prerequisites are superseded by this policy; historical evidence remains historical. No academic/security/release hold is waived. This policy is not merge or deployment authorization.
