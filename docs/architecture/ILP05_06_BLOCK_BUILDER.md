# ILP05-A / ILP06-A — Learning activity contract and first Block Builder preview

2026-12-02 | [Master ledger](ILP_MASTER_EXECUTION_PLAN.md)
Status: implemented isolated preview; exact candidate CI and academic/accessibility acceptance pending. No public routes, merge or deployment.

## Previous candidate evidence
At observation PR #189 head 347c371d2ff62b52ae3465c9f9fba025c8c75cd2: EDX run 46824608603 had successful npm test, build, advisory and initial emulator checks; unified run 46824608646 passed build, search and inventory steps; both remained in progress. Admissions 46824608611 completed success. Prior Canvas candidate 2e119de EDX/Admissions passed, unified still running. No result transferred to new head.

## Activity framework
packages/interactive-learning/activities/registry.ts defines versioned stable IDs, age range, objective, instructions, hints, explain prompt, model limitations, renderer and review/publication fields. Validates duplicate IDs and age/content/review metadata; publication fails closed unless recorded approval reference is provided. The approval reference is a metadata guard, not a reviewer authentication or release authorization system. Current registry is construction-specific v1; generic multi-subject renderer contracts, teacher/assessment adapters and curriculum mapping remain ILP05 follow-up. No learner scores, time pressure, accounts or writes.

## First preview and educational content
packages/interactive-learning/ui/BlockBuilder.tsx uses actual shared board, history, Canvas and pointer APIs. Place square, beam or plate in selected column/row; select via list or Canvas, drag existing blocks or move with buttons, turn, remove, undo/redo/reset. Canvas is supplemental to visible semantic board controls and textual position/orientation list. Feedback uses same deterministic state, not pixel positions. Hints are progressive and explicit check returns concept-specific feedback plus an explanation prompt. Correct solutions are not tied to one absolute grid position. Colours are labelled; no audio. Three authored draft activities:
- Free building (ages 4–8): shape occupation, space, independent exploration; no success score.
- Make a row (ages 4–6): three small squares in a horizontal contiguous row; accepts translated layouts, rejects gaps/wrong shape/count.
- Build a bigger square (ages 6–8): one beam and two small squares filling 2 × 2, accepts horizontal or vertical beam and different positions, rejects incorrect outline/piece count.

Age bands are proposed, not validated. Younger learners should use adult support and physical blocks. Flat grid does not simulate gravity, structural stability, balance or real engineering. Balance Lab and standalone Shape Builder remain full ILP06 scope; symbolic joint UI is not exposed yet; no claims of physics, curriculum alignment or learning outcome efficacy.

## Run locally (no deployment)
In an isolated checkout of the exact development candidate with pinned Node and npm ci:
```sh
npx --no-install vite apps/ilp-preview --host 127.0.0.1
```
Open local address printed by Vite. This preview is not in Academy's public release registry, has noindex metadata (not access control), no student information or authentication, no remote assets. Do not deploy it using Firebase. Local preview is a separate entry point, not a public programme link.

## Verification
tests/ilp-activities.test.mjs: identity/age/review gate, alternate valid solutions, invalid shapes and layouts, free exploration. Existing npm test/typecheck include these source files. scripts/ilp-block-builder-smoke.mjs builds actual React preview in temporary directory and runs it under emulator CSP with isolated Playwright fulfillment. Chromium/WebKit desktop 1440 and compact 390 touch-capable contexts: failed/successful checks, progressive hints, alternate native input, collision rejection, history invalidation, reset, free reflection, no overflow/network/CSP/browser error. Added to existing unified CI after complete Hosting smoke and prior ILP probes; evidence report outside site. No public Hosting artifact changes, no dependency changes. Manual screen reader, real-device touch, academic sign-off, broader activity schema and full release acceptance remain pending.

## Ledger
ILP05/06 prototype slices underway, not fully accepted. ILP00–04 outstanding gates remain. Next: verify exact head and remediate CI, expand age-appropriate guided construction/shape/balance and early STEM activities, then versioned English adapter pilot without altering its production contracts. 0/29 formal accepted phases.
