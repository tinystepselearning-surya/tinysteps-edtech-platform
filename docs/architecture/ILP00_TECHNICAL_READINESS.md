# ILP00-B.3 — Rendering, security, accessibility and performance baseline

2026-12-02 | [Master ledger](ILP_MASTER_EXECUTION_PLAN.md) | [Runtime inventory](ILP00_RUNTIME_INVENTORY.md)
Status: technical source review and executable probe implemented; candidate execution and manual gates pending.

## Source evidence and architectural constraints

Reviewed pinned EdTech main 192b0cf0e4b6674bf31d50b8321176f3dcd5ca2c and English main c88536d42ee56b3e07c1a0fcbb1a10c41dcfd728; main refs unchanged at observation.

- firebase.academy-public.json: exact existing CSP default-src self, script-src self, style-src self, img-src self/data, font-src self, connect-src none, object-src none, base-uri none, frame-ancestors none, form-action none; Permissions-Policy denies camera, microphone, geolocation. The unified builder copies the same Hosting config. Preserve all policy. No external API, remote fonts/textures, eval, dynamic inline style/script, blob worker, or WebAssembly policy exception assumed. Test any future local module/worker/WASM explicitly against production-equivalent Hosting before approving adoption. Canvas drawing itself is not a reason to relax CSP.
- apps/academy-public/src/DiscoveryLab.tsx: native ranges/select/buttons, aria-pressed state, named SVG, subject reset, deterministic model inputs. Existing CSS respects reduced-motion preference for hover transitions. It has no continuous Canvas loop. Preserve keyboard and scientific behavior.
- apps/academy-public/src/PublicAcademy.tsx: scroll progress uses coalesced requestAnimationFrame and ResizeObserver, with observer/event/frame cleanup on unmount. Use as lifecycle precedent, not a generic shared engine.
- scripts/academy-discovery-smoke.mjs: actual browser tests of four subjects, angle boundaries, amplitude/period, dilution conservation, Punnett outcomes, reset, width and ecosystem links.
- scripts/academy-unified-public-smoke.mjs: existing exact artifact hash, 786 route/indexing checks, Chromium and WebKit, six viewport sizes, responsive navigation, CSP controls with positive/negative controls, programme journeys and no unexpected external network. Preserve all tests and strict CSP; do not bypass CSP for Canvas. WebKit screenshot helper has a separately fingerprinted test-harness-only violation; do not suppress real violations.
- apps/master-data-lab/src/WaveLab.tsx: accessible status text for numerical state. Existing SVG scientific figures are valid renderer choices, not migration targets solely for animation.
- English VisualSpellingPuzzleLab.tsx: named headings, focus refs/tabIndex, aria-live/status, hints and retry/recall. Existing public spelling player uses dedicated PublicSpellingAdventure when forceAnonymousMode + disableAudio + publicSpellingAdventure are true; it chooses empty kidId in guest mode. Preserve component split, canonical IDs, focus and interaction feedback. Authenticated recordLevelResult and Firestore remain in the English host boundary. Source separation is not proof of no runtime requests.
- English tests/free-visual-spelling-focus.spec.ts: multiple compact viewport and touch-capable browser cases; focused spelling workflow installs Chromium and WebKit. No exact-main focused spelling run observed. Do not deploy or change English to obtain audit evidence.
- EdTech AGENTS.md and EDX_ENGINEERING_SEARCH_PUBLICATION_STANDARD.md: actual permanent constraints remain authoritative. No new public routes, hosting targets, authentication, crawler policy or deployment in this change.

## Proposed ILP01 decision inputs (not yet final ADRs)

| Capability | Initial decision / acceptance |
| --- | --- |
| Accessible English tiles, sorting, text | DOM/native buttons and inputs first; dnd-kit already in English; optional drag is supplementary; accept equivalent written responses |
| Scientific graphs, diagrams | Existing SVG and pure models first; semantic HTML output and meaningful labels |
| Construction and movement | Start with small bounded 2D state and pointer/keyboard commands; Canvas only when it materially improves interaction |
| Canvas loop | Explicit start/stop/dispose, no active offscreen/hidden loop, resize/DPR bounds, reduced-motion alternative, no shared global loop |
| 3D, physics, Blockly | Deferred dependency spikes; license, lockfile, bundle, React compatibility, local assets, CSP and browser/device evidence required |
| Worker | Static same-origin worker only if justified and proven compatible; no blob/eval/network escape; terminate on dispose |
| Storage | Local/session-only initially; no child identity or remote write in shared core; validate bounded/versioned imports later |
| Robotics | Restricted deterministic interpreter; bounded steps and stop/reset; no arbitrary generated code execution |
| Accessibility | Keyboard/select-place alternative for every essential drag action, touch targets, status announcements, focus/escape/cancel; manual screen reader and real hardware acceptance required |

Performance targets remain proposals: measure route/chunk bytes, resource count, frame timing, memory and lifecycle before choosing budgets. Aim 60fps desktop / usable 30fps lower-end devices where motion is meaningful; don't equate headless CI latency with field INP or physical input. No claim of WCAG conformance. Actual Android/iOS Safari and screen-reader review outstanding. Initial build should avoid adding a heavy renderer to commercial landing routes.

## New executable evidence

scripts/ilp-browser-baseline.mjs uses existing isolated Playwright toolchain and unified manifest at exact Git HEAD. It rejects non-unified/stale candidate, verifies strict CSP and permissions, tests keyboard range input and scientific SVG state, reset via keyboard and touch-capable tap, overflow, reduced-motion setting, blocks/records unexpected external attempts before transmission, checks application errors and CSP violations. Two engines × two profiles, six interaction-to-double-frame observations each. Captures navigation duration, resource count/transfer size and DPR as advisory observations. It does not capture screenshots, alter existing product behavior, or claim real-device performance. Report is written outside the public site, even on a profile failure. This probe supplements rather than replaces existing comprehensive unified smoke.

Updated existing academy-unified-public.yml to execute the ILP source/manifest inventory and focused unit tests after unified build; run new browser probe after existing complete Hosting smoke in the same isolated emulator; upload both reports with existing verification evidence. No new workflow, packages, runtime application code, Firebase config or English files. No deployment. Exact candidate CI has not yet run the newly added probe at this checkpoint.

## Previous checkpoint verification

At observation of PR #189 head 67b9dbaa945b714f8bfa6f98d6c634f12fcdf622:
- EDX run 46819348729 in progress; npm test (including ILP inventory tests), npm run build, advisory gate, release plans, isolated Hosting browser checks and separate Academy review build succeeded.
- Unified run 46819348682 in progress; unified build, existing search/index tests, final search validation and isolated browser-tool install succeeded.
- Admissions run 46819348699 in progress; locked install, integrated multibrand build and browser tool install succeeded.
These are earlier head results, not transferable to a new commit. Capture exact current-head results after CI completes.

## Remaining ILP00 gates

ILP00-B.1/2: new inventory and manifest report integrated into CI; collect exact-head report outputs, actual school grade counts, route associations and any missing candidates. Focused English runtime checks still pending. ILP00-B.3: technical source review complete; probe execution, actual browser timings, manual accessibility, hardware, dependency/licensing and English guest network/audio/authorization evidence outstanding. ILP00-C: release provenance, current curriculum/academic review and final audit acceptance pending. ILP01–28 still planned; no implementation increment accepted. Do not confuse tooling or source review with launch acceptance.
