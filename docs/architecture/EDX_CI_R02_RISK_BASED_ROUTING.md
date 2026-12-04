# CI-R02 — Risk-based routing pilot

Extends PR #231. Disabled by default. Activate repository variable EDX_SELECTIVE_CI=enabled only after independent policy review, native required-check protection on main, and exact-head full CI acceptance. The branch API must report protected main at the exact PR base; this runtime check alone does not prove required checks are correctly configured.

## Profiles
- Documentation: modification of README.md only; diff whitespace and routing policy tests.
- Standalone cloud preflight: modifications confined to the reviewed script, its fixture test, and companion document; script must be modified. Syntax and existing fixture tests run without production credentials.
- Full: every other change, structural or workflow changes, dependency and policy changes, shared code, authentication, IAM configuration, security rules, fork, unavailable evidence, base drift, unprotected main, push, schedule, dispatch, disabled pilot. Initial introduction of the cloud workflow/script remains full.

The three broad workflows keep their triggers, job identities and original full commands. EDX runs focused tests when selected. Existing specialist workflows, exact-head merge gate, manual reusable releases and artifact integrity checks remain unchanged. No production release authority.

## Proposed release policy
Routine isolated Hosting changes: affected build/tests, exact verified artifact, rollback readiness and post-deployment smoke. Functional changes: affected integration tests, preview as warranted. Auth/rules/IAM/migrations/shared changes: comprehensive affected-system verification, explicit review and controlled rollout when supported. Canaries are risk-dependent, not a universal requirement. Specific publication/security/owner controls stay intact. This pilot does not modify deployment or canary scripts. Scheduled regression and artifact promotion require review of actual deployment entry points; avoid adding redundant nightly workload before selective cutover.

## Acceptance and rollback
Run full exact-head CI on this CI-changing PR; inspect preserved commands and conditions, actionlint, review allowlist against dependencies. Confirm native required checks and strict current-main policy in GitHub UI. Activate only after approval on a controlled PR, compare focused/full evidence, and verify mixed changes remain full. Test cloud profile only after the original workflow is reviewed and merged. Disable the variable and rerun full verification on uncertainty. Never treat focused checks as deployment authorization.
