# EDX 22B.10B — AP EAPCET progressive student release and faculty workbench

## Release decision

Owner instruction: build faculty governance for future use, but make the current learning resources available progressively. This authorizes preparing a separate provisional self-study release, not representing historical content as verified 2027 content, authenticated faculty approval, official past questions, or secure examination delivery. The existing formal approval gate remains fail-closed. The 22B.10A.6 exact head 03e33a0d4765b2a785396046ea4daccf287152c5 passed CI run 46252380456.

## Student scope

- 545 unique original MCQs with worked solutions and choice explanations: 495 assistant-rederived baseline questions, 50 additional author-checked questions. Explanations keyed by option text survive option shuffling.
- 123 historical heading references, 246 recall cards and 10 authored AP lessons; not a complete concept-level lesson library.
- Subject/chapter filters, practice, adaptive revision, two 160-item question-ID-disjoint papers within each stream, timer, navigation, automatic submission when the active local session ticks past its deadline, and per-visit analytics. Mock inventory remains the 495 baseline questions; additional 50 are practice items only. Across-stream science overlap is possible.
- 136 static historical guides plus a student workspace at /ap-eapcet/practice/. Eight core programme/stream/guide pages are candidates for indexation; five subject and 123 chapter pages and interactive workspace remain noindex,follow pending unique-value/content-depth review. Canonical URLs match the Academy domain. No claim of search indexing or ranking; no inline JSON-LD added in this increment.
- Explicit provisional label, difficulty labels uncalibrated, no rank predictions, no account, no payments, no collection of learner data, no saved progress. Keys are intentionally present on the device for self-study; unsuitable for graded/proctored tests. Historical source links visible.

## Faculty scope (local only)

`node scripts/ap-eapcet-faculty-workbench.mjs --build release-evidence/ap-eapcet-faculty-workbench.html`

Open the generated file locally. Filter the 545-question queue, inspect the original question, four-option reasoning and historical anchor, record reviewer/evidence references, decisions and proposed difficulty, export or import JSON packets. Never deploy this HTML, the register or exported evidence. No authenticated identities, database or permission model has been implemented. Reconciliation rejects invalid records and duplicate record IDs, segregates stale fingerprints, flags reviewer disagreement/revision requests and counts two distinct local references only as provisional agreement. It grants zero authoritative approvals.

`node scripts/ap-eapcet-faculty-workbench.mjs --reconcile path/to/evidence.json`

`node scripts/ap-eapcet-faculty-workbench.mjs --calibrate path/to/attempts.json`

Calibration accepts chronological attempt records {attemptId, participantRef, questionId, fingerprint, response (original option index or null), seconds}; use anonymous references, not student names or identifiers. First exposure per supplied participant reference; excludes stale question versions. Reports attempted facility, option selections, median dwell, unanswered counts and heuristic difficulty suggestions after 30 attempted first exposures. No representative sampling, discrimination estimates, automated relabeling, authenticated identity or live telemetry yet. Do not claim empirical calibration with no real evidence.

## Build and safe integration

On an authorized local checkout of this AP branch with Node 22 and installed dependencies:

```sh
node scripts/build-ap-eapcet-provisional.mjs /tmp/ap-eapcet-student-candidate
```

Use a new empty output directory. This produces the AP subtree and a separate SHA-256 manifest. **It is not a complete hosting site. Never deploy the standalone AP artifact to the Academy site.**

Build the **latest integrated, approved** full Academy candidate in its own checkout. Do not use the older AP branch base to replace current production. Assemble against that complete current release output:

```sh
node scripts/assemble-ap-eapcet-provisional.mjs \
  /absolute/path/to/current/full-academy-public-dist \
  /tmp/ap-eapcet-student-candidate \
  /tmp/academy-combined-candidate > /tmp/academy-combined-manifest.json
```

The assembler requires a fresh output directory, validates AP file digests and allowed paths, rejects existing AP paths and conflicting sitemap entries, preserves original files byte-for-byte except home discovery link and sitemap addition, and excludes the faculty packet. It does not assert that the supplied base matches production: the release operator must verify that independently. Existing site robots and hosting security policy stay unchanged.

Use the existing Academy public Firebase configuration (site and project `tiny-steps-academy-7a886`) with only its hosting.public path changed to the **complete assembled directory**, using an authorized local Firebase login. Preview the full candidate on an isolated Hosting channel, test mobile/desktop AP flows, inspect other programme routes, verify sitemap/robots, then deploy the complete candidate if approved. Never deploy the AP subtree alone. No deployment workflow or credentials have been provisioned by this phase.

## Verification

Governance, calibration, student snapshot, real Vite output, evidence isolation, route metadata, assembly and tamper rejection regression tests are in tests/academy-ap-eapcet-governance.test.mjs. Existing internal review app and formal publication tests remain separate. Exact-head CI, manual browser review of new provisional artifact, base-release reconciliation and authorized Firebase operation remain separate acceptance steps.
