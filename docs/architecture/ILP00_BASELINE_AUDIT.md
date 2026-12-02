# ILP00-A — Pinned source and CI baseline inventory

2026-12-02 | Parent: [ILP master execution plan](ILP_MASTER_EXECUTION_PLAN.md) | PR [#189](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/pull/189)
Status: evidence checkpoint recorded; ILP00 remains in progress. No runtime changes or deployments requested or made in this increment.

## A. Exact baseline

| Repository | main commit | tree | tracked blobs |
| --- | --- | --- | ---: |
| EdTech | [192b0cf0e4b6674bf31d50b8321176f3dcd5ca2c](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/commit/192b0cf0e4b6674bf31d50b8321176f3dcd5ca2c) | add1d7ec8aa83144a114a6f0e2e5ddaf6256b48d | 1418 |
| English | [c88536d42ee56b3e07c1a0fcbb1a10c41dcfd728](https://github.com/tinystepselearning-surya/tinysteps-react-v1/commit/c88536d42ee56b3e07c1a0fcbb1a10c41dcfd728) | 276b1a89e648e953dfd5ad3537737c573534e31d | 3423 |

GitHub branch metadata and recursive Git tree responses retrieved; both trees explicitly non-truncated. Counts are type=blob entries, not line counts or activity counts. Selected source files below read at these exact commits. Main pointers may advance; baseline SHAs remain fixed. The master-plan PR head f9ca1c8ebea8b7f747b014a9a15900a4288bb41f was open and mergeable when queried. No merge performed.

## B. Academy reusable asset inventory

| Component / registry (source path) | Observed capability | Reuse / risk |
| --- | --- | --- |
| apps/academy-public/src/DiscoveryLab.tsx | Four homepage demonstrations: projectile, waveform, dilution and simple Mendelian inheritance | Preserve discovery interface and accessible inputs; extract only repeated pure behaviour after comparison |
| apps/academy-public/src/InteractiveLab.tsx and stem-models.ts | Three existing model types: quadratic, projectile, dilution | Formula regression tests already exist; overlap with DiscoveryLab and enrichment models, not three extra distinct labs by default |
| apps/academy-public/src/AdvancedLab.tsx and packages/academy/advanced/lab-models.ts | 15 model declarations, typed subject/chapter/lesson/practice IDs, controls, plot/result contracts | Candidate schema inspiration; do not change IDs, formulas, model bounds or release status without evidence |
| packages/academy/content/science-models.ts and apps/master-data-lab/src/ScienceModels.tsx | 16 registered visualisation IDs; composed mathematical/scientific SVG views | Reuse existing model implementations and tested interactions; verify actual routes in unified artifact |
| apps/master-data-lab/src/EnrichmentLabs.tsx | Vector projection, projectile, friction, parallel circuits, dilution, Gibbs | Compare input units, assumptions and outputs before consolidation |
| apps/master-data-lab/src/ChemistryLabs.tsx | Periodic trends, p-block, molecular geometry | Candidate Chemistry pilot; existing bounded data/models instead of duplicating |
| apps/master-data-lab/src/WaveLab.tsx | Existing wave workspace (tree presence verified, detailed behaviour pending) | Review before new wave renderer |
| packages/academy/content/advanced-visuals.ts | Seven further registered IDs | Distinct from AdvancedLab registry; overlap with other model families possible |
| packages/academy/content/school-stem.ts | Grades 6–10 × six domains = 30 pathways; 21 allowed model keys | Catalogue keys do not prove every lesson or model is deployed or reviewed |
| apps/master-data-lab/src/SchoolStemReview.tsx, StemConceptFigure.tsx, StemConceptIllustration.tsx, StemVisualWorkedExample.tsx, SchoolStemQualityLab.tsx | Existing school STEM workspaces and figure/review files (tree presence) | Inventory per renderer, actual lesson binding and acceptance remains pending |
| packages/academy/content/school-stem-release-readiness.ts | Explicit provisional curriculum, faculty, permissions, assessment, accessibility and release gates; eligible:false in source | Preserve review status; do not imply source presence or green technical CI is faculty approval |
| scripts/academy-academic-inventory.mjs | Existing runtime inventory links model IDs, lessons, concepts, questions and guided experiments | Reuse generated audit instead of building competing content inventory |

### Source registry IDs (not deduplicated, not completed labs)

Science models (16): integral-area, isothermal, kinetics, conics, straight-lines, shm, waves, vsepr, periodic-trends, p-block, vector-projection, projectile, friction, parallel-circuit, dilution, gibbs.

Advanced lab (15): physics/rotation, physics/oscillations, physics/gravitation, physics/induction, physics/ray-optics; chemistry/solids, chemistry/bonding, chemistry/equilibrium, chemistry/coordination, chemistry/surfaces; mathematics/complex, mathematics/differential, mathematics/conics, mathematics/spatial, mathematics/integral.

Advanced visuals (7): argand, capacitor-network, titration, matrix-transform, circular-orbit, molecular-orbitals, equilibrium-mixture.

School supported model keys (21): fraction-strip, simple-circuit, angle-turn, breathing-diagram, equation-balance, reflection-ray, rectangle-grid, speed-journey, number-line-moves, data-outlier, fraction-product-grid, ruler-offset, shadow-geometry, distance-time-graph, factor-array, magnetic-poles, water-budget, litmus-reference, moon-phase, triangle-sum, thermal-equilibrium.

School grade–subject registry: grades 6,7,8,9,10; Mathematics, Physics, Chemistry, Biology, Scientific Reasoning, Logical Thinking. Curriculum mapping is proposed, not independently certified. Expand to younger and older bands only with appropriate content review.

Candidate model reconciliation families: projectile (public, discovery, enrichment); dilution (public, discovery, enrichment); waves/oscillation (discovery, science, advanced); conics (science, advanced); orbit (advanced lab, additional visual); circuits (school, enrichment and advanced visual). Verify mathematical equivalence, parameter bounds and UI before merging; distinct teaching activities can share a model without changing their assessment or navigation.

## C. English reusable assets and separation

Source at pinned English SHA. Public registry contains 23 explicit route entries: 14 enabled and 9 disabled; these are mission tiles, not 23 independent public games. Enabled means source flag only, not verified live behaviour.

| Route | Enabled tiles | Disabled tiles |
| --- | --- | --- |
| /free-letter-tracing-game-for-kids | eem-g00-letter-tracing | — |
| /letter-tracing-with-sounds-game | eem-g00b-letter-tracing-sounds | — |
| /free-letter-sounds-game-for-kids | eem-g04-letter-sounds | — |
| /free-balloon-pop-phonics-game-for-kids | eem-g04b-balloon-pop | — |
| /free-sound-listening-game-for-kids | eem-g05-sound-listening | — |
| /free-word-building-game-for-kids | eem-g06-blend-2-sounds, eem-g06b-more-blending, eem-g08b-read-tiny-words, eem-g09-word-families | — |
| /free-spelling-game-for-kids | eem-g10-spelling-practice | — |
| /free-sentence-making-game-for-kids | eem-g13-fill-the-blank | eem-g12-read-sentences |
| /free-reading-fluency-game-for-kids | eem-g18-fluent-reading | eem-g12b-early-reader-fluency, eem-g18b-story-reading, eem-g19-comprehension-questions, eem-g20-new-words-from-reading, eem-g20b-summarize-simply |
| /free-games/word-meaning-flashcards | eem-g21-meaning-from-context | — |
| /free-grammar-practice-game-for-kids | eem-g15-better-sentences | eem-g14-grammar-fix, eem-g16-collocation-builder |
| /free-speaking-practice-game-for-kids | — | eem-g24-picture-talk |

| Source path | Observed | ILP action |
| --- | --- | --- |
| src/lib/publicEnglishGames.ts | Public routes, enabled flags, local completion key, landing readiness | Preserve canonical routes and current flags; no publication by registry presence alone |
| src/pages/public/FreeEnglishGameLandingPage.tsx / PublicEnglishGamePlayer.tsx | Separate query-only spelling modes; anonymous player mappings; lazy visual puzzle; disableAudio in Spelling Adventure | Preserve canonical path and modes, guest isolation and no-audio contract |
| src/pages/kids/games/VisualSpellingPuzzleLab.tsx and src/lib/visualSpellingPuzzles.ts | Ten stages, arrange/correct/missing/sort puzzle types, hints, retry, recall and independent-correct state; curated written content | Reuse content and learning behaviour before UI changes; test focus and valid answers |
| src/pages/kids/games/phonics/CvcWordReader/MakeAWordRimeGame.tsx | Existing public Spelling Adventure, word families, local interaction state, canonical cvc-word-builder and phonics_cvc_word_builder IDs | Do not rewrite entire mixed public/authenticated component or alter identity keys; extract safe isolated adapter after audit |
| src/games/engine/types.ts | Existing LevelResult, GameId, skill tags and progress contract, including kidId in authenticated results | Shared ILP core must NOT import this child-identity-bearing contract; adapter maps approved authenticated data only |
| src/games/engine/catalog.ts | Firestore config/gamesCatalog reader, game/category and progressDocId lookup | Do not move remote catalog access into ILP core; preserve existing application boundary |
| src/games/engine/recordLevelResult.ts | Dynamically loaded Firebase callable recordLevelResult, asia-south1, eventId idempotency, legacy payload normalization | Keep auth, data ownership, progress IDs, schema and idempotency unchanged; anonymous activity must never invoke writer |
| src/games/engine/scaffolding/, src/games/ui/HintGlow.tsx | Existing scaffolding/UI files (tree presence) | Review for reuse; no replacement assumed |
| src/pages/kids/games/grammar/ | Reorder, expand, fill blank, choose better, grammar correction and collocation components (tree presence) | Prioritize existing unfinished/unpublished games after validation, avoid cloning |
| src/pages/kids/games/reading/ | Story reading, comprehension, word meaning and context components (tree presence) | Preserve actual reading/speaking distinction; no oral fluency claims from visual tasks |

Visual spelling stage IDs: explorer, vowels, builder, syllables, syllable-spelling, inflections, expert, morphology, roots, master. Source comment states 24 puzzles/level served in eight-item mini-rounds; actual deduplicated content counts across imported expansion files still require runtime audit. No audio, microphone, backend or child profile required by sound-free design; runtime network and audio checks still mandatory.

## D. Exact-source existing CI evidence

These are existing GitHub Actions runs observed, not newly executed by this task.

- EdTech baseline [EDX verification run 46560910308](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/actions/runs/46560910308): completed success on 192b0cf0e4b6674bf31d50b8321176f3dcd5ca2c. Job steps confirmed success for pinned install, academic inventory audit, npm test, npm run build, dependency advisory gate, independent release plans, isolated Academy/Admissions Chromium Hosting emulator browser checks, review build/workflow, route-wide SEO, SEO regression, R01 review, public Academy candidate and public Hosting verification, JEE Main technical reconciliation. No deployment. This does not establish exact-head full unified student artifact, all device/browser performance, independent academic or manual screen-reader acceptance.
- English baseline [Milestone 3 run 46723206232](https://github.com/tinystepselearning-surya/tinysteps-react-v1/actions/runs/46723206232): completed success on c88536d42ee56b3e07c1a0fcbb1a10c41dcfd728. Canonical authorization + full Functions; Firestore Rules deny/allow emulator (plus Storage isolation); attendance, scheduling, finance and portals contract regressions all success. One conditional backend-change classification step skipped. This is not focused spelling browser acceptance.
- English [Deploy to Firebase run 46294383144](https://github.com/tinystepselearning-surya/tinysteps-react-v1/actions/runs/46294383144): completed success on same English SHA; production Hosting artifact build, staging and production deploy, live integrity/build identity, Hosting baseline and IndexNow steps succeeded. Functions and Rules deploy steps skipped. Prior deployment evidence only; no new deployment and not a new direct live check.
- English scheduled search monitoring runs 46732097913, 46588069679, 46418155225, 46316836757 reported completed success at same SHA; not activity-specific acceptance.
- Plan PR #189 original head f9ca1c8ebea8b7f747b014a9a15900a4288bb41f: [run 46818207174](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/actions/runs/46818207174) in progress when queried; completed steps through Academy built review workflow succeeded. Do not transfer status to later documentation commits.

Existing focused gates to use:
- EdTech .github/workflows/verify.yml; tests/academy-interactive-models.test.mjs; scripts/academy-academic-inventory.mjs; scripts/academy-lab-smoke.mjs; scripts/academy-discovery-smoke.mjs; scripts/academy-public-smoke.mjs.
- EdTech .github/workflows/academy-unified-public.yml explicitly uses PR head checkout, node scripts/build-academy-unified-public.mjs, search-release and academy-public-indexing tests, final manifest validation, Chromium/WebKit emulated complete student artifact and CSP diagnostics, packages artifact without deployment. Path filter means docs-only PR does not automatically run it.
- EdTech .github/workflows/academy-r05-production-audit.yml is a read-only observation workflow consuming accepted candidate artifact from run 46294856400; it is not proof of present live deployment. Verify current available artifact, target and release provenance before launch; artifact retention can expire.
- English .github/workflows/free-visual-spelling-game-gate.yml uses Node 22.22.1, npm ci, typecheck, focused Vitest suites, tests/free-visual-spelling-focus.spec.ts in Chromium and WebKit; workflow is path-filtered. Confirm applicable exact-head runs or run focused baseline locally before ILP08.
- English existing game discovery SEO, public bundle and application regression checks retained.

## E. Routing, publication and technical constraints

Academy programme registry explicitly marks JEE Main existing-public-candidate, NEET UG, JEE Advanced, TG EAPCET, AP EAPCET and School STEM review-only in base public registry; deploymentAuthorized=false. This is a source allowlist for an initial build, not the complete assembled production artifact. Unified student build/release is separate. Do not infer that these programmes are absent from live site or bypass the existing route checks. New ILP routes must follow actual public/full student assembly contracts and meaningful HTML/metadata/fallbacks. Inventory current generated manifest, route counts and live identity before approving additions.

English has its own deployed React/Vite/Capacitor app and Firebase identities; no shared backend. Existing game core mixes client contracts with application-specific persistence wrappers; shared ILP package should be pure model/state/interaction with explicit host adapters, not a copy or migration of the English persistence layer. Existing audio modes are preserved.

First pilot recommendation (pending ILP00-B/C and ILP01): reuse current fraction and projectile implementations as regression references; build new small block workspace as the initial genuinely new model; introduce gear model after units/direction review. No dependency selection yet. Prefer DOM/SVG/pointer interactions where sufficient, isolate Canvas lifecycle, then evaluate physics/3D/Blockly only against justified pilot needs.

## F. ILP00 remaining acceptance gates and next action

| Substep | Evidence | Status |
| --- | --- | --- |
| ILP00-A.1 exact main refs and complete tree enumeration | Pinned SHA/tree/count above | Verified source |
| ILP00-A.2 targeted source registry and engine inventory | IDs, paths, overlap and auth risks above | Verified targeted source; per-renderer/lesson mapping still open |
| ILP00-A.3 existing CI evidence | Exact main run IDs and step coverage above | Verified historical runs |
| ILP00-B.1 runtime route/model/lesson/game inventory | Generate current academic inventory and unified manifest, resolve model IDs to actual lesson routes and all English game modes; de-duplicate and capture exact counts | Pending |
| ILP00-B.2 focused baseline | Verify exact-head unified full student CI and focused English spelling Chromium/WebKit checks; run missing baseline checks locally or via appropriate non-deploy workflow | Pending |
| ILP00-B.3 security/accessibility/performance baseline | Inspect actual guest network/audio and authenticated authorization behaviour; device/browser, keyboard/screen-reader and performance budget evidence; dependency/license/CSP audit | Pending |
| ILP00-C.1 production release provenance | Approved artifact/hash and current live identity for Academy/English, rollback reference; Admissions unaffected | Pending |
| ILP00-C.2 curriculum and ownership | Verify current syllabus editions, relevant activity scope, academic reviewers and existing provisional content restrictions | Pending |
| ILP00-C.3 closure and ILP01 | Reconcile remaining gaps, review baseline, commit exact evidence; do not mark ILP00 complete until applicable gates addressed | Pending |

Baseline audit performed with repository/CI read access. No local checkout test execution, browser interaction, cloud read/write, live production verification, academic approval or new runtime work claimed. The exact English checkout is separate; do not open an English implementation PR before adapter contract and relevant audit acceptance. Keep documentation and evidence public-safe.

Ledger snapshot: ILP00 in progress; ILP01–28 planned. 0/29 implemented, 0/29 verified, 0/29 accepted. Next checkpoint ILP00-B: actual generated inventory/manifest and focused baseline checks. PR #189 remains open; verify current head after this evidence commit.
