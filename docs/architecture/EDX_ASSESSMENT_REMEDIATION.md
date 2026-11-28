# EDX assessment remediation — Phase 12.7
Audit baseline 516c37ed954090f7b2be2e6260280f76699a9969; integrated run 46194943023 passed. No production access assumed. Each increment requires unit/build/browser verification and hosting review approval.

| Finding | Action | Gate |
|---|---|---|
| A01 | Preserve active practice request; block concurrent practice/timed starts; warn on unload | 12.7A candidate browser checks |
| A02 | Automatically submit saved practice answers on expiry, like timed tests | 12.7A candidate browser checks |
| A06 | Immutable result question metadata, marking rules and reconciliation | 12.7B |
| A07 | Use compatible version/revision evidence, remove hardcoded version 1 assumption | 12.7B |
| A08 | Historical reporting from result snapshots, not mutable catalogue | 12.7B |
| A09 | Indexed current revision lookup and discovery, benchmark realistic workloads | 12.7C |
| Regression | Integrated lifecycle, scoring, version, mobile and release audit | 12.7D |
| A03 | Server-only answer keys, separate student-safe question projections | Production backend gate |
| A04 | Authenticated, server-authoritative attempts, deadlines, scoring, concurrency and idempotent submissions | Production backend gate |
| A05 | Durable scoped assessment and learning records; retention, recovery and migration tests | Production backend gate |
| A10 | Faculty difficulty labels and empirical calibration after sufficient validated data | Academic gate |
| A11 | Current-cycle syllabus reconciliation and authenticated independent faculty review | Academic gate |

12.7A: intra-app navigation retains active attempt; a replacement request redirects to the existing practice without remount. One active assessment across both local workspaces. Browser beforeunload warning is best effort only; reload/tab close still resets all local data. Practice expiry submits saved responses when the page is executing, including while hidden; background throttling and tab closure are not durable/server-authoritative deadlines. Scoring unchanged. Browser smoke uses controlled clock, checks saved response protection, cross-workspace exclusion, automatic submission, one recorded session and normal next-set preparation. No persistent data or production deployments. Do not consider A03–A05 or A10–A11 closed.

Scope decision (2026-11-29): user explicitly accepts reset on refresh/tab closure for temporary practice. A05 is accepted behaviour for this review application; do not introduce browser storage, persistence, recovery or beforeunload prompts. A03/A04 are production-only considerations if formal assessments are ever commissioned, not required to continue local practice. Keep implementation small. Browser test clock installed before navigation so engine uses simulated time; pending reverification.

12.7B: add question metadata and section marking rule to the existing result row, reuse it for diagnostics and performance, and share a single current-reference comparison for prerequisite/revision recommendations. The fixed review catalogue is seeded once per browser page; separate local attempt engines share it, not their attempt state. No new database, storage, service, or recovery mechanism. A06–A08 candidate tests added; approval depends on baseline and integrated CI.

12.7C: reuse the ContentLibrary's existing ID map to retrieve current revisions; discovery reads only current records, never full audit history. The fixed review catalogue is projected once per page, not on timer ticks. No extra cache infrastructure or persistent state. Preserve approval/version checks and detached read results. Synthetic regression covers 1,000 added questions and 30 saved responses; timing is diagnostic only (no hardware-dependent gate or production capacity claim). Pending integrated CI.
