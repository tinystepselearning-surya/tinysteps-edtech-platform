# EDX 19.6 — NEET Academy experience and offline search architecture

Baseline: Phase 19.5 PR #72, commit 9f2af0b5259ccd37efc2b1a9793231d60104b040, successful workflow 46238233912. Dedicated stacked review branch; no merge or production deployment.

## Academic scope
Official NMC NEET UG 2026 syllabus rechecked on 2026-11-29 (notice 2025-12-22, NTA listing https://neet.nta.nic.in/document/syllabus-for-neet-ug-2026-examination/). The 2027 syllabus remains unconfirmed. All 40 Physics/Chemistry unit labels now have historical topic-scope screens and explicit resource-review queues in pcm-unit-scope.json, with PDF viewer page references and existing concept IDs. These are not full clause-level or item-level certification. The original crosswalk, authority gates and current-cycle status are unchanged.

The original shared JEE draft records are referenced, not copied. Read-only shared review exposes structurally mapped four-option MCQs and their existing option rationales; no numerical questions are converted, no candidate enters the timed NEET pool. The shared review audit traverses the actual 23 imported draft batches. Independent faculty approval remains zero. The full NEET mock remains locked.

32 original supplemental Biology MCQs (one per registered chapter) add 128 option-specific explanations; the validated supplemental practice catalogue is separate from the 215-question timed bank to preserve existing assessment behaviour. Combined draft Biology inventory: 247 MCQs and 35 lessons. Some new questions revisit already taught concepts intentionally; near-duplicate screening, difficulty calibration and faculty validation remain open.

## Review experience
Existing noindex NEET lab now has a responsive programme landing, section navigation, Biology/Botany/Zoology reasoning pathways, and Physics/Chemistry review by unit. Shared content loads on demand. Existing learning library, visual models and test centre remain intact. No sign-in, payment, persistence, server or Firebase access. Browser bundles contain draft answer keys; not a secure exam system.

## Offline search architecture
498 proposed /neet-ug routes: 1 programme, 5 subject/track, 40 PCM unit, 32 Biology chapter, 171 concept group, 247 solved-question, 1 examination guide and 1 practice guide. Each has title, description, heading, related links and actual draft content or evidence status. Concept pages may reuse chapter context, so content differentiation and independent depth review are necessary before indexing. Planned canonicals are metadata in the offline manifest only; rendered HTML uses noindex,nofollow, no production canonical tag, no public sitemap and zero approved URLs. No change to public routing or hosting configs. No claim of public discovery, ranking or indexation.

Run from clean repository root:
- npm ci --ignore-scripts
- npm exec -- vite --host 127.0.0.1 --port 4177 --strictPort
- open http://127.0.0.1:4177/apps/neet-lab/
- node scripts/neet-search-review.mjs (generates fresh temporary offline HTML pages; prints the entry file, not a hosting directory)
- node scripts/neet-shared-candidate-audit.mjs (shared candidate totals and IDs)
- npm test

## Verification and release gates
Four new automated tests cover complete unit screens, supplemental bank, actual shared records and all offline routes. Integrated CI and real-browser desktop/mobile, accessibility and performance verification remain pending until measured. Current-cycle syllabus and exam blueprint, individual question correctness, detailed NCERT section evidence, all subject quotas, faculty approval and owner publication authority are required before any public integration. No full mock, deployment, public indexation or merge in this phase.
