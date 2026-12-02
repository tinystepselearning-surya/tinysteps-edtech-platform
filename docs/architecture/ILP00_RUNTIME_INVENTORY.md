# ILP00-B — Runtime inventory and focused baseline preparation

2026-12-02 | Parent: [ILP00 baseline audit](ILP00_BASELINE_AUDIT.md) | [Master ledger](ILP_MASTER_EXECUTION_PLAN.md)
Status: in progress. Audit tooling implemented, CI verification pending. No production changes.

## Verified runtime evidence from existing exact-main CI

EdTech main remains 192b0cf0e4b6674bf31d50b8321176f3dcd5ca2c; English main remains c88536d42ee56b3e07c1a0fcbb1a10c41dcfd728 at observation. Read actual job log 142347839797 of [EDX run 46560910308](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/actions/runs/46560910308). It executed the existing academic inventory and reported:

| Metric | Runtime result |
| --- | ---: |
| JEE Main historical draft lessons | 180 |
| Questions | 628 |
| Units | 54 |
| Concepts | 205 |
| Concepts with lessons and questions (each) | 205 |
| Concepts below three questions | 0 |
| Concepts without dedicated lesson | 95 |
| Registered JEE Main models | 23 |
| Units with registered models | 20 |
| Units without registered models | 34 |
| Guided experiments | 16 |
| Unit tests passed | 897 / 897 |

Inventory SHA256 d67c071491b779d51400a07f71a63fbc9c654b1b9deb93195eefb98407a64b74. These are historical technical inventory counts, not proof of academic approval, current syllabus coverage or distinct ILP activities. 34/54 units lack a registered model; prioritize educationally useful coverage, not a mandatory simulation for each unit.

At observation, [original plan run 46818207174](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/actions/runs/46818207174) completed success, [baseline ledger run 46818824519](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/actions/runs/46818824519) in progress. A successful full unified student build on parallel R06 commit d32c72dd0d5b6a33c16b801f89beccefe5f828ba ([run 46818367138](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/actions/runs/46818367138)) is not exact ILP baseline evidence. Do not merge R06 from this branch or transfer its results. The pinned unified build script enforces 786 routes, all indexable, 135 TG guides, six programme entries, and states Classes 6–7 available, Classes 8–10 planned; these are source assertions, not an independently observed generated manifest at this checkpoint. The existing academic evidence flags current-cycle and independent faculty approval pending.

## New repeatable inventory tooling

- scripts/ilp-academy-baseline.mjs imports actual source registries rather than regex-counting text. Maps JEE Main models to chapter and concept route associations, guided experiments and lesson IDs; maps Advanced models to chapter/lab entries; enumerates school lessons by grade, subject, model key and question count. Reports duplicate IDs and missing links rather than silently discarding them.
- Optional unified manifest input checks mode, exact SHA, path structure, hashes in manifest metadata, route/indexability counts and programme entry presence. It reports candidate membership separately from base-public registry membership. It does not verify file bytes or live URLs; existing search-release validation remains required. Source-only run marks candidate membership unknown.
- tests/ilp-academy-baseline.test.mjs exercises real registry invariants, manifest rejection and missing-route reporting. Existing npm test glob includes this test. Changes to scripts/tests trigger the existing unified student verification workflow and EDX verification; no new deployment workflow.
- No React UI, dependency, lockfile, routes, Firebase or English production files modified. New source script is audit-only and produces local release-evidence/ilp-academy-baseline.json when explicitly invoked.

## Reproduction (owner Mac or authorised non-deploy runner)

Use isolated worktree at approved exact candidate, pinned Node from .nvmrc, locked install, no credentials. Run:

```sh
npm ci --ignore-scripts --no-fund --no-audit
node --test tests/ilp-academy-baseline.test.mjs
node scripts/ilp-academy-baseline.mjs
node scripts/build-academy-unified-public.mjs
A=release-evidence/academy-unified-public
node scripts/search-release.mjs validate academy "$A/site" "$A/manifest.json" "$A/firebase.unified-public.json" "$A/search-report.json"
node scripts/ilp-academy-baseline.mjs "$A/manifest.json"
```

The unified builder requires a new output directory; use an isolated fresh worktree or existing approved release procedure. Capture report and exact CI candidate SHA, not stale output. Run existing Chromium/WebKit unified smoke via established workflow. No deployment command.

English baseline: focused workflow already exists (.github/workflows/free-visual-spelling-game-gate.yml); no exact-main focused run observed in the retrieved main-SHA workflow list. Do not rerun stale PR and claim current baseline. On isolated English checkout at c88536d42ee56b3e07c1a0fcbb1a10c41dcfd728, use pinned Node 22.22.1 and npm ci, npm run typecheck, focused Vitest suites listed in workflow, then Playwright Chromium and WebKit tests/free-visual-spelling-focus.spec.ts. Review actual public game registry, content imports and guest mode; collect no-audio/no-backend network observations, canonical and focus regressions. No English repository changes or production writes.

## Audit disposition and next step

ILP00-B.1 partially advanced: actual historical main CI inventory recovered; new repeatable registry and optional candidate audit implemented; execution output, actual school grade counts, generated full manifest and English runtime inventory still pending.
ILP00-B.2 partially advanced: main EDX 897/897 tests observed; exact candidate CI/new audit tests and current focused English checks pending.
ILP00-B.3 remains pending: manual screen-reader/device performance evidence and guest/audio/auth/security audit.
ILP00-C remains pending. ILP01 not started. No newly completed ILP increment.

Local container attempted read-only Git remote access but DNS/network unavailable and Node version 22.16.0 differs from pinned 22.22.1. No claim of local runtime tests. GitHub CI is the applicable execution environment; verify latest head before recording pass. The new code and tests must be reviewed and fixed if CI reveals pre-existing or new issues. Record observed results in the ledger, including failures, without weakening gates.
