# EDX 24.2 — Unified provisional release handoff

AP 22B.11A now feeds the Phase 24 release architecture. This branch derives from Phase 24.1 exact head 5cc2b13852b62725be1fcf787f7274e96d84545d (PR 122). It does not modify the foundation branch, AP branch, main or any other programme source branch.

Default six-programme manifest and registry remain unchanged. An explicit provisional release overlay selects AP exact head 7fd0a212831b34b7ae9ba8420c37a157e007b14b, descendant of accepted AP 22B.10B ee2e3172e75b76cc20c20d5edbbad04bf0a23a5a (CI 46253524088). Latest AP CI 46255009718 and 46255009970 failed without steps or artifacts. Phase 24.1 CI 46254324515 and 46254324752 also failed without job-step data. Do not infer any of those new heads passed.

The opt-in mode verifies the overlay, pinned input ancestry, existing six-source integration and unchanged programme blobs. Only after the source rehearsal tests and platform/review/public builds pass, it creates an AP student subtree and assembles it onto the freshly built combined source public baseline using the AP handoff's verification scripts. The manifest records the actual synthetic combined source head and foundation head alongside the pinned JEE/AP inputs. Output is separate from the disposable source worktree. No relaxed default registry, no faculty certification and no deployment credentials.

Expected public candidate: JEE Main + AP EAPCET, 321 total routes, 185 indexable (8 AP indexable and 129 AP noindex). NEET, JEE Advanced, TG EAPCET and School STEM remain review-only pending their own explicit release overlays and acceptance; not promoted merely by source integration. Faculty evidence stays excluded. AP access is provisional historical self-study only; no 2027 alignment or independent faculty approval asserted.

## Local recovery

On the repository checkout, Node 22.22.1, clean tracked files:

```sh
git fetch origin
git switch dev/edx-24-2-provisional-release
git pull --ff-only
bash scripts/rehearse-unified-provisional.sh
```

This is the common acceptance runner: six-source assembly, tests, build, AP overlay, digest and route checks, demo Hosting and AP/JEE browser journeys. No production access. It prints the temporary evidence directory, preserves output and logs and copies final manifests into release-evidence/ if successful. No screenshots requested by the new runner. Retain the evidence on failure; do not bypass unexpected merge conflicts or source-preservation checks. Exact-head CI must be reviewed; no execution verified at authoring.

## Remaining gates

Validate the combined artifact in the live Academy inventory read-only preflight (AP handoff script), confirm that it preserves every current live programme and indexed route, then validate an authenticated Firebase preview channel before promoting that exact tested version. Review Hosting configuration, rollback reference, and production identity. Production promotion and Search Console validation have not occurred. Do not deploy the AP subtree or older JEE-only base independently. Any live content absent from the unified candidate blocks release until reconciled. Continue other programme release increments under Phase 24, not separate Firebase deployment paths.
