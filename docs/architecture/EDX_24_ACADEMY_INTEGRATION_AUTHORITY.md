# Phase 24 — Academy integration and release authority

Decision recorded 2026-11-29: the owner agreed that Phase 24 is the single controlling integration stream for all Tiny Steps Academy development. This supersedes independent programme-to-main release paths, not programme development ownership. It does not itself authorize publication of unapproved academic material or waive any existing gate.

## Ownership and scope

Phases 18 (JEE Main), 19 (NEET UG), 20 (JEE Advanced), 22A (TG EAPCET), 22B (AP EAPCET), and 23 (School STEM) retain their academic development branches, scoped tests and review artifacts. Phase 24 alone coordinates combined Academy source integration, canonical navigation and route registry, main synchronization, Firebase Hosting release and rollback. Other products, including Admissions, retain their own release authority. Separate expiring review channels are permissible for owner review, not independent live releases. No direct programme-to-main merge or live Academy Hosting deployment from an individual programme workstream.

## Controlling workstream

At decision time: existing Phase 24 draft PR #133 targets main from dev/edx-24-2-provisional-release. Main is 75a4225458c84b65de2a5dbdd0b8754d0efb0940 (JEE Advanced 20.10C.5 included; CI 46257730881 passed). Phase 24 pre-decision head is 218c9f6192e76f8704173ba1dffd8240810d2d04. This is not a combined six-programme source tree; earlier pinned rehearsal inputs are historical evidence, not the current integration manifest. Do not overwrite or retroactively approve those records. The next integration increment must refresh exact programme heads and passing check evidence, including any newly advanced branches, and explicitly reconcile ancestry with the latest main. Use PR #133 as the controlling main-target handoff; if a replacement combined integration branch/PR is technically necessary, document its succession and retire the obsolete main-target handoff only after the replacement is established. Do not create competing main-target release PRs.

## Handoff and release gates

1. Programme owners hand off exact immutable commits, CI runs, academic inventory/review status, route changes, known limitations and migration/rollback implications. Keep the source branches intact.
2. Phase 24 freezes a six-programme manifest against current main, materializes a combined source candidate, resolves shared-file conflicts explicitly and checks programme-source preservation. Do not advance main from a stale baseline, force-push, overwrite other programme changes or weaken release controls to make checks pass.
3. Reconcile shared academic identity, inventory and test expectations with actual integrated evidence. Resolve the 18 failures recorded in unified rehearsal 46255954569 (562/580 passed), including NEET shared-bank counts/allocations and Advanced build leak guard. These are historical findings; rerun to establish current exact failures.
4. Verify the exact combined head: all required CI, builds, scoring and academic evidence checks, cross-programme browser journeys, responsive/accessibility checks and production artifact route/sitemap/security validation. Independently confirm source and public release scope. Draft academic content and faculty-only assets remain excluded unless an explicit, accurate provisional student-facing scope is separately authorized and its safeguards verified.
5. Compare the candidate with actual live Hosting inventory; preserve existing live programmes and indexed routes, verify project/site and Hosting-only configuration, record rollback version, deploy an expiring unified preview and validate the exact artifact. No unapproved live release.
6. After acceptance and owner authorization, merge the one verified combined candidate to main with an ancestry/expected-head check; promote the exact verified Hosting artifact to tiny-steps-academy-7a886 for academy.tinystepslearning.com. Recheck live navigation, deep links, mobile, cache/security headers, sitemap and indexed-route preservation. Roll back on material regression. Record exact main SHA, artifact digest, Hosting version, release scope and evidence.

## Immediate next increment

Phase 24.3 — Unified main reconciliation, cross-programme academic inventory remediation and consolidated release acceptance. Refresh latest six programme inputs, reconcile current main and any concurrent programme integration branches, materialize the combined candidate, resolve known conflicts and test failures. Do not represent source inclusion, CI success or noindex as faculty approval, official syllabus certification, or authentication. The existing provisional overlay currently covers JEE Main and AP EAPCET only; all other programme promotion requires separate scope acceptance under this same controlling stream.

This document records the coordination decision. It does not modify GitHub branch protection, enforce the policy via CI, merge main, or deploy Firebase.
