# ILP — Tiny Steps Interactive Learning Platform: master execution plan and living ledger

Version 1.0 | 2026-12-02 | Status: proposed execution baseline; planning only
Canonical home: tinystepselearning-surya/tinysteps-edtech-platform
Development branch: feature/interactive-learning-platform
Scope: Academy, School STEM, Engineering/Robotics, JEE Main/Advanced, NEET UG, TG/AP EAPCET and versioned English Learning integration. Admissions is regression-only, not an ILP product surface.

## 1. Purpose and product boundaries

Create an original, age-appropriate browser-based learning ecosystem in which learners manipulate, construct, predict, programme, simulate, observe, correct, apply and explain. Use interaction to teach concepts rather than decorative animation or repetitive quizzes. Reuse validated engines across topics, but retain independent curricula, age bands, examples and assessment. Complement (not replace) physical experimentation, tactile play, oral reading and teacher-led learning. Especially for ages 3–6, use brief, adult-supported activities paired with real-world play. No exam-result guarantees, false lab fidelity, unverified curriculum alignment or claims of speaking assessment from silent games.

First delivery: no new paid backend, no AI API, no compulsory public login, no new Firebase project, no broad deployment, no migration of English production into the EdTech monorepo. Keep existing commercial, admissions, scheduling, billing, attendance, authorisation and parent/teacher systems intact. Never treat a preview as authenticated merely because it is noindex. No public student information, internal evidence, secrets or credentials in source, previews or telemetry. The GitHub metadata currently reports this repository public despite README describing a private monorepo; verify visibility policy with owner before storing anything non-public. This plan contains no private data.

## 2. Evidence-based baseline and audit limitations

