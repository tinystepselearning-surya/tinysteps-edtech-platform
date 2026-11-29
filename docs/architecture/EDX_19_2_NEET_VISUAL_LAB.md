# EDX 19.2 — NEET academic engine and Biology visual lab

Baseline: Phase 19.1 PR #48, commit ef13a482e197836dc2397a0455214cc42144d4c4, passing workflow 46233513803. New stacked branch; no merge or deployment.

## Scope
- 32 NCERT contents anchors (19 Class XI, 13 Class XII), covering all 171 existing draft concept groups at chapter level. Official NCERT prelims URLs are in source-crosswalk.json. Eight photosynthesis concept-group section-heading screens reference chapter 11. Extracted and image-rendered copies sometimes show different reprint years; chapter anchors agree in inspected contents, but section-level validation for other chapters and edition reconciliation remain pending.
- Four priority PCM objective screens using official NMC 2026 text: physics measurement and experimental skills, chemistry basic concepts and biomolecules. Two gap-review items. Existing JEE concepts are referenced, not copied; no question certified. Remaining 36 units unscreened.
- Review engine validates links, lesson structure, single-choice records, normalized duplicate stems, textbook anchors and draft flags. Returns question projections without keys and refuses insufficient inventory. Feedback is educational only; browser bundle contains keys, not suitable for secure examination.
- Standalone local review lab with original SVG schematics: plant cell, animal cell, chloroplast and double-circulation flow. The cell atlas uses native buttons and a highlighted structure; the chloroplast lab uses bounded carbon-fixation input; the circulation lab uses ordered steps and cardiac-output inputs. Each model includes a starter MCQ with feedback. These are simplified diagrams, not anatomical or medical simulators.
- Midnight/cyan theme, responsive grid, native accessible controls, reduced motion and noindex. No changes to public site catalogue, routes, SEO sitemap, existing JEE data, scoring, admissions or Hosting.

## Local preview
From repository root after checking out this branch:
npm ci --ignore-scripts
npm test
npm exec -- vite --host 127.0.0.1 --port 4177 --strictPort
Open http://127.0.0.1:4177/apps/neet-lab/
For separate build: npm exec -- vite build apps/neet-lab
No Firebase or external credentials required.

## Verification
New tests cover read model, invalid draft/anchor rejection, practice capacity, reuse policy and isolated build. Integrated CI and browser evidence must be checked on this branch; no claim of faculty validation, full NCERT alignment, complete PCM crosswalk, release readiness or public search visibility. The 2027 syllabus remains unconfirmed. Phase 19.3 should add comprehensive Biology lessons and MCQs, remaining concept-level mappings, experiment-specific PCM evidence and visual depth.
