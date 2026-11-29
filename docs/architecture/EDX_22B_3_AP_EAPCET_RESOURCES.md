# EDX 22B.3 — Shared resource resolution and targeted academic gap development

Predecessor: 22B.2 commit 2afc68a4c9aadbace364fff7cdca95d65ac0fb19, CI 46234129675 succeeded. Continue only dev/edx-22b-ap-eapcet and draft PR 46. No merge/deploy.

## Official source evidence

Reopened APSCHE's 2026 Engineering and Agriculture/Pharmacy syllabi (14 and 19 pages respectively); see prior crosswalk URLs. Reviewed extracted clauses and selected original page screenshots. New lesson records carry one-based page anchors for applicable streams. These ten lessons cover selected subsets, not complete units or all clauses. 2027 syllabus unverified. No current-year or faculty approval claim.

## Resources

Ten structured lessons in eight units, two lessons per subject, with twenty new original four-option MCQs and worked solutions. Topic focus: induction, roots of unity, AM sidebands, wave propagation, unit-cell density/voids, adsorption/catalysis, plant water potential, nitrogen fixation, protozoan reproduction, cockroach respiratory/excretory systems. Each lesson has explanation, worked example, independent practice, misconception, retrieval and a revision field. Existing 13 AP questions preserved; expanded offline config remaps their starter chapter IDs to canonical historical unit IDs while retaining question IDs. Separate original bank totals 33 items: 20 Engineering-eligible and 26 Agriculture/Pharmacy-eligible, with 13 shared Physics/Chemistry items. No shared candidate automatically becomes an AP exam item.

## Shared resolution and remaining gaps

resolveApResources consumes the actual existing allDrafts inventory; maps stable local JEE lesson and single-choice question IDs by concept overlap, screens out numeric format, flags multi-tag partial matches, deduplicates IDs and separates external NEET/TG references from locally present resources. No lesson/question body copied from JEE. NEET and TG remain external pinned candidates until branch integration and explicit clause eligibility; no runtime cross-branch imports. No new generic subject registry changes. Unit-level candidate overlap cannot establish cluster-level alignment. Every one of 329 clusters retains pending clause review; ten have new draft lesson links. No complete-syllabus claim. New tests cover actual local inventory, source/cluster linkage, both stream quotas, exact chapter practice, zero-penalty scoring, duplicate rejection and publication gates. Run node --test tests/academy-ap-eapcet-resources.test.mjs on Node 22.22.1; CI remains the authoritative integrated verification.

## Release hold

Full mock still fails closed, since 160-item subject quotas and complete clause coverage are missing. No public route, UI, SEO, production configuration or shared programme changes. Next: clause-specific resource eligibility, larger AP-specific assessment batches and near-duplicate review across exam programmes. Faculty approval and owner release gates remain independent of CI.