Observed in repository source/history on 2026-12-02; this is not a live deployment or exhaustive browser audit. GitHub recent-commit search returned 192b0cf0e4b6674bf31d50b8321176f3dcd5ca2c (PR #187 sticky header merge); it is a reported recent commit, not a verified immutable snapshot of every file. ILP00 must record actual main SHAs of both repositories, inventory at those SHAs and establish reproducible test baselines.

| Evidence | Observed | Required action |
| --- | --- | --- |
| EdTech package.json | React ~19.2, TS 5.9.3, Vite 7.3.7, Node 22.22.1; build/test scripts | Retain existing stack, evaluate libraries against SSR/CSP, lockfile and release pipeline |
| apps/academy-public/src/InteractiveLab.tsx and stem-models.ts | Quadratic, ideal projectile, dilution controls/SVG, local state | Preserve formulas, reset, accessible controls, links; compare before migration |
| tests/academy-interactive-models.test.mjs | Formula tests for quadratic, projectile and solute conservation | Run baseline, add unit boundaries, replay, browser and accessibility tests |
| docs/architecture/EDX_17_2_INTERACTIVE_ACADEMY.md | Prior lab scope and session-only assumptions; no backend | Supersede only through approved decision record; no claim of faculty review |
| packages/academy/content/school-stem.ts | Grades 6–10, 6 subject/reasoning pathways, typed model keys, proposed mapping; expansions imported | Enumerate all actual lessons/models, reconcile existing IDs; verify grade/edition/source and academic approval before alignment claims |
| packages/academy/site/review-routes.ts; scripts/build-academy-public-routes.mjs | Static route allowlists, public prerender, sitemap, 404, review-only exclusions and build checks | Preserve separate review and full-release gates; add routes through actual registry/release assembly only |
| README.md and docs/EDX_HOSTING_RELEASE_RUNBOOK.md | Separate Academy/Admissions builds and deployment scope; English production excluded | Keep independent deployment and identities; reconcile older preview-only runbook with current approved full-release procedure |
| English package.json (tinysteps-react-v1) | Existing React/Vite project, dnd-kit, Capacitor iOS/Android, Vitest, public bundle max-gzip check, SEO and emulator checks | No unrelated upgrades; validate actual version and adapters; preserve app compatibility and budget |
| English src/lib/publicEnglishGames.ts | Public game registry, canonical paths, local progress, enabled and disabled game tiles | Inventory playable vs landing-only; retain IDs and canonical URLs |
| English src/pages/public/FreeEnglishGameLandingPage.tsx | One canonical spelling page with distinct query-only play modes; Spelling Adventure ages approx. 5–8 and Spelling Puzzle Lab ages approx. 8–10+ | Enhance in place, no duplicate keyword pages or changing query/canonical contract |
| English src/pages/public/PublicEnglishGamePlayer.tsx | Lazy visual spelling puzzle, anonymous player modes, disableAudio on spelling adventure, existing sentence/grammar/reading player mappings | Preserve guest mode and audio flags; test no audio side effects and separate authenticated access |
| English commit e2085576ce6ddb180b7e2f796069b6e3e1400acd | Spelling discovery/navigation merge #921 | Reuse existing search equity |
| English commit 0ad680a449fc903d147c465f2ae68a3715618ba3 | Canonical Admin authorisation and child-scoped game results | Do not alter security semantics; no access broadening |

Source references: https://github.com/tinystepselearning-surya/tinysteps-edtech-platform and https://github.com/tinystepselearning-surya/tinysteps-react-v1 (file paths above). Previous STEM commits fb3abdeac782c080ffd23e9aa6a5230178a0b97a, cbb10fcfcae41395393e122359240e1d105aae9c and d3a281b9bbea87e411113968ccf243a227eaa296 establish prior work, not new ILP completion.

Unknowns to resolve in ILP00: full public/review routes and release assembler; all actual models and content counts; existing visual game implementations and scoring; actual base SHAs and concurrent PRs; mobile/device/browser matrix and performance baseline; dependencies/license/security; approved curriculum editions and exam cycles; faculty review ownership; current live hosting provenance and rollback procedure. No CI, browser run or production verification performed for this planning change.

## 3. Architecture and decisions

Proposed package boundary: packages/interactive-learning/{core,interaction,renderers,models,activities,ui,adapters}. Refine using real monorepo conventions before creating directories. Core pure TypeScript: immutable state transitions, explicit commands, stable IDs, validated/versioned serialization, deterministic or seeded simulation, undo/redo where meaningful, bounded resources, separate derived state, no browser or cloud imports. Renderers consume models; they do not determine scientific correctness or score. UI: accessible HTML for semantic controls and English tiles; SVG for precision, graphs and diagrams; Canvas for many animated objects; lazy WebGL/Three.js for justified 3D. React handles lifecycle and application integration. Do not use Canvas as entire site; preserve meaningful server-rendered HTML. Use requestAnimationFrame only while active, stop on unmount/hidden tab, handle resize, pixel ratio, context loss, reduced motion and fallback. Avoid uncontrolled global loops.

Interactions: pointer events, capture/release/cancel, coordinate transforms, touch pan/zoom separate from object dragging, keyboard/select-and-place alternatives, snap and valid connection rules, focus management, accessible announcements, reset, undo/redo, clear error feedback. Engine must support mobile drawers and small screens. DOM/dnd-kit already in English; evaluate reuse rather than force one implementation. Model boundaries: units, valid input ranges, conservation/invariants, step size and documented approximations; no implied real engineering certification.

Candidates (not yet selected or installed): Matter.js for 2D rigid bodies, Three.js/React Three Fiber for 3D, Rapier if justified for 3D physics, Blockly for visual programming, Web Workers for expensive calculations, IndexedDB for local projects. Verify official compatibility, license and attribution, transitive dependencies, lockfile, CSP, SSR, bundle impact, browser/device support, teardown and alternatives. Prefer dependency-free implementations when simple. No external asset CDN/runtime calls by default. Robotics uses a restricted instruction interpreter, bounded loops/instruction count/time/memory, stop/reset, deterministic sensor models; never eval or Function, unrestricted JS, network or host APIs. Electronics initially low-voltage ideal DC; graph connectivity and circuit solver are distinct from rendered wires. Mechanical and structural simulation must label simplifying assumptions. Chemistry uses reviewed bounded rules; no unvalidated prediction of arbitrary reactions or lab safety. Biology labelled anatomical models and curated specimen images, not clinical advice. Third-party assets must be licensed and credited; no cloning competitor content/branding.

Activity contract (draft): stable id, version, engine/version range, title, age/grade band, subject, topic, objective, prerequisites, locale, content source/edition, author/reviewer status, assumptions/units, input schema and initial state, interaction/render type, instructions, free exploration, challenges (constraints/success criteria), hints, error and misconception feedback, assessment and explain/transfer prompt, accessibility alternative, asset provenance, storage policy, visibility/release status. Distinguish activity template, model, challenge variant and published lesson; do not inflate catalogue by counting identical variants. Support data-driven content and stable IDs across upgrades.

Integration: Academy owns shared package initially. English consumes a pinned reviewed version (evaluate packaged artifact/internal registry or vendored release with provenance; no live dependency on mutable branch, cross-repo symlink or duplicated uncontrolled forks). Preserve independent builds, lockfiles, release schedules, auth and data. Version semantically, document breaking changes and migrate/rollback with tests. No automatic deployment from package update. Academy routing integrates with actual public registry, grade/STEM pages, programme workspaces and build manifests. Public labs are local/session-only initially; persistent projects later after schema, privacy and data lifecycle review. Public games must not create child records or transmit typed content; authenticated results use existing scoped contracts and separate rules acceptance. No analytics until reviewed; aggregate only necessary non-identifying events, no ads, public leaderboards or coercive timers.

## 4. Educational scope and activity catalogue

Age/grade bands are approximate and overlapping: ages 3–4 Little Explorers (sort, match, stack); 4–6 Little Builders (patterns, balance, cause/effect); grades 1–2 Junior Inventors (direction, construction, simple circuits); grades 3–5 Young Engineers (gears, bridges, algorithms); grades 6–8 STEM Innovators (variables, sensors, models); grades 9–10 Advanced Engineers (quantitative models, automation); grades 11–12 Applied STEM (advanced mathematics/science, exam applications). Do not infer mastery from age; offer scaffolding and optional advanced challenges. For older learners expose units, assumptions, graphs, equations, uncertainties and examination-style transfer. Sequence: learn → explore → predict → build/test → improve → apply/explain. Free build and challenge mode where meaningful; not every lab needs both. Feedback must explain reasoning, not merely award points.

| Domain | Planned model/activity families (non-exhaustive; actual release inventory is ledger-driven) | Long-term unique activity target |
| --- | --- | ---: |
| Early childhood STEM | Block stacking, shapes/tangrams, patterns, colour, sorting, number grouping, balance, magnetism, floating/sinking, cause/effect, directional robot, creative construction | 40 |
| Engineering & robotics | Construction, structural stability, bridges, gear ratios, levers/pulleys, vehicles, robot assembly, navigation, sensor logic, coding, traffic lights, automation, circuits, digital logic, energy, microcontrollers | 70 |
| Mathematics | Number line, fractions, operations, algebra/equation balance, geometry, coordinate geometry/conics, trig/unit circle, functions, sequences, probability, statistics, derivatives/integration, vectors, matrices, complex plane, 3D geometry | 100 |
| Physics | Kinematics/projectiles, forces/friction, energy, momentum, rotation, gravity, fluids, heat, gases, oscillation/waves, sound visualisation, charges/fields, circuits, magnetism, induction, optics, photoelectric model, semiconductors | 100 |
| Chemistry | Atomic models/orbitals, periodic trends, bonding, molecule geometry, stoichiometry, mole concept, particle models, solutions/dilution, pH/indicators, equilibrium, kinetics, energetics, electrochemistry, organic structures/isomerism, mechanisms, selected virtual techniques | 70 |
| Biology | Cells/organelles, mitosis/meiosis, anatomy, circulation, respiration, digestion, neurons, plant transport/photosynthesis, genetics, DNA/RNA/protein, biotechnology, ecology, evolution, classification, microscopy | 60 |
| Scientific reasoning | Patterns, experiment variables, evidence, prediction, logic, algorithms, graphs, design constraints and argumentation | 30 |
| English learning | Spelling, letter tiles, word families, syllables, compound words, affixes/roots, vocabulary/context, grammar sorting, sentence building, tense, punctuation, articles, prepositions, agreement, conjunctions, voice, reported speech, sequencing, paragraphs, comprehension | 100 |
| Integrated projects | Design-test-improve challenges linking sciences, math, technology and engineering (bridges, vehicles, energy, irrigation, environmental systems) | 30 |
| **Total** | Distinct, academically meaningful playable activities; planning target only | **600** |

Do not promise all 600 before validated scope and academic capacity. Maintain one record per distinct learning objective/activity; reuse base engines. If targets change record rationale and revised denominator. Existing games and models not automatically counted as ILP-complete. Every exam programme maps to its currently supported subject pathway (JEE PCM, NEET PCB, TG/AP EAPCET relevant engineering/agriculture/pharmacy subjects as applicable); verify official current syllabus before publishing mapping. School STEM grades 6–10 already registered; ages 3–5 and grades 1–5/11–12 expansion requires new age/grade content validation. Do not imply physical robotics hardware is delivered.

English: maintain Spelling Adventure and Spelling Puzzle Lab, expand selected sound-free games first. No speech/listening assessment via visual-only tasks. For phonemic awareness, oral fluency, pronunciation and public speaking, retain existing audio/teacher modes or offer supplementary non-audio preparation clearly described. Use multiple valid sentence answers when appropriate, curated language rules and context; avoid rote, arbitrary single-answer scoring. Audio-free acceptance includes no autoplay, no speech synthesis/microphone request and no hidden audio call.

## 5. Execution ledger (single source of truth)

All 29 increments are initially Planned except ILP00 Audit in progress (preliminary source review only). Dependencies below are minimum prerequisites; all relevant cross-cutting gates apply. Parallelise subject content after shared contract stabilises, not conflicting edits to same files. IDs are permanent. Split increments into ILPxxA/B/... when needed without redefining original acceptance.

| ID | Depends on | Deliverable | Acceptance evidence | Status |
| --- | --- | --- | --- | --- |
| ILP00 | — | Exact-SHA inventory, baseline tests, gap/risk register; Academy & English | Two pinned inventories with route, model, game, data/access, dependency, deployment and CI baselines; missing evidence explicit | Audit in progress |
| ILP01 | 00 | Architecture decisions, package/API boundaries, integration and rollback | Reviewed ADRs; dependency/license/CSP/SSR/bundle evaluation; no cross-app data coupling | Candidate design in progress; ILP00 gate open |
| ILP02 | 01 | DOM/SVG/2D Canvas renderer shell, animation lifecycle | Resize/DPR/context/teardown/reduced-motion tests; SSR-safe HTML fallback | Prototype in progress; prerequisite gates open |
| ILP03 | 02 | Drag/drop/snap/connect/select/rotate | Touch, mouse, keyboard, cancel, focus, invalid-drop, zoom and responsive tests | Prototype in progress; prerequisite gates open |
| ILP04 | 01,02 | Model state, command history, seed, reset/undo/redo, serialization | Deterministic replay, state validation, version migration and resource-bound tests | Prototype in progress; prerequisite gates open |
| ILP05 | 02–04 | Activity registry, scaffolding, hints, scoring, challenge contract | Schema checks, learning feedback, accessible controls, content/review gating | Prototype in progress; prerequisite gates open |
| ILP06 | 05 | Block and shape construction, balance | Free build and constraint challenge; valid connections, reset and alternative controls; model assumptions | Block Builder preview implemented; full scope pending |
| ILP07 | 06 | Early STEM patterns, sorting, spatial play, magnets and number grouping | Age-band reviews and short guided real-world extensions; no timers required | Planned |
| ILP08 | 05 | English adapters, spelling/word/sentence pilot | Version-pinned integration PR in English; canonical/guest/audio-free/access/regression tests; no deployment coupling | Planned |
| ILP09 | 05 | Reconcile quadratic, projectile, dilution, existing school models | Old vs new golden outputs and UI/route regressions; preserve prior features | Planned |
| ILP10 | 05,09 | Mathematics families | Unit and boundary tests, representative grade/exam challenge review | Planned |
| ILP11 | 05,09 | Physics families | Units, invariants, expected trajectories/limits, misconceptions and assumptions | Planned |
| ILP12 | 05,09 | Chemistry families | Conservation/valid rules, reviewed model limits, educational safety | Planned |
| ILP13 | 05 | Biology families | Accurate labels, sequences, sources/assets, accessible representations | Planned |
| ILP14 | 05 | Scientific reasoning/logic | Meaningful variable/evidence/transfer tasks with multiple valid strategies | Planned |
| ILP15 | 10–14 | Exam and grade integration | Verified subject/chapter mappings; shared engines not duplicated; syllabus cycle evidence; no unsupported claims | Planned |
| ILP16 | 05,11 | Mechanical engineering; gears/pulleys | Ratio, direction and conservation tests; justified simplified mechanics | Planned |
| ILP17 | 06,11,16 | Structural engineering; bridge/load tests | Explicit idealised constraints, repeatable load/failure tests, no real-world certification | Planned |
| ILP18 | 05,11 | Electronics; circuit builder and logic | Connectivity, open/closed circuit, invalid/short cases, ideal DC calculations and accessibility | Planned |
| ILP19 | 03–05,16,18 | Visual coding, robot navigation then assembly/sensors | Restricted interpreter, bounded loops, stop/reset, sensor and collision tests, keyboard alternatives | Planned |
| ILP20 | 02–05,12,16–19 | Selective 3D assembly/molecules/engineering | Lazy GPU loading, camera/touch, context loss, 2D fallback, resource and device tests | Planned |
| ILP21 | 04,05 | Projects, local save/export/import/versioning; optional sync | Validated bounded import, schema migrations, storage isolation and delete; backend only after separate approval | Planned |
| ILP22 | 05,15,21 | Progression, prerequisites and assessments | Stable activity IDs, transparent mastery criteria, no misleading learning inference | Planned |
| ILP23 | 21,22 | Teacher assignment/review integration | Separate role/ownership design and emulator acceptance; no auth, attendance or billing regressions | Planned |
| ILP24 | 05,06,08,09 | Discovery, SEO/AEO/GEO, internal links and publishing | Real playable content, canonical/render/sitemap/robots/404 checks; repeat per release | Planned |
| ILP25 | 15–24 | Production hardening and final reconciliation | Full CI, exact candidate, accessibility/performance/security, rollback and post-deploy evidence | Planned |
| ILP26 | 22,25 | Rule-based adaptive challenges | Explainable progression, tests for fairness and predictable behaviour; opt out | Planned |
| ILP27 | 26 | Optional AI guided hints | Separate consent/privacy/safety/academic reliability and cost approval, deterministic fallback | Planned |
| ILP28 | 25 | Continuous improvement | Approved minimal aggregate measurement, review cadence, prioritized issue/quality ledger | Planned |

Dependency refinement: ILP24 and all cross-cutting quality gates start with first public candidate and recur for every release; ILP25 is final consolidation, not permission to defer security, accessibility or tests. ILP28 can run without AI; ILP26–27 are optional future scope, not launch blockers. Bridge/circuit/robot prototypes may be delivered as bounded pilot slices before full ILP17–19, but cannot count those full phases complete. Gear Explorer may similarly be a pilot of ILP16; molecule/cell pilots of ILP12–13. No production dependency on unapproved prototype code.

### Release slices and priority

- R00 Audit/architecture: ILP00–01, pinned inventories, decisions, ledger, no product changes.
- R01a Foundation and representative pilot: ILP02–06, selected ILP09 model migration; Block Builder, Fraction Builder, Projectile Lab, basic visual Gear Explorer. Verify mobile and keyboard before public approval.
- R01b Cross-subject pilot: ILP08 English Word/Sentence Builder or enhancement of existing game, ILP12 Molecule Builder pilot, ILP13 Cell Explorer pilot, ILP18 Circuit Builder pilot, ILP19 Robot Navigation pilot (simple commands, no arbitrary code). These are cross-section demonstrations; full phases stay open. Each independently reviewed and releasable. English PR separately approved. Do not block foundation on 3D or cloud.
- R02 Academic expansion: ILP07,09–15 with subject-wise meaningful releases, curriculum/academic review.
- R03 Engineering: ILP16–20 progressively; 2D before 3D, navigation before assembly, simple DC before complex electronics.
- R04 Integrated platform: ILP21–25, projects and progression, teacher integrations only after privacy/auth approvals.
- R05 Optional intelligent experiences: ILP26–28; separate business decision for AI.
No promised calendar dates; size estimates only after ILP00 and actual implementation evidence.

## 6. Definition of done, CI and release governance

For each increment record exact scope and acceptance, affected files, related PR(s), tested SHA, workflow run links/results, browser/device evidence, academic review evidence (or unresolved), risk/rollback note, merged SHA, deployed target/version and live verification. Do not store tokens or children's data. Status taxonomy: Planned → Audit in progress / In progress → Implemented (PR exists) → Verified (all applicable required checks and reviews passed on exact candidate) → Merged → Deployed → Accepted (live verification recorded). Blocked is explicit with reason; deferred scope separate. Documentation acceptance does not equal implementation. Report counts separately by status and denominator; implementation percentage = increments at Implemented or later / 29, verified percentage = Verified or later / 29, release acceptance = Accepted / applicable launch scope. If optional scope removed, retain full-roadmap denominator and show launch denominator separately. Activities tracked by unique ID, not inflated route count.

Minimum cross-cutting checks per increment:
1. Academic correctness: independently review learning goal, examples, scientific formula/units/bounds, age suitability, misconceptions, answer equivalence, limitations and transfer. Faculty/curriculum owner sign-off before public claims; record reviewer/date/version and source edition, no student data.
2. Unit/model: deterministic output, known analytic cases, boundaries, invalid inputs, numerical tolerance, invariants; property tests where useful. State reset/history and import/migration checks. Distinguish visual plausibility from correct physical model.
3. Integration: routes, canonical metadata, navigation/header, browser hydration, no review-only routes or placeholders in index; existing model IDs, English games, guest mode and authenticated access preserved. Admissions build/route isolation regression. No unsolicited SDK, rules, leads or backend changes.
4. Interaction: mouse/touch/keyboard, pointer cancel, pan/zoom, focus, reduced motion, resize/orientation, reset/stop, error paths, offline/disconnect fallback where local; no inaccessible drag-only tasks. WCAG 2.2 AA as design target; verify actual compliance instead of claiming by default. Test keyboard and screen-reader representation of object/state/results.
5. Performance: measure before/after on representative low/mid Android, iOS/Safari, tablets and desktop Chrome/Firefox/Edge; target fluid interaction (aim 60fps desktop, usable 30fps low-end), bounded scene complexity, no growing memory or active offscreen loops, lazy chunks. Preserve existing public bundle gate (English max-gzip 150 script; confirm meaning and baseline); define Academy route budgets at ILP00, report p75 lab/device data and any approved exceptions. No heavyweight renderer on unrelated commercial landing pages.
6. Security/privacy: strict CSP compatibility; no arbitrary execution, network from child code, unsafe HTML, unbounded input, child PII, public auth bypass. Review licensing/dependency audit, storage and data deletion; separate Firebase rules/identity change with emulators and approval. No personal input in URLs/analytics. Anonymous initial activity state local.
7. Verification: run existing pinned Node/npm CI, typecheck, relevant model/unit tests, production builds, browser smoke and existing public/SEO/integrity release gates. EdTech package lists npm test, npm run typecheck, npm run build, npm run build:academy-public; exact full student release command and workflow must be reconciled with current repo, not guessed. English package lists npm run typecheck, npm test, npm run build, npm run seo:public-games-navigation, npm run bundle:public-check; use scoped browser and emulator suites as applicable. Install dependencies via lockfile only and use reviewed scripts. CI success on stale SHA does not count; synchronize without force pushing unrelated work.
8. Deployment: preview/noindex until ready, review screenshots and interactive runs; use approved exact artifact/manifest/hash, target-specific hosting config and project; never broad Firebase deploy. Academy project tiny-steps-academy-7a886; English tinysteps-react-v1 only in separate English release; Admissions tiny-steps-admissions unchanged. Verify actual current runbook/config before release. Record pre-release rollback reference, owner approval, smoke and live canonical/404/sitemap/HTTPS/interaction checks, compare candidate; rollback if critical regression. No automatic deployment from a planning PR.

## 7. Discovery and information architecture

Proposed Academy hub /stem-labs/ with age and domain navigation, construction, robotics, electronics, math, physics, chemistry, biology, projects; exact paths to be determined by existing route contracts at ILP00/24. Reuse labs inside school lessons and programme workspaces (JEE/NEET/EAPCET), avoiding duplicate canonical URLs for identical resources. A public lab landing has a stable URL, meaningful server-rendered title/description/learning goal/age/instructions/concept/explanation/related resources, an actual working interaction, fallback text and truthful structured data. Canonical/indexing only for useful verified resources; draft labs stay non-indexed; query-only play modes canonical to existing landing. No auto-generated thin pages, fabricated ratings, unverified curriculum mapping or guaranteed AI citations. Existing English /free-english-games-for-kids and /free-spelling-game-for-kids routes (including play query contract) must retain canonical and discovery. Add new navigation only after verified route registry and actual content. Track Search Console/Bing indexation and organic queries separately from learning performance; AI visibility is not guaranteed.

## 8. Risks, decisions and ownership

| Risk | Mitigation / release decision |
| --- | --- |
| Scope creep / building 600 before validation | Representative pilots first; unique activity ledger; incremental releases |
| Shared package breaks English prod | Pin versions, adapter contract tests, independent PRs/deployments, rollback |
| Canvas inaccessible or slow | DOM/SVG when sufficient, alternative controls, lazy load, device budgets and fallback |
| Physics/chemistry visually convincing but wrong | Pure models, invariants, assumptions and independent academic review |
| 3D bundle, GPU or CSP problems | Dependency spikes, 2D fallback, no initial page cost |
| Child code executes indefinitely | Restricted bounded interpreter, stop/reset and worker isolation if needed |
| Child privacy and persistence | Local-first; no new collection by default; separate privacy/auth approval before cloud sync |
| Content licenses or competitor copying | Original content, licensed assets and attribution inventory |
| Preview indexing / search duplication | Existing allowlist and canonical guards, meaningful HTML, draft noindex |
| Concurrent Academy/Admissions work | Dedicated branch, rebase/merge safely, no unrelated code, exact-SHA CI |
| Misleading educational claims | No unsupported outcomes or alignment; age/content review; physical activity complement |
| Repo visibility inconsistency | Owner verify actual visibility; only public-safe docs and assets committed |
| Unsupported AI or analytics assumptions | Optional later phase, approval, bounded costs and privacy-by-design |

Proposed ownership (roles, not assignment to specific people): product owner approves scope, launch and budget; technical owner approves architecture, security, performance and release; academic reviewer validates age/grade, content and model correctness; QA verifies browser/device and release evidence. Single reviewer may cover multiple roles but independent academic review required for scientific claims. No merge/deploy authorisation inferred from documentation request.

## 9. Tracking protocol and initial checkpoint

Update this file or linked child ledgers in the same PR as each increment. Use append-only evidence entries with date, ID, old/new status, candidate SHA, PR, checks, reviewer/limitations, remaining tasks and rollback. If evidence unavailable write Pending, not pass. Never overwrite original plan silently; increment version and add change log. Review dependency graph and backlog at each release. Reconcile existing work from both repositories before assigning completion. At each user status request report total 29, implementation/verified/merged/deployed/accepted separately, release slice, activity count verified vs proposed, blockers, next unblocked increments. Keep ongoing audit refinements independent.

### Initial checkpoint (2026-12-02)
- ILP00: preliminary source-level review recorded above; full pinned inventory/test execution still pending.
- ILP01–28: planned. No new runtime implementation, tests, deployments, academic sign-off or activity completions claimed.
- Implementation: 0/29; verified: 0/29; accepted: 0/29. Existing capabilities remain pre-existing, not scored.
- Next: establish exact main SHAs and route/model/game inventory, run current baseline checks in both repos, capture production release provenance and accessibility/performance baselines; complete ILP00; then ILP01 architecture ADRs and R01a.
- Decision: single documentation source of truth in EdTech repo; English remains separate. Targets, dependencies, package layout, technology candidates, release slices and acceptance metrics are proposals requiring validation.
- Change log v1.0: consolidated previous STL and ILP proposals into ILP00–28, retained age 3–Grade 12 scope, integrated existing English games, corrected pilot dependencies, added security/privacy, curriculum, SEO, release and evidence gates. This plan is documentation-only.

### ILP00-A checkpoint (2026-12-02)
- Evidence: [Pinned source and CI baseline audit](ILP00_BASELINE_AUDIT.md), commit [c39eda3](https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/commit/c39eda30a41bad48a53c649cbe8e4ad3b0e4a5af), PR #189.
- Exact main baselines established: EdTech 192b0cf0e4b6674bf31d50b8321176f3dcd5ca2c (1418 tracked blobs); English c88536d42ee56b3e07c1a0fcbb1a10c41dcfd728 (3423). Both trees non-truncated. Recorded source model IDs, game registry (23 entries, 14 enabled), overlap, existing English Firebase game engine contracts, release and historical CI evidence.
- ILP00 remains Audit in progress: targeted inventory and historical CI verified; runtime mapping, full exact-head focused checks, live release provenance, manual accessibility/performance and academic review gates outstanding. No new runtime code or deployment; no ILP increment completed.
- Next: ILP00-B runtime inventory, focused baseline checks and dependency/security/accessibility/performance evidence, then ILP00-C closure. ILP01 not started. PR #189 remains open; check CI on exact current head, not earlier document commit.

### ILP00-B checkpoint — executable Academy inventory (2026-12-02)
- [Runtime inventory evidence and reproduction](ILP00_RUNTIME_INVENTORY.md): existing pinned-main EDX log confirms 180 lessons, 628 questions, 205 concepts, 23 registered JEE Main models, 20 of 54 units with models, 16 guided experiments, 897/897 tests. Source-only counts are not live acceptance.
- Added audit-only scripts/ilp-academy-baseline.mjs and tests/ilp-academy-baseline.test.mjs; real registry mapping and exact-SHA unified manifest reconciliation. Existing EDX and unified workflow coverage retained. No product code, English or Admissions changes.
- ILP00-B.1/B.2 partially advanced; exact candidate runtime output and CI, full generated manifest, English focused runtime baseline, performance/accessibility/security and ILP00-C gates pending. ILP00 stays in progress; ILP01–28 planned; 0/29 implemented/verified/accepted at increment level. No merge or deployment.

### ILP00-B.3 checkpoint — executable technical readiness baseline (2026-12-02)
- [Technical readiness evidence](ILP00_TECHNICAL_READINESS.md): actual strict Academy CSP/permissions, native/SVG interaction and cleanup patterns, English guest/audio separation, existing browser tests and proposed renderer/lifecycle constraints.
- Added scripts/ilp-browser-baseline.mjs; integrated exact-source inventory, focused unit tests and isolated Chromium/WebKit keyboard/touch-capable, security and advisory timing probe in existing unified verification workflow. Existing full smoke and release gates retained; no production or English changes.
- Prior head 67b9dba EDX npm test/build and unified build/search stages observed successful; full workflows still running. New exact candidate CI and evidence collection pending. ILP00 remains in progress; runtime, English-focused baseline, manual accessibility/device/security, curriculum and release gates remain. 0/29 accepted; no merge/deployment.

### ILP00-C / ILP01-A checkpoint (2026-12-02)
- [Technical reconciliation and candidate architecture](ILP01_ENGINE_ARCHITECTURE.md). Prior exact head ebce0e2: all three CI workflows success (EDX 46819863484, unified 46819863479, Admissions 46819863487); 900/900 unit tests, 786 unified routes/sitemap URLs, 840 hashes, 84 viewport checks, 12 journeys, four ILP browser profiles, all inventory issues empty. School: 150 lessons (70 grade 6, 80 grade 7), 21 model-linked, grades 8–10 pathways only.
- ILP00 Academy automated baseline verified; English-focused, device/manual accessibility, current live artifact/rollback, independent academic and dependency review gates remain open. ILP00 not accepted. Historical release evidence recorded without claiming current deployment.
- ILP01 candidate ADRs and isolated pure model contract + projectile prototype committed for verification; explicitly preserve 9.81 and 10 m/s² existing teaching assumptions with golden tests. No application migration, dependencies, routes or deployment. Architecture work in progress in isolation; formal acceptance waits for ILP00 closure. No increment counted Implemented/Verified/Accepted yet (0/29); candidate CI pending.

### ILP02-A checkpoint — Canvas rendering foundation (2026-12-02)
- [Canvas foundation design and evidence](ILP02_CANVAS_FOUNDATION.md). Prior exact head a0d76dc EDX unit tests/build/advisory and release plan stages passed; full CI still running at observation.
- Implemented pure viewport and bounded backing allocation, injectable frame loop, browser Canvas mount/resize/visibility/motion/cleanup adapter; unit tests and isolated Vite/Chromium/WebKit fixture probe added to existing non-deploy CI. No new dependencies, public routes, application migration, English/Admissions changes or policy relaxation.
- ILP02-A isolated prototype underway; ILP00/01 gates remain open, full ILP02 not complete. Latest candidate CI pending; 0/29 formally accepted. Next: verify exact head and implement bounded interaction/state and construction preview.

### ILP03-A / ILP04-A checkpoint — object commands and workspace history (2026-12-02)
- [Grid interaction and state architecture](ILP03_04_WORKSPACE_STATE.md). Previous Canvas candidate 2e119de npm test/build and unified build/search stages passed at observation; full workflow results pending.
- Added bounded immutable construction model, placement/rotation/collision and symbolic joints, deterministic history/replay and validated versioned import/export, drag preview and pointer lifecycle adapter, focused tests. No production integration or dependency changes. CI pending; full phase acceptance remains open; no public lab counted.

- ILP03/04 integrated fixture: temporary Vite build with Canvas and DOM controls; Chromium/WebKit desktop/compact pointer, keyboard and touch-button checks, invalid-drop/cancel/history/reset/cleanup, CSP and network guards added to existing unified CI. No public activity or phase acceptance yet. Candidate verification pending.

### ILP05-A / ILP06-A checkpoint — activity framework and first playable preview (2026-12-02)
- [Activity and Block Builder implementation](ILP05_06_BLOCK_BUILDER.md): versioned preview registry with academic review gate, reusable React workspace using shared model/history/Canvas/pointer, free exploration and two guided challenges with hints/feedback; three draft activity definitions, no published activities.
- Added actual isolated preview app (apps/ilp-preview), unit tests and Chromium/WebKit desktop/compact learning journeys in existing non-deploy CI. No changes to existing public routes, dependencies, hosting or English. Prior 347c371 unit/build and unified build/search steps passed, Admissions success; full latest verification pending. Full ILP05/06 scope and prior gates remain open, 0/29 formal accepted. No merge/deployment.

### ILP06-B — Gameplay quality correction (2026-12-02)
- Owner rejected form-heavy preview after local hands-on use; do not expand catalogue until revised pilot reviewed. [Game quality correction](ILP06_GAMEPLAY_QUALITY.md).
- Implemented visual palette, direct drag and tap placement, compact game-first layout, river-path composition mission, progress and feedback; accessible control fallback retained. Four draft activities, not published. Preview only.
- Prior unified CI failed exact Canvas pixel assertion; bounded frame-readiness wait retains exact assertion, root cause not yet proven. Added direct manipulation checks; latest CI pending. No formal phase acceptance or deployment.

- ILP06-B refinement: validated bridge completion triggers a short illustrative rover crossing, with static destination in reduced-motion mode; no physics claim. Updated browser acceptance for completion state and preserved keyboard tool labels. Owner visual/gameplay approval pending.

### ILP06-C — Gameplay detailing and contextual hints (2026-12-02)
- Owner hands-on review positive on revised game; requested detailing and hints. Added contextual guidance, visual targets, independent mission requirements, board highlights, scene detail and height-aware layout. Coverage is not equivalent to success; wrong piece/count checks retained. Tests added. No new published activity or formal phase acceptance. See [game quality ledger](ILP06_GAMEPLAY_QUALITY.md). Previous candidate EDX and Admissions green, unified running; new exact CI pending.

### ILP06-D — Interactive rover test drive (2026-12-02)
- Implemented deterministic route experiment independent of learning score: test partial bridge, stop at first missing deck cell or bank obstruction, highlight and explain, edit and continue, reset if prior support removed. Any continuous deck can cross; exact three-beam objective remains. Tests and game quality ledger updated. No physics or pushing claims, no new dependencies or publication.
- Prior 4cfc521 EDX green, unified running; Admissions failed on missing verify-r06-admissions-commercial.mjs (parallel development reconciliation required). Latest CI pending, no merge/deployment or formal phase acceptance.

- Added desktop normal-motion and compact reduced-motion test cases for actual bank obstruction and obstacle removal/retry, with stale-frame-resistant coordinate assertions. Latest exact candidate CI still required.

### ILP06-E — Continuous interactive play (2026-12-02)
- Default automatic movement after committed block changes, actual gap/obstacle wait, resume, automatic successful mission assessment, 2.5-second contextual rover coaching, optional auto drive/hints, previous/next navigation and compact controls. Existing assessment and manual controls preserved. Browser/unit tests updated; no new published activity. Prior EDX green, unified pending, Admissions R06 verifier blocker remains. See gameplay quality ledger. No merge/deploy or formal acceptance.

- ILP06-E refinement: interactive Help me build selects a fitting piece or identifies obstacle without solving; earlier hint/assessment controls, visual finish marker, retry coaching scheduling and context-loss cleanup. Tests added; acceptance pending.

### ILP06-F — Shape mission live coaching (2026-12-02)
- Added deterministic partial shape recognition, exact automatic completion, contextual delayed guidance and visual correction for row/square missions. Correct sub-build acknowledged without accepting extra pieces. Updated focused tests and corrected sidebar test locator after prior unified Block Builder timeout; Canvas/workspace probes passed. No release or formal phase acceptance; latest CI pending.

### Exam-first priority revision (2026-12-02)
- Owner prioritised JEE Main/Advanced and TG/AP EAPCET after Block Builder review. Preserve prior work; defer early years expansion/English, advance isolated ILP09–12/15 slices without waiving gates. [Exam priority and implementation](ILP_EXAM_PRIORITY.md).
- New local exam studio: quadratic roots, animated projectile and dilution; shared model conservation/golden tests, prediction/verification, existing programmes and routes unchanged. Browser checks and explicit labels for existing Block Builder selects. Previous EDX green, unified and Admissions failed; latest CI pending. No academic approval, production deployment or accepted phase.

### Exam-first increment 02 — mechanics and circuits (2026-12-02)
- Added forces/friction, work-energy, momentum/collision and series/parallel circuit draft laboratories; seven exam previews total. Existing shared Academy models reused, conservation and parity tests, animation and prediction checks, browser journey updated. No public release or phase acceptance. Previous EDX green, unified running, Admissions missing R06 script remains blocker. See [exam priority ledger](ILP_EXAM_PRIORITY.md).

- Exam-first 02 verification refinement: separate exam and construction browser evidence and aggregate nonzero exit on either failure, explicit circuit topology paths. No gates relaxed; latest exact SHA pending.

- Exam-first 02B: owner requested graph/scene direct manipulation and real programme differences. Seven existing labs upgraded with SVG handles/actions, subject filtering and 21 distinct draft programme questions. Native precision controls retained. Previous EDX green; latest CI, syllabus mapping, touch and academic review pending. See exam priority ledger. No merge/deploy.

- Exam 02B follow-up: optional precision panel defaults collapsed, named SVG groups expose scene action buttons; toggle regression coverage. Exact candidate CI pending.

- Exam-first 02C: compact viewport-fit workspace with dedicated lab browser, experiment/practice/precision views, previous/next navigation, portrait/landscape responsive scene and metrics. Added eight-size seven-lab browser layout assertions; exact CI and hands-on review pending. Very short/zoomed views use accessible internal scrolling; no deployment.

- 02C follow-up: essential parameter values visible in experiment view; previous unified exam smoke selector narrowed to the actual 6 m result. Separate Block Builder row-feedback timeout remains open. Latest exact CI pending.

- 02D owner screenshot review: fixed confirmed exam root content-box overflow, bounded practice panel and compacted construction workspace. Added viewport and row placement diagnostics; previous exact EDX passed, unified failed on documented overflow and separate row feedback, Admissions R06 missing. Latest CI pending; no deployment.

- 02E holistic QA: previous exam browser journeys green; Block Builder keyboard second placement failed. Synchronized main into feature via verified disjoint tree merge, practice+experiment view and feedback/hints, scene reset actions, friction bound, native accessible placement candidate fix, ten drag handles and all 28 question journeys tested by updated CI assertions. Exact new candidate CI pending; no main merge/deploy or further lab expansion.

- Exam 02F: stable browse selection with explicit open actions, subject/chapter grouped catalogue, programme-specific scenario focus and starting values, controlled accessible coordinate entry candidate for Block Builder CI failure. Prior exam journeys passed, latest exact CI pending; no deployment.

- 02F follow-up: catalogue order and previous/next order aligned; exam tab title corrected. Exact CI pending.

- Exam-first 03A: five Mathematics concept laboratories, 20 additional draft programme questions, shared model property tests and expanded browser coverage (12 labs, 48 question pairs). Screenshot refinements included. Exact candidate CI, manual device and academic acceptance pending; no public release.

- 03A follow-up: vector resultant domain fits the diagram; conic selection uses native scene-adjacent controls. Exact new CI pending.

- Exam-first 03B: 03A verified all three CI green at 38445d6. Added five calculus/functions/complex-number labs, 20 draft questions, shared responsive scene and model/property tests. 17 total labs / 68 questions. Exact candidate CI and academic/manual acceptance pending; no deployment.

- 03B follow-up: bounded calculus handles fit their diagrams and complex argument/axis presentation corrected; exact CI pending.

- Exam-first 04A: five mechanics/oscillation labs, 20 draft programme questions, ten direct drag handles and time-scaled motion, 22 labs / 88 questions total. Staged on feature/ilp-physics-04a while 03B exact CI runs; integrate only after base/candidate acceptance. No deployment.

- 04A follow-up: 03B baseline CI verified 3/3 green. Period-proportional animations and separated torque handles; advancing 04A to existing PR #189 branch, exact CI pending.

- Exam-first 04B: five waves/optics/fields/capacitance labs and 20 draft programme questions (27 labs / 108 pairs total). Staged separately from the active 04A CI; advance only after baseline acceptance. Model and browser tests added; no deployment.

- Exam-first 05A: five chemistry foundation labs, 20 draft questions, orbital constraint checks, electron bookkeeping, ordinal periodic exceptions and rotatable 3D molecular projections. 32 labs / 128 pairs. Stacked on 04B while preceding browser verification runs; exact CI pending, no deployment.

- 05A follow-up: scene-adjacent molecule and bond example controls, improved projection depth ordering and orbital equivalent-slot tests; CI pending.

- 05A correction: commit discrete token drops only on pointer release, preserving continuous drag behavior. Previous physics candidates green. Exact corrective CI pending.

- Exam-first 05B: physical chemistry equilibrium, neutralization, kinetics, galvanic cell and heat exchange models, 20 draft questions; 37 labs / 148 pairs cumulative. Stacked on 05A release-only drag correction. Exact CI pending, no public deployment.

- Exam-first 06A: 05A corrective candidate all three CI green; 05B Unified pending at staging. Separate NEET candidate, five biology labs and 31 NEET practice entries (42 distinct labs / 179 question pairs). Shared Physics/Chemistry presets intentionally reused with independent NEET questions. No deployment; exact CI and academic approval pending.

- 06A follow-up: 05B verified 3/3 green; corrected discrete diffusion equilibrium status and added regression. NEET candidate CI pending.

- Exam-first 06B: five human physiology labs, five additional NEET questions, 47 distinct labs / 184 pairs. Staged on isolated branch while 06A browser CI runs. Scientific scope disclosed; exact candidate CI and academic acceptance pending. No deployment.

- 06B follow-up: 06A exact CI 3/3 verified green; refined diagram spacing and stage explanations. 06B candidate verification pending.

- Exam-first 06C: five plant physiology/ecology/evolution labs, five NEET draft questions, 52 distinct labs / 189 pairs cumulative. Stacked independently while 06B checks run. Scientific scope, syllabus review and candidate CI pending; no deployment.

- 06C follow-up: zero-rate scene behavior clarified; exact CI pending.

- Academic depth 07A: six pilot guided investigations, 3-question sequences, numeric/exact-set/single response grading, temporary first/latest attempt tracking, 2026 NEET Biology topic/supplementary mapping. 52 labs, 231 eligible question slots; remaining 46 labs original practice. Exact candidate CI and academic approval pending. No deployment.

- 07A follow-up: 06C exact CI 3/3 verified; temporary hint-use history corrected and invalid numeric browser check added. Exact 07A CI pending.

- Academic depth 07B: all 11 Mathematics labs now enhanced (ten new guides and three-question sequences), 16/52 enhanced labs and 311 eligible programme-question slots. Stacked on 07A while its final browser workflow runs; exact verification and academic approval pending. No deployment.

- Academic depth 07C (2026-12-02): 13 new Physics investigations and two additional exercises per eligible pathway/lab pair. All 15 Physics and 11 Mathematics labs enhanced; 29/52 overall, 441 cumulative question slots (+130, 26 exercise families). Simulations unchanged; numerical checks and browser journeys added. Exact CI, academic review, syllabus mapping and device acceptance pending; no deployment.

- Academic depth 07D (2026-12-02): exact 07B CI verified 3/3 green; 07A Unified and 07C EDX/Unified pending at staging. Added ten Chemistry investigations and two additional exercises per eligible pathway/lab pair. All 11 Chemistry, 15 Physics and 11 Mathematics labs enhanced; 39/52 overall, 541 cumulative slots (+100, 20 exercise families). Existing models retained; unit and browser regressions added. Exact CI, academic review, syllabus mapping and device acceptance pending; no deployment.

- Academic depth 07E (2026-12-02): added 13 Biology investigations and 26 new NEET-only exercises; 52/52 labs enhanced across Mathematics, Physics, Chemistry and Biology; 567 eligible question slots. Original models and questions retained, supplementary classifications preserved. Independent model/answer tests and browser journeys added. Exact CI, academic review, syllabus mapping and device acceptance pending; no deployment.

- Syllabus mapping 08A (2026-12-02): versioned five-programme source registry; 37 JEE Main 2027 and 41 NEET UG 2026 lab links (38 topic-linked, 3 supplementary). Unit representation inventory and gap helper; 25/54 Main and 24/50 NEET units have at least one topic link, not full syllabus coverage. Advanced 2026 and AP 2026 official sources registered; TG official portal inaccessible; these three mappings remain pending. Browser detail and tests added, exact CI pending; no merge/deployment.

- Syllabus mapping 08B (2026-12-02): verified official 2026 Advanced and AP engineering PDFs; added 37 mappings for each with programme-specific headings and one-based PDF page references. 152/189 programme-lab links implemented, 149 topic links and 3 supplementary. TG remains unverified. Named heading representation helper; no syllabus completeness claim or 2027 alignment for either new pathway. Tests and browser checks updated; exact CI and academic/device review pending. No deployment.

- Syllabus mapping 08C (2026-12-02): 37 provisional TG engineering associations with independent heading/page evidence from the reviewed 2026 CollegeDekho PDF, corroborated by AglaSem. Official portal not retrievable; separate mirror-reviewed status and explicit provisional UI label. Inventory 189/189 associations, 152 existing plus 37 provisional, no official verification or full-syllabus claim. Fixed inherited 08A Unified Academy browser timeout: syllabus label is in Selected laboratory complementary panel, not Concept laboratory navigation. Preserved assertions and added source link checks. Exact CI pending; no main merge/deploy.

- 08D (2026-12-02): named primary gap inventory Main/NEET (29 and 26); curated 24 candidate expansion registry across five pathways, evidence anchors, deterministic transparent priority, implementation acceptance and proposed sequence. 189 existing associations unchanged, TG provisional. No new labs or public UI. CI pending.

- 08E (2026-12-02): five shared Physics lab candidates implemented: induction, series AC resonance, fluid pressure/continuity, ideal gas processes and photoelectric effect. 57 labs, 642 eligible practice slots, 214 associations (42 provisional TG, 3 supplementary). Bounded models, graphs/schematic controls, guided practice, five prediction variants, format-specific extensions, year-specific source mapping and tests; existing preview/release restrictions unchanged. Exact CI, academic and device acceptance pending; no merge/deployment.

- 08F (2026-12-02): implemented five Mathematics labs (matrix transformations, Bayes tree, counting, restricted 3D lines and binomial coefficients). 62 total labs, 702 practice slots, 234 associations including 47 provisional TG. Binomial upgraded from proposed guided practice to interactive coefficient explorer. NEET inventory unchanged. Source pages checked Main 2027, Advanced/AP 2026 and TG mirror 2026. Models, guides, pathway-specific predictions/format extensions, browser and unit tests added. Main primary represented units 34/54. Exact CI/academic/device review pending; no deployment.

- 08G (2026-12-02): five Chemistry laboratories (limiting reagent, colligative shifts, symbolic redox balance, curated organic stereochemistry and coordination compounds). 67 labs, 777 eligible question slots and 259 associations (52 provisional TG, 3 supplementary). Redox upgraded from guided-only proposal; bounded symbolic/model cases, no reaction-condition or general structure prediction. Versioned source evidence rechecked, TG PDF page 17 coordination verified in reviewed 24-page copy. Main/NEET represented primary units 36/54 and 30/50. Tests added; CI, independent academic/device acceptance pending. No main merge/deployment.

- 08H (2026-12-02): seven NEET-only Biology modules, four interactive teaching models (enzyme, gene expression, energy flow, endocrine feedback) and three interactive conceptual sequences (plant fertilisation, immune memory, recombinant DNA vocabulary). All seven are integrated in the preview catalogue and have three original four-option single-correct questions, source associations to NEET 2026 PDF pages 14–17, guides and tests. 74 labs/modules, 798 eligible question slots, 266 programme associations (52 provisional TG, 3 supplementary). NEET primary represented units 33/50, Biology 8/10; Main unchanged 36/54. 22/24 prioritized expansion candidates implemented; only wave interference and diodes remain. CI, academic/device/source acceptance pending. No main merge or deployment.

### Scope reconciliation
The 24-candidate exam expansion backlog is 22/24 implemented (91.7%); 2 candidates remain. That is not full syllabus or platform completion. The original ILP00–28 master execution ledger and 600 long-term activity planning target remain broader and are not certified complete by the exam preview. 74 distinct exam catalogue entries alone represent 12.3% of the original 600 target if counted one-for-one, not an audited all-domain inventory or production completion. Deferred early years/English/engineering/reasoning/projects and full acceptance gates remain open. Current exam priority after 08I: assessment engine (09), mastery/adaptive learning (10), production readiness/integration (11). Preserve original ILP IDs; these batch labels are local exam-priority increments. No blanket completion percentage without weighted scope and original ledger reconciliation.

08H cumulative CI reconciliation: 08G Unified Academy run 46887870058 / job 143483696133 failed with duplicate `const newChemistry` in exam smoke script at line 261; renamed the new 08G cases to a unique identifier and scoped the 08H cases with unique names. No assertions removed. Latest cumulative exact-head CI is required; 08G historical failed run remains recorded. 08F passed all three workflows.

- 08I (2026-12-02): final two original expansion candidates implemented, Young double-slit coherent interference and piecewise diode/half/full-wave rectification. 76 distinct preview catalogue modules, 825 eligible practice slots, 275 programme associations (54 provisional TG, 3 supplementary). Main/TG/AP 54 each, Advanced 53 (diode excluded), NEET 60. Main primary represented units 37/54, NEET 34/50; 24/24 original expansion candidates implemented, not full syllabus coverage. Verified sources: Main 2027 PDF pp. 5–6, Advanced 2026 p. 15 (no diode in physics syllabus), AP 2026 pp. 6–7, TG mirror pp. 8 and 10, NEET 2026 p. 6. New NEET sequences use four options. Explicit bounded model assumptions and source isolation; CI/academic/device/release acceptance pending. Next exam priority 09 assessment engine, 10 mastery/adaptive, 11 readiness. No main merge or deployment.

- 09A (2026-12-02): implemented local draft concept assessment bank adapter, seeded subject/concept-balanced test selection, scope/format controls, explicit practice scoring, time-bound session, answer retention/navigation/review markers, post-submission subject/concept evidence and explanations. 825 eligible slots across 275 mappings (not unique or approved items); supplementary excluded by default, TG provisional, Advanced diode excluded. Existing Academy engines and production controls unchanged. Local preview only, no storage/records, keys not exposed in learner view until submission (not a secure exam). Added registered unit tests and browser journey; exact CI, academic/device acceptance pending. No merge/deploy. See ILP_ASSESSMENT_FRAMEWORK.md.

- 09B (2026-12-02): local assessment quality audit, format issue counts and explicit source status; JEE Main 2027 bulletin pp.16–17 and AP EAPCET 2026 booklet PDF pp.4,13 checked. Other programme pattern references remain pending (NEET bulletin retrieval failed, TG primary source pending, Advanced section-specific marking requires verification). No automatic distractors, answer rounding or promotion to approved. Added capped question dwell/revisit evidence, attempted accuracy (null for no attempts), completion, subject and concept review, outcome/subject filters, saved-numeric notice, explicit submission warning. Compact viewport CSS targets 09A failure at 360×640 (16px stage overflow); preserved strict viewport assertion and improved diagnostics with lab name. Exact cumulative CI pending. Local draft only; no student records, backend, release, main merge or deployment.

- 09C (2026-12-02): local Academy handoff adapter enumerates the 825 draft slots with format/provenance/crosswalk blockers. First restricted pilot proposes 15 exact-integer JEE Main extension items (5 Mathematics, 7 Physics, 3 Chemistry), matching explicit stem/key and existing historical concept/unit IDs. No new official source verification; registry metadata retained and 2026 historical library schema explicitly acknowledged. No auto-staging, artificial distractors, rounding, approval or publication. Staging requires exact source snapshot, author note, explicit acceptance of historical schema and exact integer scoring (original ILP tolerance retained in handoff evidence), and subject-scoped author. Existing ContentLibrary independent review/withdrawal and PracticeEngine pinned revisions reused; approved unchanged local versions alone can enter local Test Centre selection, with shortage rejection. Other formats/programmes remain blocked pending adapters/academic review. Local-only module not imported into student UI. Tests exercise simulated review, scoring, withdrawal, amendment and prior-result preservation. Added explicit accessible names to assessment dropdowns to address 09B Unified run 46893789740 exact-label timeout; 08H/08I/09A viewport failures confirmed from logs. Exact cumulative CI pending, no main merge/deployment or real faculty approval.

- 10A (2026-12-02): local concept evidence ledger reads completed AssessmentSession results only; exact normalized stems within each concept/pathway deduplicated, first and latest attempted outcomes separately tracked, blanks distinguished from incorrect, partial credit retained, repeats/recovery/regression and successful Predict/Apply/Extend levels reported. Fresh-check suggestion requires three distinct correct first/latest responses across all levels and at least two assessments contributing distinct first observed answers; this is a heuristic, not spacing, transfer, validated proficiency or mastery. In-memory across successive assessments in one AssessmentPreview mount; explicit clear; 100-session cap with visible notice; no identity, storage, server writes or production changes. Guided-practice hint history remains separate; prior exposure unknown. Added descriptive UI, tests for replay, blanks, corrections, distinct coverage, pathway isolation and cap, and browser retention/clear journey. Exact CI and academic/device acceptance pending. Next 10B adaptive revision selection; 11A/11B readiness. No merge/deploy.

- 10B (2026-12-02): local adaptive revision planner with targeted/retry/fresh/supporting/extension modes. Explicit selected item IDs validated against current pathway and all filters, distinct normalized stems, count and scope; no silent substitution on shortages. Unseen means not presented in a submitted assessment in this pathway/workspace (including blank or duplicate stems across labs); familiar retries labelled separately. Sparse locally proposed supporting links are not validated prerequisites; extension requires positive evidence at Apply and an unseen Extend question. Reports exhausted scope, exact available/requested counts, cap, provisional status; no mastery claims, no added question inventory, persistence, release or production change. UI lets learner start the exact suggested set; tests for retry/fresh/exhaustion, filters, supporting concepts, explicit selection and extension added. Historical 09C/10A Unified failures from logs: broad /2 blank/ strict locator matched multiple elements; scoped assertion to outcome summary while preserving the required count. EDX/Admissions passed both branches. Exact cumulative CI pending. Remaining 11A curriculum integration, 11B production acceptance; broader original master plan and academic approval separate. No merge/deploy.

- 11A (2026-12-02): isolated curriculum review bridge reuses 54 historical Academy JEE Main chapter records and validated 2026 registry (205 concepts), existing chapter formula references, and 15 explicit pilot concept crosswalks. All 275 programme associations / 825 draft slots reconciled by automated assertions; expected 37 JEE Main units represented and 17 gaps. Other programmes use existing heading/unit mappings only; TG provisional, supplementary excluded by default. No independent new source or lesson-level approval claim. Curriculum explorer connects linked experiments, practice, scoped assessments and return; exact chapter deep link in isolated preview only. Public routes, metadata, Hosting config, existing assessment engines and approvals unchanged. Tests added; exact CI pending. 10B exact head passed all three workflows (EDX 46899032832, Admissions 46899032972, Unified 46899033021). Next 11B cumulative acceptance; actual academic and deployment authorization separate. No main merge/deploy.

- 11B (2026-12-02): consolidated release-readiness candidate based on pinned main and complete 11A history; full Git-tree comparison found 126 ILP and 77 main changed paths, no overlap/deletions. Added exact-head artifact hash and known ILP leakage audit, browser evidence and academic inventory reconciliation, negative acceptance tests and CI evidence report. All release flags remain false. Previous recorded syllabus source claims are not independently reverified here; academic/format/current-cycle, physical device/accessibility, authenticated records, production authorization/live verification remain separate. The revised exam-focused implementation batches are present, exact combined CI pending; broader 600-activity master plan remains separate. No main merge or deployment. See ILP_RELEASE_ACCEPTANCE.md.
